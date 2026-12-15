---
sidebar_position: 1
slug: /intro
title: Platform overview
description: Understand the Trader APIs and follow the recommended integration workflow.
---

Trader OpenAPI gives applications and AI assistants access to trading accounts and market data.

## Choose how to connect

- [**Connect your AI tool**](./getting-started/connect-your-ai.mdx) to query your account and market data with MCP. Setup starts in read-only mode.
- [**Make your first API request**](./getting-started/first-request.md) to retrieve contract settings with Read permission.
- [**Browse the API reference**](./api-reference.md) for endpoints, schemas, and request examples.

## Integration workflow

Start from the API Key Management page in the Trading Terminal:

1. Create an API key with `read` permission for live prices and `trade` permission for trading operations.
2. Copy the API key and the connection settings supplied for the account.
3. Exchange the API key for a short-lived access token with WebProxy `POST /api/tokens/auth`.
4. Retrieve the selected contract settings and calculate a valid amount.
5. For an algorithmic strategy, use `fxserverclientpython` for live prices and Realtime Chart Server for historical bars.
6. Connect to `GET /updateEventStream` and wait for the stream to open.
7. Submit the deal or order through FxServer REST and reconcile updates with account state.

See [Get live prices](./getting-started/get-prices.md) for the Python price client and [Realtime Chart Server](./realtime-chart-server/overview.md) for historical bars. [REST API essentials](./fx-server/general-rest-api-information.md) covers request handling and price modes. See [Examples](./examples.md) for runnable Python code.

## Before you trade

> **Warning:** Trade requests can create real financial positions. Use a test
> environment first. Before sending a production request, verify the
> environment, account, contract, direction, and amount.

- Store API keys and access tokens in a server-side secret manager. Do not expose them in client-side code, logs, or version control.
- The `amount` field uses contract units, not lots. Calculate it from the selected contract settings.
- A `202 Accepted` response means processing continues asynchronously. It does not confirm a completed trade.
- For requests that support `clientOrderId`, use a unique ID per logical request. Duplicate detection is scoped to the account and trade date.
- Handle authentication, validation, duplicate-request, rate-limit, service, and dealer failures explicitly.

## Choose a reference

- [FxServer Trader API](./fx-server/openapi-trader.mdx) covers deals, orders, positions, account state, and live updates.
- [WebProxy API](./web-proxy/openapi.mdx) covers token exchange, account data, and contract settings.
- [Realtime Chart Server API](./realtime-chart-server/openapi.mdx) covers OHLC bars, open prices, and market statistics. Use FxServer `/chartCode` to look up the chart instrument.
