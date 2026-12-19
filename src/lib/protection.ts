import {
  createPublicClient,
  encodeFunctionData,
  formatUnits,
  http,
  keccak256,
  encodeAbiParameters,
  parseAbi,
  toHex,
  hexToBigInt,
  type Address,
  type Hex,
} from "viem";
import { MORPHO_ABI, MORPHO_BLUE_ADDRESS, robinhoodChain } from "@/lib/chain";

export const ERC20_ABI = parseAbi([
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address) view returns (uint256)",
  "function allowance(address,address) view returns (uint256)",
  "function approve(address,uint256) returns (bool)",
]);

export type MarketParams = {
  loanToken: Address;
  collateralToken: Address;
  oracle: Address;
  irm: Address;
  lltv: bigint;
};

export type ActionKind = "repay" | "supplyCollateral";

const ORACLE_PRICE_SCALE = 10n ** 36n;

export function getClient() {
  const rpcUrl = process.env.QN_ROBINHOOD_RPC_URL;
  if (!rpcUrl) throw new Error("QN_ROBINHOOD_RPC_URL is not configured");
  return createPublicClient({ chain: robinhoodChain, transport: http(rpcUrl) });
}

export type Client = ReturnType<typeof getClient>;

export function cleanErr(err: unknown, fallback = "Execution reverted"): string {
  const e = err as { shortMessage?: string; message?: string };
  const raw = e?.shortMessage || e?.message || fallback;
  return raw.replace(/https?:\/\/\S+/g, "[rpc]").slice(0, 220);
}

/**
 * Amount of loan token to repay, or collateral token to add, so the position
 * reaches targetLtvPct = lltv - restoreBuffer. Uses the live Morpho oracle price.
 */
export function computeActionAmount(opts: {
  action: ActionKind;
  borrowedRaw: bigint;
  collateralRaw: bigint;
  oraclePriceRaw: bigint | null;
  lltvPct: number;
  restorePct: number;
}): { amountRaw: bigint; targetLtvPct: number } {
  const targetLtvPct = Math.max(1, opts.lltvPct - opts.restorePct);
  const targetLtvBps = BigInt(Math.round(targetLtvPct * 100));
  const { oraclePriceRaw, borrowedRaw, collateralRaw } = opts;
  let amountRaw = 0n;
  if (oraclePriceRaw && oraclePriceRaw > 0n && borrowedRaw > 0n) {
    const collValueRaw = (collateralRaw * oraclePriceRaw) / ORACLE_PRICE_SCALE;
    if (opts.action === "repay") {
      const targetDebtRaw = (collValueRaw * targetLtvBps) / 10000n;
      if (borrowedRaw > targetDebtRaw) amountRaw = borrowedRaw - targetDebtRaw;
    } else if (targetLtvBps > 0n) {
      const targetCollValueRaw = (borrowedRaw * 10000n) / targetLtvBps;
      if (targetCollValueRaw > collValueRaw) {
        const addValueRaw = targetCollValueRaw - collValueRaw;
        amountRaw = (addValueRaw * ORACLE_PRICE_SCALE + oraclePriceRaw - 1n) / oraclePriceRaw;
      }
    }
  }
  return { amountRaw, targetLtvPct };
}

export function buildActionCalldata(
  action: ActionKind,
  marketParams: MarketParams,
  amountRaw: bigint,
  onBehalf: Address
): Hex {
  return action === "repay"
    ? encodeFunctionData({
        abi: MORPHO_ABI,
        functionName: "repay",
        args: [marketParams, amountRaw, 0n, onBehalf, "0x"],
      })
    : encodeFunctionData({
        abi: MORPHO_ABI,
        functionName: "supplyCollateral",
        args: [marketParams, amountRaw, onBehalf, "0x"],
      });
}

export function buildApproveCalldata(amountRaw: bigint): Hex {
  return encodeFunctionData({ abi: ERC20_ABI, functionName: "approve", args: [MORPHO_BLUE_ADDRESS, amountRaw] });
}

function allowanceKey(owner: Address, spender: Address, slot: bigint): Hex {
  const inner = keccak256(encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [owner, slot]));
  return keccak256(encodeAbiParameters([{ type: "address" }, { type: "bytes32" }], [spender, inner]));
}

function erc7201(id: string): bigint {
  const inner = hexToBigInt(keccak256(toHex(id)));
  return hexToBigInt(keccak256(encodeAbiParameters([{ type: "uint256" }], [inner - 1n]))) & ~0xffn;
}

/**
 * Finds the storage slot of allowance[owner][Morpho] by overriding candidate
 * slots in a read-only eth_call. USDG uses plain slot 3; Robinhood stock tokens
 * use ERC-7201 namespaced storage (openzeppelin.storage.ERC20 + 1).
 */
export async function findAllowanceSlot(client: Client, token: Address, owner: Address): Promise<Hex | null> {
  const candidates: bigint[] = [3n, erc7201("openzeppelin.storage.ERC20") + 1n];
  for (let s = 0n; s < 12n; s++) if (!candidates.includes(s)) candidates.push(s);
  const marker = 0x5eed1234n;
  const data = encodeFunctionData({ abi: ERC20_ABI, functionName: "allowance", args: [owner, MORPHO_BLUE_ADDRESS] });
  for (const slot of candidates) {
    const key = allowanceKey(owner, MORPHO_BLUE_ADDRESS, slot);
    try {
      const res = await client.call({
        to: token,
        data,
        stateOverride: [
          { address: token, stateDiff: [{ slot: key, value: toHex(marker, { size: 32 }) }] },
        ],
      });
      if (res.data && hexToBigInt(res.data) === marker) return key;
    } catch {
      // try next candidate
    }
  }
  return null;
}

export type SimulationOutcome = {
  action: ActionKind;
  marketId: string;
  morphoAddress: Address;
  tokenAddress: Address;
  tokenSymbol: string;
  tokenDecimals: number;
  amountFormatted: string;
  callerBalanceFormatted: string;
  callerAllowanceFormatted: string;
  hasSufficientBalance: boolean;
  needsApproval: boolean;
  /** eth_call of the action as the chain is right now. */
  ethCallStatus: "would_succeed" | "reverted";
  ethCallReason: string | null;
  /** eth_call of the approve step. */
  approveCallStatus: "would_succeed" | "reverted" | "not_needed";
  /**
   * eth_call of the action with the Morpho allowance set to the amount through a
   * read-only state override, which is what the chain looks like right after the approve.
   */
  afterApprovalStatus: "would_succeed" | "reverted" | "unavailable";
  afterApprovalReason: string | null;
  /** Final verdict across both steps. */
  overall: "ready_to_sign" | "approve_first_then_sign" | "insufficient_balance" | "would_revert";
  approveCalldata: Hex;
  actionCalldata: Hex;
};

export async function simulateProtection(
  client: Client,
  opts: { marketId: string; borrower: Address; caller: Address; action: ActionKind; amountRaw: bigint }
): Promise<SimulationOutcome | { notFound: true }> {
  const { marketId, borrower, caller, action, amountRaw } = opts;
  const params = await client.readContract({
    address: MORPHO_BLUE_ADDRESS,
    abi: MORPHO_ABI,
    functionName: "idToMarketParams",
    args: [marketId as Hex],
  });
  const marketParams: MarketParams = {
    loanToken: params[0] as Address,
    collateralToken: params[1] as Address,
    oracle: params[2] as Address,
    irm: params[3] as Address,
    lltv: params[4] as bigint,
  };
  if (marketParams.loanToken === "0x0000000000000000000000000000000000000000") return { notFound: true };

  const tokenAddress = action === "repay" ? marketParams.loanToken : marketParams.collateralToken;
  const [symbol, decimals, balance, allowance] = await Promise.all([
    client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "symbol" }),
    client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "decimals" }),
    client.readContract({ address: tokenAddress, abi: ERC20_ABI, functionName: "balanceOf", args: [caller] }),
    client.readContract({
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: "allowance",
      args: [caller, MORPHO_BLUE_ADDRESS],
    }),
  ]);

  const approveCalldata = buildApproveCalldata(amountRaw);
  const actionCalldata = buildActionCalldata(action, marketParams, amountRaw, borrower);
  const needsApproval = allowance < amountRaw;

  let ethCallStatus: "would_succeed" | "reverted" = "would_succeed";
  let ethCallReason: string | null = null;
  try {
    await client.call({ account: caller, to: MORPHO_BLUE_ADDRESS, data: actionCalldata });
  } catch (e) {
    ethCallStatus = "reverted";
    ethCallReason = cleanErr(e);
  }

  let approveCallStatus: SimulationOutcome["approveCallStatus"] = "not_needed";
  if (needsApproval) {
    try {
      await client.call({ account: caller, to: tokenAddress, data: approveCalldata });
      approveCallStatus = "would_succeed";
    } catch {
      approveCallStatus = "reverted";
    }
  }

  let afterApprovalStatus: SimulationOutcome["afterApprovalStatus"] = ethCallStatus;
  let afterApprovalReason: string | null = ethCallReason;
  if (needsApproval) {
    afterApprovalStatus = "unavailable";
    afterApprovalReason = null;
    const key = await findAllowanceSlot(client, tokenAddress, caller);
    if (key) {
      try {
        await client.call({
          account: caller,
          to: MORPHO_BLUE_ADDRESS,
          data: actionCalldata,
          stateOverride: [
            { address: tokenAddress, stateDiff: [{ slot: key, value: toHex(amountRaw, { size: 32 }) }] },
          ],
        });
        afterApprovalStatus = "would_succeed";
      } catch (e) {
        afterApprovalStatus = "reverted";
        afterApprovalReason = cleanErr(e);
      }
    }
  }

  const hasSufficientBalance = balance >= amountRaw;
  let overall: SimulationOutcome["overall"];
  if (!hasSufficientBalance) overall = "insufficient_balance";
  else if (ethCallStatus === "would_succeed") overall = "ready_to_sign";
  else if (needsApproval && afterApprovalStatus === "would_succeed") overall = "approve_first_then_sign";
  else overall = "would_revert";

  return {
    action,
    marketId,
    morphoAddress: MORPHO_BLUE_ADDRESS,
    tokenAddress,
    tokenSymbol: symbol,
    tokenDecimals: Number(decimals),
    amountFormatted: formatUnits(amountRaw, Number(decimals)),
    callerBalanceFormatted: formatUnits(balance, Number(decimals)),
    callerAllowanceFormatted: formatUnits(allowance, Number(decimals)),
    hasSufficientBalance,
    needsApproval,
    ethCallStatus,
    ethCallReason,
    approveCallStatus,
    afterApprovalStatus,
    afterApprovalReason,
    overall,
    approveCalldata,
    actionCalldata,
  };
}
