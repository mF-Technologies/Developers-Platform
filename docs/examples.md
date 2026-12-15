---
title: Examples
---

Use the [Python Starter Kit](https://github.com/mF-Technologies/trader-api-client-starter-kit#quick-start) to run examples with Python 3.12. Start with a demo account or try the offline RSI replay.

| Task | Access | Python |
| --- | --- | --- |
| [Read contract settings](./getting-started/first-request.md) | Read | [Source](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/api.py) |
| [Stream live prices](./getting-started/get-prices.md) | Read | [Source](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/price_client.py) |
| [Load historical bars](./realtime-chart-server/overview.md) | Read | [Source](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/commands.py) |
| [Submit a demo trade](./getting-started/first-trade.md) | Read + Trade | [Source](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/execution.py) |
| [Replay an RSI strategy](https://github.com/mF-Technologies/trader-api-client-starter-kit#verify-the-connection) | Offline | [Source](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/strategies/rsi.py) |

## Run an example

After installation, run the offline replay without connecting to your account.

```sh
trader-api-examples rsi-algo-demo --config config.local.yaml --mode replay
```

With your demo account configured, check the connection.

```sh
trader-api-examples account-inspector --config config.local.yaml
```

[See MCP prompt examples](./mcp/overview.mdx)
