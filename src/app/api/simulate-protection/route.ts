import { NextResponse } from "next/server";
import {
  createPublicClient,
  encodeFunctionData,
  formatUnits,
  http,
  isAddress,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { MORPHO_ABI, MORPHO_BLUE_ADDRESS, robinhoodChain } from "@/lib/chain";

const ERC20_ABI = parseAbi([
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
]);

interface SimulateRequestBody {
  marketId?: string;
  borrower?: string;
  caller?: string;
  action?: "repay" | "supplyCollateral";
  amountRaw?: string;
}

export async function POST(request: Request) {
  const rpcUrl = process.env.QN_ROBINHOOD_RPC_URL;
  if (!rpcUrl) {
    return NextResponse.json(
      { ok: false, error: "Quicknode Robinhood Chain RPC is not configured on this deployment." },
      { status: 503 }
    );
  }

  let body: SimulateRequestBody;
  try {
    body = (await request.json()) as SimulateRequestBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const marketId = body.marketId?.trim() || "";
  const borrower = body.borrower?.trim() || "";
  const caller = body.caller?.trim() || borrower;
  const action = body.action === "supplyCollateral" ? "supplyCollateral" : "repay";

  if (!/^0x[0-9a-fA-F]{64}$/.test(marketId)) {
    return NextResponse.json({ ok: false, error: "Invalid bytes32 marketId." }, { status: 400 });
  }
  if (!isAddress(borrower) || !isAddress(caller)) {
    return NextResponse.json({ ok: false, error: "Invalid borrower or caller address." }, { status: 400 });
  }

  let amountRaw: bigint;
  try {
    amountRaw = BigInt(body.amountRaw || "0");
    if (amountRaw <= 0n) throw new Error("Amount must be positive");
  } catch {
    return NextResponse.json({ ok: false, error: "amountRaw must be a positive integer string." }, { status: 400 });
  }

  try {
    const client = createPublicClient({
      chain: robinhoodChain,
      transport: http(rpcUrl),
    });

    const params = await client.readContract({
      address: MORPHO_BLUE_ADDRESS,
      abi: MORPHO_ABI,
      functionName: "idToMarketParams",
      args: [marketId as Hex],
    });

    const marketParams = {
      loanToken: params[0] as Address,
      collateralToken: params[1] as Address,
      oracle: params[2] as Address,
      irm: params[3] as Address,
      lltv: params[4] as bigint,
    };

    if (marketParams.loanToken === "0x0000000000000000000000000000000000000000") {
      return NextResponse.json({ ok: false, error: "Market not found on Morpho Blue." }, { status: 404 });
    }

    const tokenAddress = action === "repay" ? marketParams.loanToken : marketParams.collateralToken;

    const [symbol, decimals, balance, allowance] = await Promise.all([
      client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "symbol" }),
      client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "decimals" }),
      client.readContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [caller as Address],
      }),
      client.readContract({
        address: tokenAddress,
        abi: ERC20_ABI,
        functionName: "allowance",
        args: [caller as Address, MORPHO_BLUE_ADDRESS],
      }),
    ]);

    const approveCalldata = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: "approve",
      args: [MORPHO_BLUE_ADDRESS, amountRaw],
    });

    const actionCalldata =
      action === "repay"
        ? encodeFunctionData({
            abi: MORPHO_ABI,
            functionName: "repay",
            args: [marketParams, amountRaw, 0n, borrower as Address, "0x"],
          })
        : encodeFunctionData({
            abi: MORPHO_ABI,
            functionName: "supplyCollateral",
            args: [marketParams, amountRaw, borrower as Address, "0x"],
          });

    let ethCallStatus: "would_succeed" | "reverted" = "would_succeed";
    let ethCallReason: string | null = null;

    try {
      await client.call({
        account: caller as Address,
        to: MORPHO_BLUE_ADDRESS,
        data: actionCalldata,
      });
    } catch (callErr) {
      ethCallStatus = "reverted";
      const rawMsg = callErr instanceof Error ? callErr.message : "Execution reverted";
      ethCallReason = rawMsg.replace(/https?:\/\/\S+/g, "[rpc]").slice(0, 220);
    }

    return NextResponse.json({
      ok: true,
      simulation: {
        action,
        marketId,
        morphoAddress: MORPHO_BLUE_ADDRESS,
        tokenAddress,
        tokenSymbol: symbol,
        tokenDecimals: Number(decimals),
        amountFormatted: formatUnits(amountRaw, Number(decimals)),
        callerBalanceFormatted: formatUnits(balance, Number(decimals)),
        callerAllowanceFormatted: formatUnits(allowance, Number(decimals)),
        hasSufficientBalance: balance >= amountRaw,
        needsApproval: allowance < amountRaw,
        ethCallStatus,
        ethCallReason,
        approveCalldata,
        actionCalldata,
      },
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : "Simulation failed";
    return NextResponse.json(
      { ok: false, error: rawMsg.replace(/https?:\/\/\S+/g, "[rpc]").slice(0, 220) },
      { status: 500 }
    );
  }
}
