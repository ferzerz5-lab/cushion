import { NextResponse } from "next/server";

interface ParsedWebhookSummary {
  receivedAt: string;
  eventCount: number;
  blockNumbers: string[];
  morphoMatches: number;
  sampleTopics: string[];
}

const recentEvents: ParsedWebhookSummary[] = [];
const MAX_RECENT = 20;
const MORPHO_LOWER = "0x9d53d5e3bd5e8d4cbfa6db1ca238aea02e651010";

function isAuthorized(request: Request): boolean {
  const expected = process.env.QN_WEBHOOK_SECRET;
  if (!expected) return true;

  const headerSecret =
    request.headers.get("x-qn-secret") ||
    request.headers.get("x-webhook-secret") ||
    request.headers.get("authorization")?.replace(/^Bearers+/i, "") ||
    "";

  return headerSecret === expected;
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
    return NextResponse.json(
      { ok: false, error: "Invalid webhook secret" },
      { status: 401 }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const items = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && "data" in payload && Array.isArray((payload as { data: unknown[] }).data)
      ? (payload as { data: unknown[] }).data
      : [payload];

  const blockNumbers = new Set<string>();
  const sampleTopics: string[] = [];
  let morphoMatches = 0;

  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.blockNumber === "string" || typeof rec.blockNumber === "number") {
      blockNumbers.add(String(rec.blockNumber));
    }
    const addr = typeof rec.address === "string" ? rec.address.toLowerCase() : "";
    if (addr === MORPHO_LOWER) {
      morphoMatches += 1;
    }
    if (Array.isArray(rec.topics) && typeof rec.topics[0] === "string" && sampleTopics.length < 5) {
      sampleTopics.push(rec.topics[0]);
    }
  }

  const summary: ParsedWebhookSummary = {
    receivedAt: new Date().toISOString(),
    eventCount: items.length,
    blockNumbers: Array.from(blockNumbers).slice(0, 10),
    morphoMatches,
    sampleTopics,
  };

  recentEvents.unshift(summary);
  if (recentEvents.length > MAX_RECENT) {
    recentEvents.length = MAX_RECENT;
  }

  return NextResponse.json({
    ok: true,
    source: "quicknode-streams-webhook",
    summary,
  });
}
