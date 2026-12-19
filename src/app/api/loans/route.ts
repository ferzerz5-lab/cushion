import { NextResponse } from "next/server";
import {
  createPublicClient,
  formatUnits,
  http,
  isAddress,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { MORPHO_ABI, MORPHO_BLUE_ADDRESS, USDG_ADDRESS, robinhoodChain } from "@/lib/chain";
import {
  EXAMPLE_LOANS,
  quicknodeRpc,
  type MorphoLoanPosition,
  type StockTokenItem,
} from "@/lib/quicknode";
import stockMarkets from "@/lib/morpho-stock-markets.json";

const MULTICALL3: Address = "0xcA11bde05977b3631167028862bE2a173976CA11";
const USDG_LOWER = USDG_ADDRESS.toLowerCase();

const VIRTUAL_SHARES = 1_000_000n;
const VIRTUAL_ASSETS = 1n;
const ORACLE_PRICE_SCALE = 10n ** 36n;

const ORACLE_ABI = parseAbi(["function price() view returns (uint256)"]);
const ERC20_ABI = parseAbi([
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
]);

interface KnownMarket {
  id: string;
  loanToken: string;
  collateralToken: string;
  oracle: string;
  lltv: string;
}

const KNOWN_MARKETS = (stockMarkets as { markets: KnownMarket[] }).markets;

function marketIdsToCheck(): Hex[] {
  const ids = new Set<string>(KNOWN_MARKETS.map((m) => m.id.toLowerCase()));
  for (const raw of (process.env.MORPHO_MARKET_IDS || "").split(",")) {
    const id = raw.trim().toLowerCase();
    if (/^0x[0-9a-f]{64}$/.test(id)) ids.add(id);
  }
  return Array.from(ids) as Hex[];
}

function pct(numerator: bigint, denominator: bigint): number | null {
  if (denominator <= 0n) return null;
  return Number((numerator * 1_000_000n) / denominator) / 10_000;
}

function round1(n: number | null): number | null {
  return n === null ? null : Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function trimAmount(n: number, maxDecimals: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: maxDecimals });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address")?.trim() || "";
  const forceExample = ["example", "replay"].includes(searchParams.get("mode") ?? "");

  if (forceExample) {
    return NextResponse.json({
      mode: "example",
      address: address || null,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: EXAMPLE_LOANS,
      note: "Showing clearly labeled example Morpho positions for Simulated Replay.",
    });
  }

  if (!address) {
    return NextResponse.json({
      mode: "idle",
      address: null,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      marketsChecked: marketIdsToCheck().length,
      loans: [],
      note: "Connect your wallet or paste a Robinhood Chain address to inspect real Morpho stock-token loans.",
    });
  }

  if (!isAddress(address)) {
    return NextResponse.json(
      {
        mode: "error",
        address: null,
        morphoAddress: MORPHO_BLUE_ADDRESS,
        loans: [],
        note: "Enter a valid 0x Robinhood Chain wallet address.",
      },
      { status: 400 }
    );
  }

  const rpcUrl = process.env.QN_ROBINHOOD_RPC_URL;
  if (!rpcUrl) {
    return NextResponse.json({
      mode: "error",
      address,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: [],
      note: "Quicknode Robinhood Chain RPC is not configured on this deployment.",
    });
  }

  const marketIds = marketIdsToCheck();

  try {
    const client = createPublicClient({
      chain: robinhoodChain,
      transport: http(rpcUrl, { batch: true }),
    });

    const positionResults = await client.multicall({
      multicallAddress: MULTICALL3,
      allowFailure: true,
      contracts: marketIds.map((id) => ({
        address: MORPHO_BLUE_ADDRESS,
        abi: MORPHO_ABI,
        functionName: "position" as const,
        args: [id, address as Address] as const,
      })),
    });

    const active: { id: Hex; borrowShares: bigint; collateral: bigint }[] = [];
    let failedReads = 0;
    positionResults.forEach((res, i) => {
      if (res.status !== "success") {
        failedReads += 1;
        return;
      }
      const [, borrowShares, collateral] = res.result as readonly [bigint, bigint, bigint];
      if (borrowShares > 0n || collateral > 0n) {
        active.push({ id: marketIds[i], borrowShares, collateral });
      }
    });

    if (active.length === 0) {
      return NextResponse.json({
        mode: "live",
        address,
        morphoAddress: MORPHO_BLUE_ADDRESS,
        marketsChecked: marketIds.length,
        loans: [],
        note:
          failedReads > 0
            ? `No active Morpho stock-token positions found for this wallet (${failedReads} market reads failed).`
            : `No active Morpho stock-token positions found for this wallet across ${marketIds.length} verified stock-token markets.`,
      });
    }

    const detailResults = await client.multicall({
      multicallAddress: MULTICALL3,
      allowFailure: true,
      contracts: active.flatMap((a) => [
        { address: MORPHO_BLUE_ADDRESS, abi: MORPHO_ABI, functionName: "market" as const, args: [a.id] as const },
        { address: MORPHO_BLUE_ADDRESS, abi: MORPHO_ABI, functionName: "idToMarketParams" as const, args: [a.id] as const },
      ]),
    });

    type Detail = {
      id: Hex;
      borrowShares: bigint;
      collateral: bigint;
      totalBorrowAssets: bigint;
      totalBorrowShares: bigint;
      loanToken: Address;
      collateralToken: Address;
      oracle: Address;
      irm: Address;
      lltv: bigint;
    };

    const details: Detail[] = [];
    active.forEach((a, i) => {
      const mk = detailResults[2 * i];
      const pr = detailResults[2 * i + 1];
      if (mk.status !== "success" || pr.status !== "success") return;
      const m = mk.result as readonly bigint[];
      const p = pr.result as readonly [Address, Address, Address, Address, bigint];
      details.push({
        ...a,
        totalBorrowAssets: m[2],
        totalBorrowShares: m[3],
        loanToken: p[0],
        collateralToken: p[1],
        oracle: p[2],
        irm: p[3],
        lltv: p[4],
      });
    });

    const metaResults = await client.multicall({
      multicallAddress: MULTICALL3,
      allowFailure: true,
      contracts: details.flatMap((d) => [
        { address: d.oracle, abi: ORACLE_ABI, functionName: "price" as const },
        { address: d.collateralToken, abi: ERC20_ABI, functionName: "symbol" as const },
        { address: d.collateralToken, abi: ERC20_ABI, functionName: "decimals" as const },
        { address: d.loanToken, abi: ERC20_ABI, functionName: "symbol" as const },
        { address: d.loanToken, abi: ERC20_ABI, functionName: "decimals" as const },
      ]),
    });

    let stockByAddress = new Map<string, StockTokenItem>();
    try {
      const st = await quicknodeRpc<{ tokens: StockTokenItem[] }>("qn_getStockTokens", [{}]);
      stockByAddress = new Map((st.tokens ?? []).map((t) => [t.address.toLowerCase(), t]));
    } catch {
      stockByAddress = new Map();
    }

    const loans: MorphoLoanPosition[] = [];
    details.forEach((d, i) => {
      const base = 5 * i;
      const priceRes = metaResults[base];
      const cSymRes = metaResults[base + 1];
      const cDecRes = metaResults[base + 2];
      const lSymRes = metaResults[base + 3];
      const lDecRes = metaResults[base + 4];

      const stock = stockByAddress.get(d.collateralToken.toLowerCase());
      const collateralSymbol =
        stock?.symbol ?? (cSymRes.status === "success" ? String(cSymRes.result) : "Unknown");
      const collateralName =
        stock?.name ?? `Stock token ${d.collateralToken.slice(0, 8)}...${d.collateralToken.slice(-4)}`;
      const collateralDecimals = cDecRes.status === "success" ? Number(cDecRes.result) : 18;
      const loanSymbol = lSymRes.status === "success" ? String(lSymRes.result) : "Unknown";
      const loanDecimals = lDecRes.status === "success" ? Number(lDecRes.result) : 6;
      const loanIsUsdg = d.loanToken.toLowerCase() === USDG_LOWER;

      const borrowedRaw =
        d.borrowShares > 0n
          ? (d.borrowShares * (d.totalBorrowAssets + VIRTUAL_ASSETS) +
              (d.totalBorrowShares + VIRTUAL_SHARES) -
              1n) /
            (d.totalBorrowShares + VIRTUAL_SHARES)
          : 0n;

      const borrowedAmount = Number(formatUnits(borrowedRaw, loanDecimals));
      const borrowedUsd = loanIsUsdg ? round2(borrowedAmount) : null;

      const price =
        priceRes.status === "success" && d.oracle !== "0x0000000000000000000000000000000000000000"
          ? (priceRes.result as bigint)
          : null;

      let collateralValueRaw: bigint | null = null;
      if (price !== null && price > 0n) {
        collateralValueRaw = (d.collateral * price) / ORACLE_PRICE_SCALE;
      }

      const collateralUsd =
        loanIsUsdg && collateralValueRaw !== null
          ? round2(Number(formatUnits(collateralValueRaw, loanDecimals)))
          : null;

      let ltvPct: number | null = null;
      if (borrowedRaw === 0n) {
        ltvPct = 0;
      } else if (collateralValueRaw !== null && collateralValueRaw > 0n) {
        ltvPct = round1(pct(borrowedRaw, collateralValueRaw));
      }

      const lltvPct = Number(formatUnits(d.lltv, 18)) * 100;
      const safetyBufferPct =
        ltvPct === null ? null : round1(Math.max(0, lltvPct - ltvPct));

      let riskLevel: MorphoLoanPosition["riskLevel"] = "unknown";
      if (safetyBufferPct !== null) {
        riskLevel = safetyBufferPct < 12 ? "danger" : safetyBufferPct < 24 ? "watch" : "safe";
      }

      const oracleStatus = stock ? (stock.oraclePaused ? "PAUSED" : "OK") : "UNKNOWN";

      let upcomingSplit: string | null = null;
      if (stock?.pending) {
        const when = new Date(stock.pending.effectiveAt * 1000).toISOString().slice(0, 10);
        upcomingSplit = `Multiplier change to ${stock.pending.uiMultiplierDecimal}x scheduled for ${when}`;
      }

      loans.push({
        id: `live-${d.id.slice(0, 10)}`,
        marketId: d.id,
        collateralSymbol,
        collateralName,
        collateralShares: trimAmount(Number(formatUnits(d.collateral, collateralDecimals)), 4),
        collateralUsd,
        loanSymbol,
        borrowedAmount,
        borrowedUsd,
        ltvPct,
        lltvPct: Number(lltvPct.toFixed(1)),
        safetyBufferPct,
        riskLevel,
        oracleStatus,
        upcomingSplit,
        isExample: false,
        collateralToken: d.collateralToken,
        loanToken: d.loanToken,
        marketParams: {
          loanToken: d.loanToken,
          collateralToken: d.collateralToken,
          oracle: d.oracle,
          irm: d.irm,
          lltv: d.lltv.toString(),
        },
        loanDecimals,
        collateralDecimals,
        borrowedRaw: borrowedRaw.toString(),
        collateralRaw: d.collateral.toString(),
        oraclePriceRaw: price !== null ? price.toString() : null,
      });
    });

    loans.sort((a, b) => (b.borrowedAmount ?? 0) - (a.borrowedAmount ?? 0));
    const borrowCount = loans.filter((l) => (l.borrowedAmount ?? 0) > 0).length;

    return NextResponse.json({
      mode: "live",
      address,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      marketsChecked: marketIds.length,
      loans,
      note:
        borrowCount > 0
          ? `Found ${borrowCount} Morpho stock-token borrow position(s) on Robinhood Chain, read live from Morpho Blue.`
          : `Found ${loans.length} Morpho stock-token collateral position(s) with no open borrow.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Live Morpho read unavailable.";
    const safeMessage = message.replace(/https?:\/\/\S+/g, "[rpc]");
    return NextResponse.json({
      mode: "error",
      address,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: [],
      note: `Live Morpho read failed: ${safeMessage.slice(0, 200)}`,
    });
  }
}
