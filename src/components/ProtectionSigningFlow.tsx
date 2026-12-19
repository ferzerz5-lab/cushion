"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck, Wallet } from "lucide-react";

const CHAIN_HEX = "0x1237";
const MORPHO_ADDRESS = "0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010";

export type SigningProps = {
  marketId: string;
  borrower: string;
  connectedWallet: string | null;
  onConnect: () => void;
  loanLabel: string;
  action: "repay" | "supplyCollateral";
  amountRaw: bigint;
  amountFormatted: string;
  tokenSymbol: string;
  tokenAddress: string;
  approveCalldata: string | null;
  actionCalldata: string | null;
  explorerUrl: string;
};

type Readiness = {
  tokenSymbol: string;
  amountFormatted: string;
  callerBalanceFormatted: string;
  callerAllowanceFormatted: string;
  hasSufficientBalance: boolean;
  needsApproval: boolean;
  ethCallStatus: "would_succeed" | "reverted";
  ethCallReason: string | null;
  afterApprovalStatus: "would_succeed" | "reverted" | "unavailable";
  afterApprovalReason: string | null;
  overall: "ready_to_sign" | "approve_first_then_sign" | "insufficient_balance" | "would_revert";
  callerEthFormatted: string;
  hasEthForGas: boolean;
};

type TxState = {
  kind: "approve" | "action";
  hash: string;
  status: "pending" | "confirmed" | "reverted" | "unknown";
  blockNumber?: string;
  confirmations?: string;
};

type Notice = { tone: "info" | "warn" | "error" | "ok"; text: string } | null;

function short(a: string) {
  return a.slice(0, 6) + "..." + a.slice(-4);
}

function fmt(v: string, d = 4) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: d }) : v;
}

function walletErrorMessage(err: unknown, label: string): Notice {
  const e = err as { code?: number; message?: string };
  const msg = (e?.message || "").toLowerCase();
  if (e?.code === 4001 || msg.includes("user rejected") || msg.includes("user denied") || msg.includes("rejected")) {
    return { tone: "warn", text: "You rejected the " + label + " request in your wallet. Nothing was sent." };
  }
  if (e?.code === 4902) {
    return { tone: "error", text: "Your wallet does not have Robinhood Chain (4663) added. Add it, switch to it, and try again." };
  }
  if (e?.code === 4100 || msg.includes("unauthorized")) {
    return { tone: "error", text: "Your wallet is not connected to this site. Connect it again and retry." };
  }
  if (e?.code === -32002) {
    return { tone: "warn", text: "Your wallet already has a pending request. Open the wallet and finish or close it first." };
  }
  if (msg.includes("insufficient funds")) {
    return { tone: "error", text: "The wallet does not have enough ETH to pay gas for " + label + "." };
  }
  return { tone: "error", text: label + " failed: " + (e?.message || "unknown wallet error").slice(0, 200) };
}

export function ProtectionSigningFlow(props: SigningProps) {
  const {
    marketId,
    borrower,
    connectedWallet,
    onConnect,
    loanLabel,
    action,
    amountRaw,
    amountFormatted,
    tokenSymbol,
    tokenAddress,
    approveCalldata,
    actionCalldata,
    explorerUrl,
  } = props;

  const [activeWallet, setActiveWallet] = useState<string | null>(connectedWallet);
  const [chainId, setChainId] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [readinessError, setReadinessError] = useState<string | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<"approve" | "action" | "switch" | null>(null);
  const [approveTx, setApproveTx] = useState<TxState | null>(null);
  const [actionTx, setActionTx] = useState<TxState | null>(null);
  const pollTimers = useRef<number[]>([]);

  useEffect(() => setActiveWallet(connectedWallet), [connectedWallet]);

  // Track wallet account, disconnect and network changes.
  useEffect(() => {
    const eth = window.ethereum as (Window["ethereum"] & { on?: (e: string, h: (...a: unknown[]) => void) => void; removeListener?: (e: string, h: (...a: unknown[]) => void) => void }) | undefined;
    if (!eth) return;
    eth.request({ method: "eth_chainId" }).then((c) => setChainId(String(c).toLowerCase())).catch(() => undefined);
    if (connectedWallet) {
      eth.request({ method: "eth_accounts" }).then((a) => {
        const list = Array.isArray(a) ? (a as string[]) : [];
        setActiveWallet(list.length ? list[0] : null);
      }).catch(() => undefined);
    }
    if (!eth.on) return;
    const onAccounts = (...a: unknown[]) => {
      const list = Array.isArray(a[0]) ? (a[0] as string[]) : [];
      if (list.length === 0) {
        setActiveWallet(null);
        setNotice({ tone: "warn", text: "Wallet disconnected. Connect it again to sign." });
      } else {
        setActiveWallet(list[0]);
        setNotice({ tone: "info", text: "Wallet account changed to " + short(list[0]) + "." });
      }
    };
    const onChain = (...a: unknown[]) => setChainId(String(a[0]).toLowerCase());
    eth.on("accountsChanged", onAccounts);
    eth.on("chainChanged", onChain);
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, [connectedWallet]);

  // Reset transactions when the loan, action or amount changes.
  useEffect(() => {
    setApproveTx(null);
    setActionTx(null);
    setNotice(null);
  }, [marketId, action, amountRaw]);

  const refreshReadiness = useCallback(async () => {
    if (!activeWallet || amountRaw <= 0n) {
      setReadiness(null);
      return;
    }
    setReadinessLoading(true);
    try {
      const qs = new URLSearchParams({
        marketId,
        borrower,
        caller: activeWallet,
        action,
        amountRaw: amountRaw.toString(),
      });
      const res = await fetch("/api/wallet-readiness?" + qs.toString(), { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Could not read wallet balances.");
      setReadiness(json.readiness as Readiness);
      setReadinessError(null);
    } catch (err) {
      setReadinessError(err instanceof Error ? err.message : "Could not read wallet balances.");
    } finally {
      setReadinessLoading(false);
    }
  }, [activeWallet, amountRaw, marketId, borrower, action]);

  useEffect(() => {
    refreshReadiness();
  }, [refreshReadiness]);

  useEffect(() => () => pollTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const pollStatus = useCallback(
    (kind: "approve" | "action", hash: string, tries = 0) => {
      const setTx = kind === "approve" ? setApproveTx : setActionTx;
      fetch("/api/tx-status?hash=" + hash, { cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          if (j.ok && (j.status === "confirmed" || j.status === "reverted")) {
            setTx({ kind, hash, status: j.status, blockNumber: j.blockNumber, confirmations: j.confirmations });
            const label = kind === "approve" ? "approval" : "protection";
            if (j.status === "confirmed") {
              setNotice({ tone: "ok", text: "The " + label + " transaction is confirmed on chain" + (j.blockNumber ? " in block " + Number(j.blockNumber).toLocaleString() : "") + "." });
              refreshReadiness();
              if (kind === "action") {
                window.setTimeout(refreshReadiness, 4000);
              }
              if (kind === "approve") {
                // Only unlock step 2 once the chain shows the allowance.
                window.setTimeout(refreshReadiness, 3000);
              }
            } else {
              setNotice({ tone: "error", text: "The " + label + " transaction was included but reverted on chain. Nothing changed." });
            }
            return;
          }
          if (tries < 60) {
            pollTimers.current.push(window.setTimeout(() => pollStatus(kind, hash, tries + 1), 3000));
          } else {
            setTx({ kind, hash, status: "unknown" });
          }
        })
        .catch(() => {
          if (tries < 60) pollTimers.current.push(window.setTimeout(() => pollStatus(kind, hash, tries + 1), 4000));
          else setTx({ kind, hash, status: "unknown" });
        });
    },
    [refreshReadiness]
  );

  const wrongNetwork = chainId !== null && chainId !== CHAIN_HEX;

  const ensureWalletReady = async (label: string): Promise<string | null> => {
    const eth = window.ethereum;
    if (!eth) {
      setNotice({ tone: "error", text: "No browser wallet detected. Open this page in your wallet's browser to sign " + label + "." });
      return null;
    }
    let accounts: string[] = [];
    try {
      const a = await eth.request({ method: "eth_accounts" });
      accounts = Array.isArray(a) ? (a as string[]) : [];
    } catch {
      accounts = [];
    }
    if (accounts.length === 0) {
      setActiveWallet(null);
      setNotice({ tone: "error", text: "No wallet is connected. Connect your wallet, then sign " + label + "." });
      return null;
    }
    setActiveWallet(accounts[0]);
    let current = "";
    try {
      current = String(await eth.request({ method: "eth_chainId" })).toLowerCase();
      setChainId(current);
    } catch {
      current = "";
    }
    if (current !== CHAIN_HEX) {
      try {
        await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
        const after = String(await eth.request({ method: "eth_chainId" })).toLowerCase();
        setChainId(after);
        if (after !== CHAIN_HEX) {
          setNotice({ tone: "error", text: "Wrong network. Switch your wallet to Robinhood Chain (4663) to sign " + label + "." });
          return null;
        }
      } catch (err) {
        const n = walletErrorMessage(err, "network switch");
        setNotice(
          n?.tone === "warn"
            ? { tone: "warn", text: "Network switch rejected. Switch your wallet to Robinhood Chain (4663) to sign " + label + "." }
            : { tone: "error", text: "Wrong network. Switch your wallet to Robinhood Chain (4663) to sign " + label + "." }
        );
        return null;
      }
    }
    return accounts[0];
  };

  const switchNetwork = async () => {
    setBusy("switch");
    try {
      await window.ethereum?.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
      const after = String(await window.ethereum?.request({ method: "eth_chainId" })).toLowerCase();
      setChainId(after);
      setNotice(after === CHAIN_HEX ? { tone: "ok", text: "Wallet is on Robinhood Chain (4663)." } : { tone: "error", text: "Wallet is still on another network." });
    } catch (err) {
      setNotice(walletErrorMessage(err, "network switch"));
    } finally {
      setBusy(null);
    }
  };

  const send = async (kind: "approve" | "action") => {
    const label = kind === "approve" ? "approval" : action === "repay" ? "repay" : "add collateral";
    const to = kind === "approve" ? tokenAddress : MORPHO_ADDRESS;
    const data = kind === "approve" ? approveCalldata : actionCalldata;
    if (!data) return;
    setNotice(null);
    setBusy(kind);
    try {
      const from = await ensureWalletReady(label);
      if (!from) return;
      const hash = (await window.ethereum!.request({
        method: "eth_sendTransaction",
        params: [{ from, to, data }],
      })) as string;
      const tx: TxState = { kind, hash, status: "pending" };
      if (kind === "approve") setApproveTx(tx);
      else setActionTx(tx);
      setNotice({ tone: "info", text: "The " + label + " transaction was submitted from your wallet. Waiting for confirmation on chain." });
      pollStatus(kind, hash);
    } catch (err) {
      setNotice(walletErrorMessage(err, label));
    } finally {
      setBusy(null);
    }
  };

  const actionName = action === "repay" ? "Repay" : "Add collateral";
  const insufficient = readiness ? !readiness.hasSufficientBalance : false;
  const noGas = readiness ? !readiness.hasEthForGas : false;
  const approved = readiness ? !readiness.needsApproval : false;
  const approveConfirmed = approveTx?.status === "confirmed";
  // Step 2 unlocks only when the chain shows the Morpho allowance covers the amount.
  const approvalDone = approved;
  const actionConfirmed = actionTx?.status === "confirmed";
  const simulationBlocks = readiness?.overall === "would_revert";
  const ownerMismatch = Boolean(activeWallet && borrower && activeWallet.toLowerCase() !== borrower.toLowerCase());

  const approveDisabled = !readiness || insufficient || approvalDone || busy !== null || approveTx?.status === "pending";
  const actionDisabled =
    !readiness ||
    insufficient ||
    !approvalDone ||
    simulationBlocks ||
    busy !== null ||
    actionTx?.status === "pending" ||
    actionConfirmed;

  const toneClass = (t: NonNullable<Notice>["tone"]) =>
    t === "ok"
      ? "border-[#2CC49B]/40 bg-[#2CC49B]/10 text-[#2CC49B]"
      : t === "info"
        ? "border-[var(--obs-line)] bg-[var(--obs-1)] text-[var(--bone-2)]"
        : t === "warn"
          ? "border-[#F0A93B]/40 bg-[#F0A93B]/10 text-[#F0A93B]"
          : "border-[#F25F57]/40 bg-[#F25F57]/12 text-[#F25F57]";

  const txLine = (tx: TxState | null) =>
    tx && (
      <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--bone-2)]">
        <span
          className={
            tx.status === "confirmed" ? "font-semibold text-[#2CC49B]" : tx.status === "reverted" ? "font-semibold text-[#F25F57]" : "font-semibold text-[#F0A93B]"
          }
        >
          {tx.status === "confirmed"
            ? "CONFIRMED" + (tx.blockNumber ? " in block " + Number(tx.blockNumber).toLocaleString() : "")
            : tx.status === "reverted"
              ? "REVERTED on chain"
              : tx.status === "unknown"
                ? "NOT CONFIRMED YET, check the explorer"
                : "PENDING confirmation"}
        </span>
        <a href={explorerUrl + "/tx/" + tx.hash} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
          {short(tx.hash)} <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    );

  return (
    <div className="rounded-xl border border-[var(--obs-line)] bg-[var(--obs-1)] p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--bone)]">
          <ShieldCheck className="h-4 w-4 text-[var(--pine-lit)]" />
          Protect this loan from your wallet
        </div>
        {activeWallet && (
          <button type="button" onClick={refreshReadiness} className="font-mono text-[10px] text-[var(--bone-muted)] underline">
            {readinessLoading ? "Checking..." : "Refresh"}
          </button>
        )}
      </div>

      {/* Summary */}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
        <dt className="text-[var(--bone-muted)]">Loan</dt>
        <dd className="text-right font-semibold text-[var(--bone)]">{loanLabel}</dd>
        <dt className="text-[var(--bone-muted)]">Action</dt>
        <dd className="text-right font-semibold text-[var(--bone)]">{actionName}</dd>
        <dt className="text-[var(--bone-muted)]">Amount</dt>
        <dd className="text-right font-mono font-semibold text-[var(--bone)]">
          {fmt(amountFormatted, 6)} {tokenSymbol}
        </dd>
        <dt className="text-[var(--bone-muted)]">Loan owner</dt>
        <dd className="text-right font-mono text-[var(--bone-2)]">{short(borrower)}</dd>
        <dt className="text-[var(--bone-muted)]">Signing wallet</dt>
        <dd className="text-right font-mono text-[var(--bone-2)]">{activeWallet ? short(activeWallet) : "Not connected"}</dd>
        {readiness && (
          <>
            <dt className="text-[var(--bone-muted)]">Wallet {tokenSymbol} balance</dt>
            <dd className={"text-right font-mono " + (readiness.hasSufficientBalance ? "text-[#2CC49B]" : "text-[#F25F57]")}>
              {fmt(readiness.callerBalanceFormatted, 6)} ({readiness.hasSufficientBalance ? "enough" : "not enough"})
            </dd>
            <dt className="text-[var(--bone-muted)]">Approval to Morpho</dt>
            <dd className={"text-right font-mono " + (approvalDone ? "text-[#2CC49B]" : "text-[#F0A93B]")}>
              {approvalDone ? "Approved" : "Needed"}
            </dd>
            <dt className="text-[var(--bone-muted)]">Wallet ETH for gas</dt>
            <dd className={"text-right font-mono " + (readiness.hasEthForGas ? "text-[#2CC49B]" : "text-[#F25F57]")}>
              {fmt(readiness.callerEthFormatted, 6)}
            </dd>
          </>
        )}
      </dl>

      {!activeWallet && (
        <button
          type="button"
          onClick={onConnect}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--pine-lit)]/40 bg-[var(--pine-lit)]/12 px-3 py-2.5 text-xs font-semibold text-[var(--pine-lit)]"
        >
          <Wallet className="h-3.5 w-3.5" />
          Connect wallet to sign
        </button>
      )}

      {activeWallet && wrongNetwork && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F0A93B]/40 bg-[#F0A93B]/10 p-2.5 text-[11px] text-[#F0A93B]">
          <span>Your wallet is on another network.</span>
          <button type="button" onClick={switchNetwork} disabled={busy !== null} className="rounded-lg border border-[#F0A93B]/50 px-2.5 py-1 font-semibold">
            Switch to Robinhood Chain
          </button>
        </div>
      )}

      {ownerMismatch && (
        <p className="rounded-lg border border-[#F0A93B]/40 bg-[#F0A93B]/10 p-2.5 text-[11px] text-[#F0A93B]">
          The connected wallet is not the owner of this loan. Morpho lets any wallet repay or add collateral for a borrower, but the tokens and gas come from the connected wallet.
        </p>
      )}

      {readinessError && <p className="break-all font-mono text-[11px] text-[#F25F57]">{readinessError}</p>}

      {activeWallet && readiness && insufficient && (
        <p className="rounded-lg border border-[#F25F57]/40 bg-[#F25F57]/12 p-2.5 text-[11px] text-[#F25F57]">
          This wallet holds {fmt(readiness.callerBalanceFormatted, 6)} {tokenSymbol}, less than the {fmt(amountFormatted, 6)} {tokenSymbol} needed. The{" "}
          {action === "repay" ? "repay" : "collateral"} transaction cannot succeed from this wallet. Lower the amount or use a wallet that holds enough {tokenSymbol}.
        </p>
      )}
      {activeWallet && readiness && !insufficient && noGas && (
        <p className="rounded-lg border border-[#F25F57]/40 bg-[#F25F57]/12 p-2.5 text-[11px] text-[#F25F57]">
          This wallet has no ETH on Robinhood Chain to pay gas, so it cannot send these transactions.
        </p>
      )}
      {activeWallet && readiness && simulationBlocks && (
        <p className="break-all rounded-lg border border-[#F25F57]/40 bg-[#F25F57]/12 p-2.5 text-[11px] text-[#F25F57]">
          The simulation shows this action would fail even after approval{readiness.afterApprovalReason ? ": " + readiness.afterApprovalReason : "."}
        </p>
      )}

      {activeWallet && amountRaw > 0n && (
        <ol className="space-y-2.5">
          {/* Step 1 */}
          <li className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-0)] p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--bone)]">Step 1. Approve {tokenSymbol}</span>
              {approvalDone && <CheckCircle2 className="h-4 w-4 text-[#2CC49B]" />}
            </div>
            <p className="mt-1 text-[11px] text-[var(--bone-2)]">
              {approveConfirmed && !approved
                ? "Approval confirmed. Waiting for the allowance to show on chain, then step 2 unlocks. Use Refresh if it does not update."
                : approvalDone
                ? "Morpho is allowed to take the " + tokenSymbol + " for this action."
                : "Lets Morpho Blue take " + fmt(amountFormatted, 6) + " " + tokenSymbol + " from this wallet."}
            </p>
            <button
              type="button"
              disabled={approveDisabled}
              onClick={() => send("approve")}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#F0A93B]/40 bg-[#F0A93B]/12 px-3 py-2.5 text-xs font-semibold text-[#F0A93B] disabled:opacity-40"
            >
              {busy === "approve" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {approvalDone ? "Approved" : approveConfirmed ? "Approval confirmed" : busy === "approve" ? "Confirm in wallet..." : "Approve " + tokenSymbol}
            </button>
            {txLine(approveTx)}
          </li>

          {/* Step 2 */}
          <li className="rounded-lg border border-[var(--obs-line)] bg-[var(--obs-0)] p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--bone)]">
                Step 2. {action === "repay" ? "Repay debt" : "Add collateral"}
              </span>
              {actionConfirmed && <CheckCircle2 className="h-4 w-4 text-[#2CC49B]" />}
            </div>
            <p className="mt-1 text-[11px] text-[var(--bone-2)]">
              {action === "repay"
                ? "Repays " + fmt(amountFormatted, 6) + " " + tokenSymbol + " of this loan's debt on Morpho Blue."
                : "Adds " + fmt(amountFormatted, 6) + " " + tokenSymbol + " as collateral to this loan on Morpho Blue."}
              {!approvalDone && !insufficient ? " Available after step 1 is confirmed." : ""}
            </p>
            <button
              type="button"
              disabled={actionDisabled}
              onClick={() => send("action")}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--pine-lit)] px-3 py-2.5 text-xs font-semibold text-[var(--obs-0)] disabled:opacity-40"
            >
              {busy === "action" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {actionConfirmed ? "Confirmed" : busy === "action" ? "Confirm in wallet..." : "Sign " + (action === "repay" ? "Repay" : "Add Collateral")}
            </button>
            {txLine(actionTx)}
          </li>
        </ol>
      )}

      {notice && <p className={"rounded-lg border p-2.5 text-[11px] " + toneClass(notice.tone)}>{notice.text}</p>}

      <p className="text-[10px] text-[var(--bone-muted)]">
        Each step opens your wallet. Nothing is sent unless you confirm it there. Status comes from reading the transaction receipt on Robinhood Chain.
      </p>
    </div>
  );
}
