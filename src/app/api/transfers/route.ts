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
  const forceExample = ["example", "replay"].includes(searchParams.get("mode") ?? "");

  if (forceExample) {
    return NextResponse.json({
      mode: "example",
      address: isAddress(address) ? address : null,
      transfers: EXAMPLE_TRANSFERS,
      note: "Showing example transfer history for Simulated Replay.",
    });
  }

  if (!address) {
    return NextResponse.json({
      mode: "idle",
      address: null,
      transfers: [],
      note: "Connect your wallet or paste a Robinhood Chain address to load live transfer history from Quicknode Explorer API.",
    });
  }

  if (!isAddress(address)) {
    return NextResponse.json(
      {
        mode: "error",
        address: null,
        transfers: [],
        note: "Enter a valid 0x Robinhood Chain address.",
      },
      { status: 400 }
    );
  }

  if (!process.env.QN_ROBINHOOD_RPC_URL) {
    return NextResponse.json({
      mode: "error",
      address,
      transfers: [],
      note: "Quicknode Robinhood Chain RPC is not configured on this deployment.",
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
    const message = err instanceof Error ? err.message : "Quicknode Explorer API unavailable.";
    const safeMessage = message.replace(/https?:\/\/\S+/g, "[rpc]");
    return NextResponse.json({
      mode: "error",
      address,
      transfers: [],
      note: `Quicknode Explorer API error: ${safeMessage.slice(0, 200)}`,
    });
  }
}
