import { NextResponse } from "next/server";
import { createPublicClient, formatUnits, http, isAddress, type Address, type Hex } from "viem";
import { MORPHO_ABI, MORPHO_BLUE_ADDRESS, robinhoodChain } from "@/lib/chain";
import { EXAMPLE_LOANS, type MorphoLoanPosition } from "@/lib/quicknode";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address")?.trim() || "";
  const forceExample = searchParams.get("mode") === "example";

  if (forceExample) {
    return NextResponse.json({
      mode: "example",
      address: address || null,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: EXAMPLE_LOANS,
      note: "Showing clearly labeled example Morpho positions for Simulated Replay.",
    });
  }

  if (!address || !isAddress(address)) {
    return NextResponse.json({
      mode: "example",
      address: null,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: EXAMPLE_LOANS,
      note: "Enter or connect a Robinhood Chain wallet address to inspect live Morpho positions.",
    });
  }

  const rpcUrl = process.env.QN_ROBINHOOD_RPC_URL;
  if (!rpcUrl) {
    return NextResponse.json({
      mode: "example",
      address,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: EXAMPLE_LOANS,
      note: "QN_ROBINHOOD_RPC_URL is not configured. Showing example data.",
    });
  }

  const marketIdsEnv = (process.env.MORPHO_MARKET_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is Hex => /^0x[0-9a-fA-F]{64}$/.test(s));

  if (marketIdsEnv.length === 0) {
    return NextResponse.json({
      mode: "live",
      address,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: [],
      note: "Connected to Robinhood Chain Morpho Blue. Set MORPHO_MARKET_IDS to query specific stock-token market IDs for this address, or switch on Simulated Replay.",
    });
  }

  try {
    const client = createPublicClient({
      chain: robinhoodChain,
      transport: http(rpcUrl),
    });

    const loans: MorphoLoanPosition[] = [];

    for (const marketId of marketIdsEnv) {
      const [pos, mkt, params] = await Promise.all([
        client.readContract({
          address: MORPHO_BLUE_ADDRESS,
          abi: MORPHO_ABI,
          functionName: "position",
          args: [marketId, address as Address],
        }),
        client.readContract({
          address: MORPHO_BLUE_ADDRESS,
          abi: MORPHO_ABI,
          functionName: "market",
          args: [marketId],
        }),
        client.readContract({
          address: MORPHO_BLUE_ADDRESS,
          abi: MORPHO_ABI,
          functionName: "idToMarketParams",
          args: [marketId],
        }),
      ]);

      const borrowShares = pos[1];
      const collateralRaw = pos[2];
      if (borrowShares === 0n && collateralRaw === 0n) continue;

      const totalBorrowAssets = mkt[2];
      const totalBorrowShares = mkt[3];
      const borrowedRaw =
        totalBorrowShares > 0n
          ? (borrowShares * totalBorrowAssets) / totalBorrowShares
          : 0n;

      const lltvPct = Number(formatUnits(params[4], 18)) * 100;
      const borrowedUsd = Number(formatUnits(borrowedRaw, 6));
      const collateralShares = Number(formatUnits(collateralRaw, 18)).toFixed(4);

      loans.push({
        id: `live-${marketId.slice(0, 10)}`,
        marketId,
        collateralSymbol: "STOCK",
        collateralName: `Collateral ${params[1].slice(0, 8)}...${params[1].slice(-4)}`,
        collateralShares,
        collateralUsd: 0,
        loanSymbol: "USDG",
        borrowedUsd,
        ltvPct: 0,
        lltvPct: Number(lltvPct.toFixed(1)),
        safetyBufferPct: Number(lltvPct.toFixed(1)),
        riskLevel: "safe",
        oracleStatus: "OK",
        upcomingSplit: null,
        isExample: false,
      });
    }

    return NextResponse.json({
      mode: "live",
      address,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans,
      note:
        loans.length === 0
          ? "No active Morpho borrow positions found for this wallet in the configured markets."
          : `Found ${loans.length} active Morpho position(s) on Robinhood Chain.`,
    });
  } catch (err) {
    return NextResponse.json({
      mode: "example",
      address,
      morphoAddress: MORPHO_BLUE_ADDRESS,
      loans: EXAMPLE_LOANS,
      note:
        err instanceof Error
          ? `Live Morpho read fallback: ${err.message}`
          : "Live Morpho read unavailable.",
    });
  }
}
