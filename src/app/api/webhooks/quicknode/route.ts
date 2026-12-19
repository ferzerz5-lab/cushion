import { NextResponse } from "next/server";

interface MorphoDecodedEvent {
  eventName: string;
  marketId: string | null;
  borrower: string | null;
  blockNumber: string | null;
  txHash: string | null;
}

interface ParsedWebhookSummary {
  receivedAt: string;
  eventCount: number;
  blockNumbers: string[];
  morphoMatches: number;
  decodedMorphoEvents: MorphoDecodedEvent[];
}

const recentEvents: ParsedWebhookSummary[] = [];
const MAX_RECENT = 20;
const MORPHO_LOWER = "0x9d53d5e3bd5e8d4cbfa6db1ca238aea02e651010";

const MORPHO_TOPICS: Record<string, string> = {
  "0x570954540bed6b1304a87dfe815a5eda4a648f7097a16240dcd85c9b5fd42a43": "Borrow",
  "0x52acb05cebbd3cd39715469f22afbf5a17496295ef3bc9bb5944056c63ccaa09": "Repay",
  "0xa3b9472a1399e17e123f3c2e6586c23e504184d504de59cdaa2b375e880c6184": "SupplyCollateral",
  "0xe80ebd7cc9223d7382aab2e0d1d6155c65651f83d53c8b9b06901d167e321142": "WithdrawCollateral",
  "0xa4946ede45d0c6f06a0f5ce92c9ad3b4751452d2fe0e25010783bcab57a67e41": "Liquidate",
  "0xac4b2400f169220b0c0afdde7a0b32e775ba727ea1cb30b35f935cdaab8683ac": "CreateMarket",
};

function isAuthorized(request: Request): boolean {
  const expected = process.env.QN_WEBHOOK_SECRET;
  if (!expected) return true;

  const headerSecret =
    request.headers.get("x-qn-secret") ||
    request.headers.get("x-webhook-secret") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";

  return headerSecret === expected;
}

function topicToAddress(topic: unknown): string | null {
  if (typeof topic !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(topic)) return null;
  return "0x" + topic.slice(26);
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    webhookSecured: Boolean(process.env.QN_WEBHOOK_SECRET),
    recentEvents,
  });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Invalid webhook secret" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const items = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === "object" &&
        "data" in payload &&
        Array.isArray((payload as { data: unknown[] }).data)
      ? (payload as { data: unknown[] }).data
      : [payload];

  const blockNumbers = new Set<string>();
  const decodedMorphoEvents: MorphoDecodedEvent[] = [];
  let morphoMatches = 0;

  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const blockNum =
      typeof rec.blockNumber === "string" || typeof rec.blockNumber === "number"
        ? String(rec.blockNumber)
        : null;
    if (blockNum) blockNumbers.add(blockNum);

    const addr = typeof rec.address === "string" ? rec.address.toLowerCase() : "";
    if (addr === MORPHO_LOWER) {
      morphoMatches += 1;
      const topics = Array.isArray(rec.topics) ? rec.topics : [];
      const t0 = typeof topics[0] === "string" ? topics[0].toLowerCase() : "";
      const eventName = MORPHO_TOPICS[t0] ?? "MorphoEvent";
      const marketId =
        typeof topics[1] === "string" && /^0x[0-9a-fA-F]{64}$/.test(topics[1])
          ? topics[1]
          : null;
      const borrower =
        eventName === "Borrow" || eventName === "Repay"
          ? topicToAddress(topics[3]) ?? topicToAddress(topics[2])
          : topicToAddress(topics[2]);
      if (decodedMorphoEvents.length < 15) {
        decodedMorphoEvents.push({
          eventName,
          marketId,
          borrower,
          blockNumber: blockNum,
          txHash: typeof rec.transactionHash === "string" ? rec.transactionHash : null,
        });
      }
    }
  }

  const summary: ParsedWebhookSummary = {
    receivedAt: new Date().toISOString(),
    eventCount: items.length,
    blockNumbers: Array.from(blockNumbers).slice(0, 10),
    morphoMatches,
    decodedMorphoEvents,
  };

  recentEvents.unshift(summary);
  if (recentEvents.length > MAX_RECENT) {
    recentEvents.length = MAX_RECENT;
  }

  // Event-driven automatic check: for each borrower touched by a Morpho event,
  // re-read their live loans, apply the default rules, and prepare and simulate
  // any protection action. Read-only; nothing is broadcast.
  const borrowers = Array.from(
    new Set(
      decodedMorphoEvents
        .filter((e) => e.borrower && e.eventName !== "CreateMarket")
        .map((e) => (e.borrower as string).toLowerCase())
    )
  ).slice(0, 3);
  const origin = new URL(request.url).origin;
  const protectionChecks = await Promise.all(
    borrowers.map(async (borrower) => {
      try {
        const res = await fetch(origin + "/api/protection/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: borrower }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          loansChecked?: number;
          triggeredCount?: number;
          loans?: Array<{
            marketId: string;
            collateralSymbol: string;
            status: string;
            reasons: string[];
            prepared: unknown;
            simulation: { overall?: string } | null;
          }>;
        };
        if (!res.ok || !json.ok) return { borrower, ok: false };
        return {
          borrower,
          ok: true,
          loansChecked: json.loansChecked ?? 0,
          triggeredCount: json.triggeredCount ?? 0,
          triggered: (json.loans ?? [])
            .filter((l) => l.status === "triggered")
            .map((l) => ({
              marketId: l.marketId,
              collateralSymbol: l.collateralSymbol,
              reasons: l.reasons,
              prepared: l.prepared,
              simulationOverall: l.simulation?.overall ?? null,
            })),
        };
      } catch {
        return { borrower, ok: false };
      }
    })
  );

  return NextResponse.json({
    ok: true,
    source: "quicknode-streams-webhook",
    summary,
    protectionChecks,
  });
}
