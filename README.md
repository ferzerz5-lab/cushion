# Cushion

Stock-token loan protection desk for Morpho borrowers on Robinhood Chain (chain ID 4663), powered by Quicknode.

## What Cushion Does

Borrowers on Robinhood Chain lock tokenized stocks (such as NVDA or AAPL) on Morpho Blue to borrow USDG. Unlike regular crypto collateral, stock tokens face scheduled stock splits (ERC-8056 multiplier changes), Chainlink price feed pauses during corporate actions, and weekend market close gaps.

Cushion watches those signals in one place:
- **Loan Safety Panel:** Inspects Morpho Blue borrow positions on Robinhood Chain and displays live LTV, liquidation LTV, and safety buffer.
- **Stock Event & Oracle Watch:** Tracks upcoming corporate actions, scheduled splits, Chainlink feed freshness, pause status, and US equity market sessions.
- **Interactive Stock Split Replay:** Replays a simulated 4-for-1 stock split shock and paused-feed gap so anyone can see how Cushion flags a loan at risk and prepares the protection transaction for the borrower to sign. It is a simulation and does not send transactions.
- **Protection Rules & Morpho Authorization:** Configures split, paused-feed, and buffer-threshold triggers and builds real `viem` calldata for Morpho Blue `setAuthorization`, `repay`, and `supplyCollateral`.
- **Automatic Protection Monitor:** While the desk is open, re-reads the inspected wallet's live Morpho stock-token loans on a 15 to 60 second interval, checks the buffer, split, and paused-feed rules, and when a rule triggers calculates the repay or add-collateral amount from live market parameters, builds the approve and action calldata, and verifies it with read-only `eth_call`. The after-approval state is simulated with an `eth_call` state override of the Morpho allowance. Available as `GET` or `POST /api/protection/check?address=0x...` with optional `triggerPct`, `restorePct`, `watchSplit`, `watchPausedFeed`, `action` (`repay` or `collateral`). Nothing is broadcast; sending needs the borrower's wallet signature and funds.
- **Wallet Transfer History:** Lists stock-token and USDG transfers for any Robinhood Chain address.

## Quicknode Stack

- **Quicknode Stock Token API:** `qn_getStockTokens`, `qn_getCorporateActions`, and `qn_getOracleHealth` via `GET /api/stock-tokens`.
- **Quicknode Explorer API:** `qn_getAssetTransfers` via `GET /api/transfers?address=0x...`.
- **Quicknode Streams / Webhooks:** Live event receiver at `POST /api/webhooks/quicknode` with optional shared secret verification. For each borrower named in incoming Morpho events it runs the automatic protection check and returns the result.

## Verified On-Chain Contracts (Robinhood Chain Mainnet, Chain ID 4663)

- **Morpho Blue:** `0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010`
- **USDG (6 decimals):** `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`
- **Multicall3:** `0xcA11bde05977b3631167028862bE2a173976CA11`

## Environment Variables

Copy `.env.example` to `.env.local` (or configure in Vercel project settings):

- `QN_ROBINHOOD_RPC_URL`: Quicknode Robinhood Chain Mainnet JSON-RPC endpoint with Stock Token API and Explorer API add-ons enabled.
- `QN_WEBHOOK_SECRET`: Optional shared secret verified on `POST /api/webhooks/quicknode` (`x-qn-secret` or `x-webhook-secret` header).
- `NEXT_PUBLIC_CHAIN_ID`: `4663`
- `NEXT_PUBLIC_MORPHO_ADDRESS`: `0x9D53d5E3bd5E8d4Cbfa6DB1ca238AEA02E651010`
- `MORPHO_MARKET_IDS`: Optional comma-separated `bytes32` Morpho market IDs to query for live wallet positions.

When `QN_ROBINHOOD_RPC_URL` is not set, API routes fall back cleanly to clearly labeled `Example data`.

## Labels

All simulated split replay states and fallback positions are explicitly labeled `Simulated replay` or `Example data`.

## Local Development

```bash
npm install
npm run dev
```

Runs as a 100% serverless Next.js app on Vercel Hobby ($0) and Quicknode Build plan.
