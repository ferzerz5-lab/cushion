import { NextResponse } from "next/server";
import {
  EXAMPLE_CORPORATE_ACTIONS,
  EXAMPLE_ORACLE_HEALTH,
  EXAMPLE_STOCK_TOKENS,
  quicknodeRpc,
  type CorporateActionItem,
  type OracleHealthResult,
  type StockTokenItem,
} from "@/lib/quicknode";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const forceExample = ["example", "replay"].includes(searchParams.get("mode") ?? "");

  if (forceExample || !process.env.QN_ROBINHOOD_RPC_URL) {
    return NextResponse.json({
      mode: "example",
      reason: forceExample
        ? "Simulated replay mode active"
        : "QN_ROBINHOOD_RPC_URL is not configured on this deployment",
      tokens: EXAMPLE_STOCK_TOKENS,
      actions: EXAMPLE_CORPORATE_ACTIONS,
      oracleHealth: EXAMPLE_ORACLE_HEALTH,
    });
  }

  try {
    const [tokensRes, actionsRes, healthRes] = await Promise.all([
      quicknodeRpc<{
        blockNumber: string;
        blockHash: string;
        tokens: StockTokenItem[];
      }>("qn_getStockTokens", [{}]),
      quicknodeRpc<{
        blockNumber: string;
        blockHash: string;
        actions: CorporateActionItem[];
      }>("qn_getCorporateActions", [{ includeScheduled: true, limit: 25 }]),
      quicknodeRpc<OracleHealthResult>("qn_getOracleHealth", [{}]),
    ]);

    return NextResponse.json({
      mode: "live",
      blockNumber: tokensRes.blockNumber,
      tokens: tokensRes.tokens ?? [],
      actions: actionsRes.actions ?? [],
      oracleHealth: healthRes,
    });
  } catch (err) {
    return NextResponse.json({
      mode: "example",
      reason:
        err instanceof Error
          ? `Quicknode Stock Token API fallback: ${err.message}`
          : "Quicknode Stock Token API unavailable",
      tokens: EXAMPLE_STOCK_TOKENS,
      actions: EXAMPLE_CORPORATE_ACTIONS,
      oracleHealth: EXAMPLE_ORACLE_HEALTH,
    });
  }
}
