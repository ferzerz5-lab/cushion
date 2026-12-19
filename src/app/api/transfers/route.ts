import { NextResponse } from "next/server";
import { isAddress } from "viem";
import {
  EXAMPLE_TRANSFERS,
  quicknodeRpc,
  type AssetTransferItem,
} from "@/lib/quicknode";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get("address")?.trim() || "";
  const forceExample = searchParams.get("mode") === "example";

  if (forceExample || !process.env.QN_ROBINHOOD_RPC_URL || !address || !isAddress(address)) {
    return NextResponse.json({
      mode: "example",
      address: isAddress(address) ? address : null,
      transfers: EXAMPLE_TRANSFERS,
      note: forceExample
        ? "Simulated replay mode active."
        : !process.env.QN_ROBINHOOD_RPC_URL
          ? "QN_ROBINHOOD_RPC_URL is not configured. Showing example transfer history."
          : "Enter a valid Robinhood Chain address to query Quicknode Explorer API (qn_getAssetTransfers).",
    });
  }

  try {
    const result = await quicknodeRpc<{
      data: AssetTransferItem[];
      page?: { cursor: string | null };
    }>("qn_getAssetTransfers", {
      accounts: [address],
      direction: "any",
      filter: {
        excludeZeroValue: true,
      },
      limit: 20,
    });

    return NextResponse.json({
      mode: "live",
      address,
      transfers: result.data ?? [],
      cursor: result.page?.cursor ?? null,
    });
  } catch (err) {
    return NextResponse.json({
      mode: "example",
      address,
      transfers: EXAMPLE_TRANSFERS,
      note:
        err instanceof Error
          ? `Quicknode Explorer API fallback: ${err.message}`
          : "Quicknode Explorer API unavailable.",
    });
  }
}
