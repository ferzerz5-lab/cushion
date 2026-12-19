import { NextResponse } from "next/server";
import { isAddress, type Address } from "viem";
import { cleanErr, getClient, simulateProtection } from "@/lib/protection";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: {
    marketId?: string;
    borrower?: string;
    caller?: string;
    action?: "repay" | "supplyCollateral";
    amountRaw?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const marketId = body.marketId?.trim() || "";
  const borrower = body.borrower?.trim() || "";
  const caller = body.caller?.trim() || borrower;
  const action = body.action === "supplyCollateral" ? "supplyCollateral" : "repay";

  if (!/^0x[0-9a-fA-F]{64}$/.test(marketId)) {
    return NextResponse.json({ ok: false, error: "marketId must be a 32-byte hex string." }, { status: 400 });
  }
  if (!isAddress(borrower) || !isAddress(caller)) {
    return NextResponse.json({ ok: false, error: "borrower and caller must be valid 0x addresses." }, { status: 400 });
  }

  let amountRaw: bigint;
  try {
    amountRaw = BigInt(body.amountRaw || "0");
    if (amountRaw <= 0n) throw new Error("Amount must be positive");
  } catch {
    return NextResponse.json({ ok: false, error: "amountRaw must be a positive integer string." }, { status: 400 });
  }

  try {
    const client = getClient();
    const result = await simulateProtection(client, {
      marketId,
      borrower: borrower as Address,
      caller: caller as Address,
      action,
      amountRaw,
    });
    if ("notFound" in result) {
      return NextResponse.json({ ok: false, error: "Market not found on Morpho Blue." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, simulation: result });
  } catch (err) {
    return NextResponse.json({ ok: false, error: cleanErr(err, "Simulation failed") }, { status: 500 });
  }
}
