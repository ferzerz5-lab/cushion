import { NextResponse } from "next/server";
import { formatUnits, isAddress, type Address, type Hex } from "viem";
import { MORPHO_ABI, MORPHO_BLUE_ADDRESS } from "@/lib/chain";
import { ERC20_ABI, cleanErr, getClient, simulateProtection, type ActionKind } from "@/lib/protection";

export const dynamic = "force-dynamic";

/**
 * Read-only check of the signing wallet for one protection action:
 * token balance, Morpho allowance, ETH for gas, and eth_call simulation
 * (including the state right after approval). Nothing is broadcast.
 */
export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const marketId = (sp.get("marketId") || "").trim();
  const borrower = (sp.get("borrower") || "").trim();
  const caller = (sp.get("caller") || "").trim();
  const action: ActionKind = sp.get("action") === "supplyCollateral" ? "supplyCollateral" : "repay";
  let amountRaw: bigint;
  try {
    amountRaw = BigInt(sp.get("amountRaw") || "0");
  } catch {
    amountRaw = -1n;
  }
  if (!/^0x[0-9a-fA-F]{64}$/.test(marketId) || !isAddress(borrower) || !isAddress(caller) || amountRaw <= 0n) {
    return NextResponse.json({ ok: false, error: "marketId, borrower, caller and a positive amountRaw are required." }, { status: 400 });
  }
  try {
    const client = getClient();
    const [sim, ethBalance] = await Promise.all([
      simulateProtection(client, { marketId, borrower: borrower as Address, caller: caller as Address, action, amountRaw }),
      client.getBalance({ address: caller as Address }),
    ]);
    if ("notFound" in sim) return NextResponse.json({ ok: false, error: "Market not found on Morpho Blue." }, { status: 404 });

    // Position of the borrower, so the desk can show whether the loan is still open.
    let position: { borrowShares: string; collateral: string } | null = null;
    try {
      const pos = await client.readContract({
        address: MORPHO_BLUE_ADDRESS,
        abi: MORPHO_ABI,
        functionName: "position",
        args: [marketId as Hex, borrower as Address],
      });
      position = { borrowShares: (pos[1] as bigint).toString(), collateral: (pos[2] as bigint).toString() };
    } catch {
      position = null;
    }

    return NextResponse.json({
      ok: true,
      checkedAt: new Date().toISOString(),
      readiness: {
        ...sim,
        callerEthFormatted: formatUnits(ethBalance, 18),
        hasEthForGas: ethBalance > 0n,
        position,
      },
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: cleanErr(err, "Readiness check failed") }, { status: 500 });
  }
}
