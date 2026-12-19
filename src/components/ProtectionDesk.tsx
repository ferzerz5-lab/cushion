"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { isAddress, parseUnits, type Address } from "viem";
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  KeyRound,
  PauseCircle,
  Radio,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sliders,
  Wallet,
} from "lucide-react";
import { Header } from "./Header";
import { QuicknodeCredit } from "./QuicknodeCredit";
import { SplitReplayCard } from "./SplitReplayCard";
import {
  BLOCKSCOUT_URL,
  MORPHO_BLUE_ADDRESS,
  ROBINHOOD_CHAIN_HEX,
  ROBINHOOD_CHAIN_ID,
  USDG_ADDRESS,
  buildRepayCalldata,
  buildSetAuthorizationCalldata,
  buildSupplyCollateralCalldata,
} from "@/lib/chain";
import {
  formatFeedPrice,
  type AssetTransferItem,
  type CorporateActionItem,
  type MorphoLoanPosition,
  type OracleHealthResult,
  type StockTokenItem,
} from "@/lib/quicknode";

interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

interface StockTokensApiResponse {
  mode: "live" | "example";
  reason?: string;
  blockNumber?: string;
  tokens: StockTokenItem[];
  actions: CorporateActionItem[];
  oracleHealth: OracleHealthResult;
}

interface LoansApiResponse {
  mode: "live" | "example";
  address: string | null;
  morphoAddress: string;
  loans: MorphoLoanPosition[];
  note?: string;
}

interface TransfersApiResponse {
  mode: "live" | "example";
  address: string | null;
  transfers: AssetTransferItem[];
  note?: string;
}

function shortenAddress(addr: string): string {
  if (!addr || addr.length < 12) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function ProtectionDesk() {
  const searchParams = useSearchParams();
  const initialReplay = searchParams.get("mode") === "replay";

  const [replayMode, setReplayMode] = useState(initialReplay);
  const [walletInput, setWalletInput] = useState("");
  const [activeAddress, setActiveAddress] = useState<string>("");
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  const [walletStatus, setWalletStatus] = useState<string | null>(null);

  const [stockData, setStockData] = useState<StockTokensApiResponse | null>(null);
  const [loansData, setLoansData] = useState<LoansApiResponse | null>(null);
  const [transfersData, setTransfersData] = useState<TransfersApiResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Auto-protect rule controls
  const [triggerOnSplit, setTriggerOnSplit] = useState(true);
  const [triggerOnPausedOracle, setTriggerOnPausedOracle] = useState(true);
  const [triggerBufferPct, setTriggerBufferPct] = useState(12);
  const [targetBufferPct, setTargetBufferPct] = useState(28);
  const [protectAction, setProtectAction] = useState<"repay" | "collateral">("repay");
  const [guardAddress, setGuardAddress] = useState<string>(MORPHO_BLUE_ADDRESS);
  const [txMessage, setTxMessage] = useState<string | null>(null);

  const fetchAll = useCallback(
    async (addr: string, isReplay: boolean) => {
      setLoading(true);
      const modeQuery = isReplay ? "mode=example" : "";
      const addrQuery = addr && isAddress(addr) ? `address=${encodeURIComponent(addr)}` : "";

      const stockUrl = modeQuery ? `/api/stock-tokens?${modeQuery}` : "/api/stock-tokens";
      const loansQs = [addrQuery, modeQuery].filter(Boolean).join("&");
      const loansUrl = loansQs ? `/api/loans?${loansQs}` : "/api/loans";
      const transfersUrl = loansQs ? `/api/transfers?${loansQs}` : "/api/transfers";

      try {
        const [stRes, lnRes, trRes] = await Promise.all([
          fetch(stockUrl).then((r) => r.json() as Promise<StockTokensApiResponse>),
          fetch(loansUrl).then((r) => r.json() as Promise<LoansApiResponse>),
          fetch(transfersUrl).then((r) => r.json() as Promise<TransfersApiResponse>),
        ]);
        setStockData(stRes);
        setLoansData(lnRes);
        setTransfersData(trRes);
      } catch {
        // Keep last loaded state if a transient network error occurs
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchAll(activeAddress, replayMode);
  }, [activeAddress, replayMode, fetchAll]);

  const handleConnectWallet = async () => {
    setWalletStatus(null);
    if (typeof window === "undefined" || !window.ethereum) {
      setWalletStatus("No browser wallet detected. Paste any Robinhood Chain address above to inspect.");
      return;
    }

    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];

      if (!accounts || accounts.length === 0) {
        setWalletStatus("Wallet connection returned no account.");
        return;
      }

      const account = accounts[0];
      setConnectedWallet(account);
      setWalletInput(account);
      setActiveAddress(account);

      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: ROBINHOOD_CHAIN_HEX }],
        });
        setWalletStatus(`Connected on Robinhood Chain (${ROBINHOOD_CHAIN_ID})`);
      } catch {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: ROBINHOOD_CHAIN_HEX,
                chainName: "Robinhood Chain",
                nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
                rpcUrls: ["https://rpc.mainnet.chain.robinhood.com"],
                blockExplorerUrls: [BLOCKSCOUT_URL],
              },
            ],
          });
          setWalletStatus(`Added and connected on Robinhood Chain (${ROBINHOOD_CHAIN_ID})`);
        } catch {
          setWalletStatus("Connected wallet. Switch network to Robinhood Chain (4663) to sign transactions.");
        }
      }
    } catch (err) {
      setWalletStatus(err instanceof Error ? err.message : "Wallet connection cancelled.");
    }
  };

  const handleInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = walletInput.trim();
    if (!trimmed) {
      setActiveAddress("");
      return;
    }
    if (!isAddress(trimmed)) {
      setWalletStatus("Enter a valid 0x Ethereum / Robinhood Chain address.");
      return;
    }
    setWalletStatus(null);
    setReplayMode(false);
    setActiveAddress(trimmed);
  };

  const preparedAuthCalldata = useMemo(() => {
    const target: Address = isAddress(guardAddress)
      ? (guardAddress as Address)
      : MORPHO_BLUE_ADDRESS;
    return buildSetAuthorizationCalldata(target, true);
  }, [guardAddress]);

  const preparedActionCalldata = useMemo(() => {
    const sampleBorrower: Address =
      activeAddress && isAddress(activeAddress)
        ? (activeAddress as Address)
        : "0x000000000000000000000000000000000000dEaD";

    const sampleParams = {
      loanToken: USDG_ADDRESS,
      collateralToken: "0x0000000000000000000000000000000000000001" as Address,
      oracle: "0x0000000000000000000000000000000000000000" as Address,
      irm: "0x0000000000000000000000000000000000000000" as Address,
      lltv: parseUnits("0.86", 18),
    };

    if (protectAction === "repay") {
      return buildRepayCalldata(sampleParams, parseUnits("1000", 6), sampleBorrower);
    }
    return buildSupplyCollateralCalldata(sampleParams, parseUnits("10", 18), sampleBorrower);
  }, [protectAction, activeAddress]);

  const handleSignAuthorization = async () => {
    setTxMessage(null);
    if (!connectedWallet || !window.ethereum) {
      setTxMessage("Connect a browser wallet on Robinhood Chain (4663) to sign setAuthorization.");
      return;
    }
    if (!isAddress(guardAddress)) {
      setTxMessage("Enter a valid 0x operator address to authorize on Morpho Blue.");
      return;
    }
    try {
      const txHash = (await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: connectedWallet,
            to: MORPHO_BLUE_ADDRESS,
            data: preparedAuthCalldata,
          },
        ],
      })) as string;
      setTxMessage(`Morpho setAuthorization submitted: ${txHash}`);
    } catch (err) {
      setTxMessage(err instanceof Error ? err.message : "Transaction cancelled.");
    }
  };

  const anyExampleMode =
    replayMode ||
    stockData?.mode === "example" ||
    loansData?.mode === "example" ||
    transfersData?.mode === "example";

  return (
    <div className="min-h-screen flex flex-col bg-[#090C10]">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        {/* Top Controls Bar */}
        <section className="rounded-xl border border-slate-800 bg-[#11161D] p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form onSubmit={handleInspectSubmit} className="flex flex-1 flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={walletInput}
                  onChange={(e) => setWalletInput(e.target.value)}
                  placeholder="Paste Robinhood Chain wallet address (0x...)"
                  className="w-full rounded-lg border border-slate-700 bg-[#090C10] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 transition-colors"
              >
                Inspect Wallet
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleConnectWallet}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors"
              >
                <Wallet className="h-4 w-4" />
                {connectedWallet ? shortenAddress(connectedWallet) : "Connect Wallet"}
              </button>

              <button
                type="button"
                onClick={() => setReplayMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  replayMode
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                    : "border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Radio className="h-4 w-4" />
                {replayMode ? "Simulated Replay: ON" : "Simulated Split Replay"}
              </button>

              <button
                type="button"
                onClick={() => fetchAll(activeAddress, replayMode)}
                aria-label="Refresh data"
                className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 p-2.5 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {walletStatus && (
            <p className="mt-2.5 text-xs text-slate-300">{walletStatus}</p>
          )}
        </section>

        {/* Honest Disclosure Banner */}
        <div className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-[#0E1319] px-4 py-3 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <p className="leading-relaxed">
              <span className="font-semibold text-white">Disclosure:</span> Mainnet real-money auto-protection has not been executed yet.{" "}
              {anyExampleMode
                ? "Panels showing Example data or Simulated replay use clearly labeled sample positions until a Quicknode Robinhood Chain endpoint and active Morpho wallet are connected."
                : "Connected to live Quicknode Robinhood Chain Mainnet endpoints."}
            </p>
          </div>
          {anyExampleMode && (
            <span className="shrink-0 self-start sm:self-center rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              Example data / Simulated replay
            </span>
          )}
        </div>

        {/* Interactive Stock Split Replay (prominent when toggled or via ?mode=replay) */}
        <SplitReplayCard autoStart={initialReplay} />

        {/* Loan Safety Panel + Stock Event & Oracle Watch */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Loan Safety Panel */}
          <section className="rounded-xl border border-slate-800 bg-[#11161D] p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Morpho Stock-Token Loans
                </h2>
                <p className="text-xs text-slate-400">
                  Contract {shortenAddress(MORPHO_BLUE_ADDRESS)} on Robinhood Chain
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                  loansData?.mode === "live"
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                }`}
              >
                {loansData?.mode === "live" ? "Live RPC" : "Example data"}
              </span>
            </div>

            {loansData?.note && (
              <p className="mt-2.5 rounded-md border border-slate-800 bg-[#0B0F14] px-3 py-2 text-xs text-slate-400">
                {loansData.note}
              </p>
            )}

            <div className="mt-4 space-y-3.5">
              {loansData && loansData.loans.length === 0 ? (
                <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-6 text-center text-sm text-slate-400">
                  No active Morpho borrow positions found for this wallet.
                </div>
              ) : (
                (loansData?.loans ?? []).map((loan) => {
                  const barTone =
                    loan.safetyBufferPct < triggerBufferPct
                      ? "bg-red-500"
                      : loan.safetyBufferPct < triggerBufferPct + 12 || loan.oracleStatus === "PAUSED"
                        ? "bg-amber-400"
                        : "bg-emerald-500";

                  const barWidth = Math.max(6, Math.min(100, (loan.safetyBufferPct / 45) * 100));

                  return (
                    <div
                      key={loan.id}
                      className="rounded-lg border border-slate-800 bg-[#0B0F14] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-white">
                            {loan.collateralSymbol} / {loan.loanSymbol}
                          </span>
                          <span className="text-xs text-slate-400">
                            {loan.collateralName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {loan.isExample && (
                            <span className="rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                              Example data
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                              loan.oracleStatus === "PAUSED"
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-emerald-500/15 text-emerald-300"
                            }`}
                          >
                            {loan.oracleStatus === "PAUSED" ? (
                              <PauseCircle className="h-3 w-3" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            Feed {loan.oracleStatus}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-slate-400">Collateral</div>
                          <div className="mt-0.5 font-semibold tabular-nums text-white">
                            {loan.collateralShares} {loan.collateralSymbol}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Borrowed</div>
                          <div className="mt-0.5 font-semibold tabular-nums text-white">
                            ${loan.borrowedUsd.toLocaleString()} {loan.loanSymbol}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">LTV / LLTV</div>
                          <div className="mt-0.5 font-semibold tabular-nums text-white">
                            {loan.ltvPct.toFixed(1)}% / {loan.lltvPct.toFixed(1)}%
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Safety buffer before liquidation</span>
                          <span className="font-semibold tabular-nums text-white">
                            {loan.safetyBufferPct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${barTone} transition-all duration-500`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>

                      {loan.upcomingSplit && (
                        <div className="mt-3 flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-200">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                          <span>{loan.upcomingSplit}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Stock Event & Oracle Watch */}
          <section className="rounded-xl border border-slate-800 bg-[#11161D] p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Stock Event & Oracle Watch
                </h2>
                <p className="text-xs text-slate-400">
                  Quicknode Stock Token API
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                  stockData?.mode === "live"
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                    : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                }`}
              >
                {stockData?.mode === "live" ? "Live RPC" : "Example data"}
              </span>
            </div>

            {/* Market Session & Sequencer Strip */}
            {stockData?.oracleHealth && (
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    US Equity Session
                  </div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    {stockData.oracleHealth.session.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {stockData.oracleHealth.session.name === "CLOSED"
                      ? "Weekend / closed gap watch"
                      : stockData.oracleHealth.session.mintWindowOpen
                        ? "Mint/burn window open"
                        : "Mint/burn window closed"}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                    Sequencer Health
                  </div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    {stockData.oracleHealth.sequencer.status}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    Block age: {stockData.oracleHealth.sequencer.latestBlockAgeSeconds ?? 0}s
                  </div>
                </div>
              </div>
            )}

            {/* Corporate Actions */}
            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Corporate Actions (qn_getCorporateActions)
              </h3>
              <div className="mt-2 space-y-2">
                {(stockData?.actions ?? []).slice(0, 4).map((act, idx) => (
                  <div
                    key={`${act.symbol}-${act.effectiveAt}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B0F14] px-3 py-2.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-white">
                          {act.symbol}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                          {act.type}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Ratio {act.ratio}x | {act.status}
                      </div>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        act.status === "SCHEDULED"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {act.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Oracle Feeds */}
            <div className="mt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Chainlink Feeds (qn_getOracleHealth)
              </h3>
              <div className="mt-2 space-y-2">
                {(stockData?.oracleHealth?.feeds ?? []).slice(0, 5).map((feed, idx) => (
                  <div
                    key={`${feed.symbol}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B0F14] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-white">
                        {feed.symbol}
                      </span>
                      <span className="tabular-nums text-slate-300">
                        {formatFeedPrice(feed.answer, feed.decimals)}
                      </span>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        feed.status === "OK"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : feed.status === "PAUSED" || feed.status === "STALE"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {feed.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Auto-Protect Rules & Morpho Authorization */}
        <section className="rounded-xl border border-slate-800 bg-[#11161D] p-5 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-emerald-400">
                <Sliders className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-white">
                  Auto-Protect Rules & Morpho Authorization
                </h2>
                <p className="text-xs text-slate-400">
                  Non-custodial permission on Morpho Blue ({shortenAddress(MORPHO_BLUE_ADDRESS)}). Revoke anytime.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
              <Shield className="h-3.5 w-3.5" />
              Repay or Add Collateral Only
            </span>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Rule Controls */}
            <div className="space-y-4 lg:col-span-6">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-[#0B0F14] p-3">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Scheduled Stock Split
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Act ahead of multiplier change
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={triggerOnSplit}
                    onChange={(e) => setTriggerOnSplit(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-[#0B0F14] p-3">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      Paused Price Feed
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Warn & arm buffer on pause
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={triggerOnPausedOracle}
                    onChange={(e) => setTriggerOnPausedOracle(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-4 space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">
                      Trigger when safety buffer drops below
                    </span>
                    <span className="font-mono font-semibold text-amber-300 tabular-nums">
                      {triggerBufferPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={25}
                    value={triggerBufferPct}
                    onChange={(e) => setTriggerBufferPct(Number(e.target.value))}
                    className="mt-2 w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">
                      Restore safety buffer back to
                    </span>
                    <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                      {targetBufferPct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={Math.max(triggerBufferPct + 4, 15)}
                    max={40}
                    value={targetBufferPct}
                    onChange={(e) => setTargetBufferPct(Number(e.target.value))}
                    className="mt-2 w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-300 mb-2">
                    Protection action
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setProtectAction("repay")}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        protectAction === "repay"
                          ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                          : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                      }`}
                    >
                      Repay USDG Debt
                    </button>
                    <button
                      type="button"
                      onClick={() => setProtectAction("collateral")}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        protectAction === "collateral"
                          ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                          : "border-slate-700 bg-slate-900 text-slate-400 hover:text-white"
                      }`}
                    >
                      Add Backup Collateral
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Real Morpho Calldata Builder */}
            <div className="rounded-lg border border-slate-800 bg-[#0B0F14] p-4 lg:col-span-6 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                    <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
                    Morpho Blue Transaction Builder (viem)
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    Chain 4663
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Authorized guard / operator address
                  </label>
                  <input
                    type="text"
                    value={guardAddress}
                    onChange={(e) => setGuardAddress(e.target.value)}
                    className="w-full rounded-md border border-slate-700 bg-[#11161D] px-2.5 py-1.5 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="text-[11px] text-slate-400 mb-1">
                    Prepared setAuthorization(address, true) calldata
                  </div>
                  <div className="break-all rounded-md border border-slate-800 bg-[#090C10] p-2.5 font-mono text-[11px] text-emerald-300">
                    {preparedAuthCalldata}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-slate-400 mb-1">
                    Prepared {protectAction === "repay" ? "repay()" : "supplyCollateral()"} preview calldata
                  </div>
                  <div className="max-h-20 overflow-y-auto break-all rounded-md border border-slate-800 bg-[#090C10] p-2.5 font-mono text-[10px] text-slate-300">
                    {preparedActionCalldata}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleSignAuthorization}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Sign Morpho Authorization in Wallet
                </button>
                {txMessage && (
                  <p className="mt-2 break-all text-xs text-slate-300">{txMessage}</p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Wallet Transfer History (Quicknode Explorer API) */}
        <section className="rounded-xl border border-slate-800 bg-[#11161D] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">
                Wallet Transfer History
              </h2>
              <p className="text-xs text-slate-400">
                Quicknode Explorer API (qn_getAssetTransfers)
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                transfersData?.mode === "live"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-300"
              }`}
            >
              {transfersData?.mode === "live" ? "Live RPC" : "Example data"}
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="pb-2.5 font-medium">Direction</th>
                  <th className="pb-2.5 font-medium">Asset</th>
                  <th className="pb-2.5 font-medium">Amount</th>
                  <th className="pb-2.5 font-medium">Counterparty</th>
                  <th className="pb-2.5 font-medium">Block</th>
                  <th className="pb-2.5 font-medium text-right">Tx</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(transfersData?.transfers ?? []).map((tx) => {
                  const isIn = tx.direction === "in";
                  const counterparty = isIn ? tx.from : tx.to;
                  return (
                    <tr key={tx.transferId} className="hover:bg-slate-800/30">
                      <td className="py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                            isIn
                              ? "bg-emerald-500/10 text-emerald-300"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {isIn ? (
                            <ArrowDownLeft className="h-3 w-3" />
                          ) : (
                            <ArrowUpRight className="h-3 w-3" />
                          )}
                          {isIn ? "In" : "Out"}
                        </span>
                      </td>
                      <td className="py-2.5 font-mono font-semibold text-white">
                        {tx.asset.symbol || shortenAddress(tx.asset.address || "ETH")}
                      </td>
                      <td className="py-2.5 tabular-nums text-slate-200">
                        {tx.amount.value ?? tx.amount.raw}
                      </td>
                      <td className="py-2.5 font-mono text-slate-400">
                        {shortenAddress(counterparty)}
                      </td>
                      <td className="py-2.5 font-mono tabular-nums text-slate-400">
                        {tx.block.height}
                      </td>
                      <td className="py-2.5 text-right">
                        <a
                          href={`${BLOCKSCOUT_URL}/tx/${tx.tx.hash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-slate-300 hover:text-emerald-300"
                        >
                          {shortenAddress(tx.tx.hash)}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#090C10]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="text-xs text-slate-400">
            Cushion | Stock-token loan protection desk on Robinhood Chain (4663)
          </div>
          <QuicknodeCredit align="right" />
        </div>
      </footer>
    </div>
  );
}
