import { NextResponse } from "next/server";
import { formatUnits, isAddress, type Address } from "viem";
import type { MorphoLoanPosition } from "@/lib/quicknode";
import {
  cleanErr,
  computeActionAmount,
  getClient,
  simulateProtection,
  type ActionKind,
  type SimulationOutcome,
} from "@/lib/protection";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Rules = {
  triggerPct: number;
  restorePct: number;
  watchSplit: boolean;
  watchPausedFeed: boolean;
  action: ActionKind;
  simulate: boolean;
};

function num(v: unknown, d: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return d;
  return Math.min(max, Math.max(min, n));
}

function bool(v: unknown, d: boolean): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return v !== "false" && v !== "0";
  return d;
}

async function evaluate(request: Request, input: Record<string, unknown>) {
  const address = typeof input.address === "string" ? input.address.trim() : "";
  if (!isAddress(address)) {
    return NextResponse.json({ ok: false, error: "address must be a valid 0x address." }, { status: 400 });
  }
  const rules: Rules = {
    triggerPct: num(input.triggerPct, 15, 0, 100),
    restorePct: num(input.restorePct, 28, 0, 99),
    watchSplit: bool(input.watchSplit, true),
    watchPausedFeed: bool(input.watchPausedFeed, true),
    action: input.action === "collateral" || input.action === "supplyCollateral" ? "supplyCollateral" : "repay",
    simulate: bool(input.simulate, true),
  };

  // 1. Watch: read the wallet's live Morpho stock-token loans.
  const origin = new URL(request.url).origin;
  const loansRes = await fetch(origin + "/api/loans?address=" + encodeURIComponent(address), { cache: "no-store" });
  const loansJson = (await loansRes.json()) as { mode?: string; loans?: MorphoLoanPosition[]; error?: string };
  if (!loansRes.ok || loansJson.mode !== "live") {
    return NextResponse.json(
      { ok: false, error: (loansJson.error || "Live loan read failed").replace(/https?:\/\/\S+/g, "[rpc]") },
      { status: 502 }
    );
  }
  const loans = (loansJson.loans || []).filter((l) => !l.isExample);

  let client: ReturnType<typeof getClient> | null = null;
  if (rules.simulate) {
    try {
      client = getClient();
    } catch {
      client = null;
    }
  }

  const results = [];
  for (const loan of loans) {
    // 2. Detect: apply the user's rules.
    const reasons: string[] = [];
    if (loan.safetyBufferPct !== null && loan.safetyBufferPct < rules.triggerPct) {
      reasons.push("Safety buffer " + loan.safetyBufferPct.toFixed(1) + "% is below the " + rules.triggerPct + "% trigger");
    }
    if (rules.watchSplit && loan.upcomingSplit) reasons.push("Scheduled corporate action: " + loan.upcomingSplit);
    if (rules.watchPausedFeed && loan.oracleStatus === "PAUSED") reasons.push("Price feed is PAUSED");
    const triggered = reasons.length > 0;

    // 3. Calculate: size the action from live market parameters.
    let prepared: Record<string, unknown> | null = null;
    let simulation: SimulationOutcome | null = null;
    let simulationError: string | null = null;
    if (triggered && loan.marketParams && loan.borrowedRaw && loan.collateralRaw) {
      const { amountRaw, targetLtvPct } = computeActionAmount({
        action: rules.action,
        borrowedRaw: BigInt(loan.borrowedRaw),
        collateralRaw: BigInt(loan.collateralRaw),
        oraclePriceRaw: loan.oraclePriceRaw ? BigInt(loan.oraclePriceRaw) : null,
        lltvPct: loan.lltvPct,
        restorePct: rules.restorePct,
      });
      const decimals = rules.action === "repay" ? loan.loanDecimals ?? 6 : loan.collateralDecimals ?? 18;
      if (amountRaw > 0n) {
        // 4. Prepare and 5. verify with read-only eth_call. Nothing is broadcast.
        if (client) {
          try {
            const sim = await simulateProtection(client, {
              marketId: loan.marketId,
              borrower: address as Address,
              caller: address as Address,
              action: rules.action,
              amountRaw,
            });
            if ("notFound" in sim) simulationError = "Market not found on Morpho Blue.";
            else simulation = sim;
          } catch (e) {
            simulationError = cleanErr(e, "Simulation failed");
          }
        }
        prepared = {
          action: rules.action,
          targetLtvPct,
          amountRaw: amountRaw.toString(),
          amountFormatted: formatUnits(amountRaw, decimals),
          tokenSymbol: rules.action === "repay" ? loan.loanSymbol : loan.collateralSymbol,
          approveCalldata: simulation?.approveCalldata ?? null,
          actionCalldata: simulation?.actionCalldata ?? null,
        };
      } else {
        simulationError = "Could not size the action because the oracle price or debt is unavailable.";
      }
    }

    results.push({
      marketId: loan.marketId,
      collateralSymbol: loan.collateralSymbol,
      loanSymbol: loan.loanSymbol,
      ltvPct: loan.ltvPct,
      lltvPct: loan.lltvPct,
      safetyBufferPct: loan.safetyBufferPct,
      oracleStatus: loan.oracleStatus,
      upcomingSplit: loan.upcomingSplit,
      status: triggered ? "triggered" : "healthy",
      reasons,
      prepared,
      simulation,
      simulationError,
    });
  }

  const triggeredCount = results.filter((r) => r.status === "triggered").length;
  return NextResponse.json({
    ok: true,
    address,
    checkedAt: new Date().toISOString(),
    rules,
    loansChecked: results.length,
    triggeredCount,
    execution: {
      broadcast: false,
      note: "Cushion prepares and simulates the transactions. Sending them needs the borrower's wallet signature and funds.",
    },
    loans: results,
  });
}

export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const input: Record<string, unknown> = {};
  sp.forEach((v, k) => (input[k] = v));
  try {
    return await evaluate(request, input);
  } catch (e) {
    return NextResponse.json({ ok: false, error: cleanErr(e, "Protection check failed") }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }
  try {
    return await evaluate(request, body);
  } catch (e) {
    return NextResponse.json({ ok: false, error: cleanErr(e, "Protection check failed") }, { status: 500 });
  }
}
