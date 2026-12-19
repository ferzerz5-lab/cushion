// Quicknode JSON-RPC types and server helper for Robinhood Chain Mainnet (4663)
// Uses Quicknode Stock Token API (qn_getStockTokens, qn_getCorporateActions, qn_getOracleHealth)
// and Quicknode Explorer API (qn_getAssetTransfers).

export interface StockTokenPending {
  uiMultiplier: string;
  uiMultiplierDecimal: string;
  effectiveAt: number;
  effectiveAtIso: string;
}

export interface StockTokenItem {
  address: string;
  symbol: string;
  name: string | null;
  decimals: number;
  status: string;
  uiMultiplier: string;
  uiMultiplierDecimal: string;
  pending: StockTokenPending | null;
  oraclePaused: boolean;
  priceFeed: string | null;
}

export interface CorporateActionItem {
  token: string;
  symbol: string;
  type: string;
  typeSource: string;
  status: string;
  oldMultiplier: string;
  newMultiplier: string;
  ratio: string;
  effectiveAt: number;
  effectiveAtIso: string;
}

export interface OracleFeedItem {
  feed: string | null;
  symbol: string;
  kind: string;
  token: string | null;
  answer: string | null;
  decimals: number | null;
  updatedAt: number | null;
  ageSeconds: number | null;
  heartbeatSeconds: number | null;
  deviationBps: number | null;
  thresholdSeconds: number | null;
  expectedUpdating: boolean;
  stale: boolean;
  oraclePaused: boolean | null;
  status: string;
  warnings: string[];
}

export interface OracleHealthResult {
  blockNumber: string;
  blockHash: string;
  sequencer: {
    status: string;
    latestBlockAgeSeconds: number | null;
    up?: boolean;
  };
  session: {
    name: string;
    nextChangeAt: number;
    mintWindowOpen: boolean;
    nextMintWindowChangeAt: number;
    calendarCovered: boolean;
  };
  feeds: OracleFeedItem[];
}

export interface AssetTransferItem {
  transferId: string;
  type: string;
  direction: "in" | "out" | string;
  from: string;
  to: string;
  asset: {
    address?: string;
    standard: string;
    symbol?: string;
    decimals: number | null;
  };
  amount: {
    raw: string;
    value: string | null;
    decimals: number | null;
  };
  tx: {
    hash: string;
  };
  block: {
    height: number;
    timestamp: string;
  };
}

export interface MorphoLoanPosition {
  id: string;
  marketId: string;
  collateralSymbol: string;
  collateralName: string;
  collateralShares: string;
  /** USD value of the collateral at the Morpho market oracle price. Null when it cannot be computed. */
  collateralUsd: number | null;
  loanSymbol: string;
  /** Borrowed amount in loan-token units (for example USDG or WETH). */
  borrowedAmount?: number;
  /** USD value of the debt. Only set when the loan token is USDG. Null when it cannot be computed. */
  borrowedUsd: number | null;
  /** Current loan-to-value from on-chain debt and the Morpho market oracle. Null when unavailable. */
  ltvPct: number | null;
  lltvPct: number;
  /** Liquidation LTV minus current LTV, floored at 0. Null when LTV is unavailable. */
  safetyBufferPct: number | null;
  riskLevel: "safe" | "watch" | "danger" | "unknown";
  collateralToken?: string;
  loanToken?: string;
  oracleStatus: string;
  upcomingSplit: string | null;
  isExample: boolean;
  marketParams?: {
    loanToken: string;
    collateralToken: string;
    oracle: string;
    irm: string;
    lltv: string;
  };
  loanDecimals?: number;
  collateralDecimals?: number;
  borrowedRaw?: string;
  collateralRaw?: string;
  oraclePriceRaw?: string | null;
}

export async function quicknodeRpc<T>(
  method: string,
  params: unknown
): Promise<T> {
  const rpcUrl = process.env.QN_ROBINHOOD_RPC_URL;
  if (!rpcUrl) {
    throw new Error("QN_ROBINHOOD_RPC_URL is not configured");
  }

  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Quicknode RPC HTTP ${res.status}`);
  }

  const json = (await res.json()) as {
    result?: T;
    error?: { code: number; message: string };
  };

  if (json.error) {
    throw new Error(`Quicknode RPC error ${json.error.code}: ${json.error.message}`);
  }

  if (json.result === undefined) {
    throw new Error("Quicknode RPC returned empty result");
  }

  return json.result;
}

export function formatFeedPrice(answer: string | null, decimals: number | null): string {
  if (!answer || decimals === null) return "N/A";
  const num = Number(answer) / Math.pow(10, decimals);
  if (!Number.isFinite(num)) return "N/A";
  return `$${num.toFixed(2)}`;
}

// Clearly labeled example data used when QN_ROBINHOOD_RPC_URL is unset or when Simulated Replay is active.
export const EXAMPLE_STOCK_TOKENS: StockTokenItem[] = [
  {
    address: "0x0000000000000000000000000000000000000001",
    symbol: "NVDA",
    name: "NVIDIA Corporation (Example)",
    decimals: 18,
    status: "ACTIVE",
    uiMultiplier: "1000000000000000000",
    uiMultiplierDecimal: "1.0",
    pending: {
      uiMultiplier: "4000000000000000000",
      uiMultiplierDecimal: "4.0",
      effectiveAt: Math.floor(Date.now() / 1000) + 14400,
      effectiveAtIso: new Date(Date.now() + 14400 * 1000).toISOString(),
    },
    oraclePaused: true,
    priceFeed: null,
  },
  {
    address: "0x0000000000000000000000000000000000000002",
    symbol: "AAPL",
    name: "Apple Inc. (Example)",
    decimals: 18,
    status: "ACTIVE",
    uiMultiplier: "1000000000000000000",
    uiMultiplierDecimal: "1.0",
    pending: null,
    oraclePaused: false,
    priceFeed: null,
  },
  {
    address: "0x0000000000000000000000000000000000000003",
    symbol: "TSLA",
    name: "Tesla, Inc. (Example)",
    decimals: 18,
    status: "ACTIVE",
    uiMultiplier: "1000000000000000000",
    uiMultiplierDecimal: "1.0",
    pending: null,
    oraclePaused: false,
    priceFeed: null,
  },
  {
    address: "0x0000000000000000000000000000000000000004",
    symbol: "SPY",
    name: "SPDR S&P 500 ETF Trust (Example)",
    decimals: 18,
    status: "ACTIVE",
    uiMultiplier: "1000000000000000000",
    uiMultiplierDecimal: "1.0",
    pending: null,
    oraclePaused: false,
    priceFeed: null,
  },
];

export const EXAMPLE_CORPORATE_ACTIONS: CorporateActionItem[] = [
  {
    token: "0x0000000000000000000000000000000000000001",
    symbol: "NVDA",
    type: "FORWARD_SPLIT",
    typeSource: "ROBINHOOD",
    status: "SCHEDULED",
    oldMultiplier: "1000000000000000000",
    newMultiplier: "4000000000000000000",
    ratio: "4.0",
    effectiveAt: Math.floor(Date.now() / 1000) + 14400,
    effectiveAtIso: new Date(Date.now() + 14400 * 1000).toISOString(),
  },
  {
    token: "0x0000000000000000000000000000000000000002",
    symbol: "AAPL",
    type: "CASH_DIVIDEND",
    typeSource: "ROBINHOOD",
    status: "EFFECTIVE",
    oldMultiplier: "1000000000000000000",
    newMultiplier: "1001120000000000000",
    ratio: "1.00112",
    effectiveAt: Math.floor(Date.now() / 1000) - 86400 * 6,
    effectiveAtIso: new Date(Date.now() - 86400 * 6 * 1000).toISOString(),
  },
];

export const EXAMPLE_ORACLE_HEALTH: OracleHealthResult = {
  blockNumber: "0x0",
  blockHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
  sequencer: {
    status: "UP",
    latestBlockAgeSeconds: 1,
    up: true,
  },
  session: {
    name: "CLOSED",
    nextChangeAt: Math.floor(Date.now() / 1000) + 28800,
    mintWindowOpen: false,
    nextMintWindowChangeAt: Math.floor(Date.now() / 1000) + 43200,
    calendarCovered: true,
  },
  feeds: [
    {
      feed: null,
      symbol: "NVDA",
      kind: "EQUITY",
      token: "0x0000000000000000000000000000000000000001",
      answer: "13840000000",
      decimals: 8,
      updatedAt: Math.floor(Date.now() / 1000) - 310,
      ageSeconds: 310,
      heartbeatSeconds: 86400,
      deviationBps: 50,
      thresholdSeconds: 129600,
      expectedUpdating: false,
      stale: false,
      oraclePaused: true,
      status: "PAUSED",
      warnings: ["ORACLE_PAUSED_FOR_CORPORATE_ACTION"],
    },
    {
      feed: null,
      symbol: "AAPL",
      kind: "EQUITY",
      token: "0x0000000000000000000000000000000000000002",
      answer: "22815000000",
      decimals: 8,
      updatedAt: Math.floor(Date.now() / 1000) - 42,
      ageSeconds: 42,
      heartbeatSeconds: 86400,
      deviationBps: 50,
      thresholdSeconds: 129600,
      expectedUpdating: true,
      stale: false,
      oraclePaused: false,
      status: "OK",
      warnings: [],
    },
    {
      feed: null,
      symbol: "TSLA",
      kind: "EQUITY",
      token: "0x0000000000000000000000000000000000000003",
      answer: "31260000000",
      decimals: 8,
      updatedAt: Math.floor(Date.now() / 1000) - 58,
      ageSeconds: 58,
      heartbeatSeconds: 86400,
      deviationBps: 50,
      thresholdSeconds: 129600,
      expectedUpdating: false,
      stale: false,
      oraclePaused: false,
      status: "MARKET_CLOSED",
      warnings: ["WEEKEND_GAP_RISK"],
    },
  ],
};

export const EXAMPLE_LOANS: MorphoLoanPosition[] = [
  {
    id: "example-nvda-usdg",
    marketId: "0x0000000000000000000000000000000000000000000000000000000000000001",
    collateralSymbol: "NVDA",
    collateralName: "NVIDIA Stock Token (Example)",
    collateralShares: "120.00",
    collateralUsd: 16608,
    loanSymbol: "USDG",
    borrowedUsd: 8968,
    ltvPct: 54.0,
    lltvPct: 86.0,
    safetyBufferPct: 32.0,
    riskLevel: "watch",
    oracleStatus: "PAUSED",
    upcomingSplit: "4-for-1 FORWARD_SPLIT scheduled",
    isExample: true,
  },
  {
    id: "example-aapl-usdg",
    marketId: "0x0000000000000000000000000000000000000000000000000000000000000002",
    collateralSymbol: "AAPL",
    collateralName: "Apple Stock Token (Example)",
    collateralShares: "45.00",
    collateralUsd: 10267,
    loanSymbol: "USDG",
    borrowedUsd: 4620,
    ltvPct: 45.0,
    lltvPct: 86.0,
    safetyBufferPct: 41.0,
    riskLevel: "safe",
    oracleStatus: "OK",
    upcomingSplit: null,
    isExample: true,
  },
];

export const EXAMPLE_TRANSFERS: AssetTransferItem[] = [
  {
    transferId: "example-tx-1",
    type: "fungible",
    direction: "out",
    from: "0x000000000000000000000000000000000000dEaD",
    to: "0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010",
    asset: {
      address: "0x0000000000000000000000000000000000000001",
      standard: "erc20",
      symbol: "NVDA",
      decimals: 18,
    },
    amount: {
      raw: "120000000000000000000",
      value: "120.0",
      decimals: 18,
    },
    tx: {
      hash: "0x0000000000000000000000000000000000000000000000000000000000000101",
    },
    block: {
      height: 105751204,
      timestamp: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    },
  },
  {
    transferId: "example-tx-2",
    type: "fungible",
    direction: "in",
    from: "0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010",
    to: "0x000000000000000000000000000000000000dEaD",
    asset: {
      address: "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
      standard: "erc20",
      symbol: "USDG",
      decimals: 6,
    },
    amount: {
      raw: "8968000000",
      value: "8968.00",
      decimals: 6,
    },
    tx: {
      hash: "0x0000000000000000000000000000000000000000000000000000000000000102",
    },
    block: {
      height: 105751249,
      timestamp: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    },
  },
  {
    transferId: "example-tx-3",
    type: "fungible",
    direction: "out",
    from: "0x000000000000000000000000000000000000dEaD",
    to: "0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010",
    asset: {
      address: "0x0000000000000000000000000000000000000002",
      standard: "erc20",
      symbol: "AAPL",
      decimals: 18,
    },
    amount: {
      raw: "45000000000000000000",
      value: "45.0",
      decimals: 18,
    },
    tx: {
      hash: "0x0000000000000000000000000000000000000000000000000000000000000103",
    },
    block: {
      height: 105749810,
      timestamp: new Date(Date.now() - 3600 * 1000 * 18).toISOString(),
    },
  },
];
