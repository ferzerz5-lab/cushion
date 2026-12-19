import { NextResponse } from "next/server";
import { formatUnits, type Hex } from "viem";
import { BLOCKSCOUT_URL } from "@/lib/chain";
import { cleanErr, getClient } from "@/lib/protection";

export const dynamic = "force-dynamic";

/** Reads a transaction receipt from chain. Reports pending until the receipt exists. */
export async function GET(request: Request) {
  const hash = (new URL(request.url).searchParams.get("hash") || "").trim();
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) {
    return NextResponse.json({ ok: false, error: "hash must be a 32-byte transaction hash." }, { status: 400 });
  }
  try {
    const client = getClient();
    let receipt = null;
    try {
      receipt = await client.getTransactionReceipt({ hash: hash as Hex });
    } catch {
      receipt = null;
    }
    if (!receipt) {
      let known = false;
      try {
        known = Boolean(await client.getTransaction({ hash: hash as Hex }));
      } catch {
        known = false;
      }
      return NextResponse.json({ ok: true, status: "pending", seenByNode: known, explorerUrl: BLOCKSCOUT_URL + "/tx/" + hash });
    }
    const head = await client.getBlockNumber();
    return NextResponse.json({
      ok: true,
      status: receipt.status === "success" ? "confirmed" : "reverted",
      blockNumber: receipt.blockNumber.toString(),
      confirmations: (head - receipt.blockNumber + 1n).toString(),
      gasUsed: receipt.gasUsed.toString(),
      feeEth: formatUnits(receipt.gasUsed * receipt.effectiveGasPrice, 18),
      explorerUrl: BLOCKSCOUT_URL + "/tx/" + hash,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: cleanErr(err, "Status read failed") }, { status: 500 });
  }
}
