---
title: 範例
---

依照 [Python Starter Kit](https://github.com/mF-Technologies/trader-api-client-starter-kit#quick-start) 的安裝步驟準備 Python 3.12 環境。可使用模擬帳戶，或先離線回放 RSI 策略。

| 用途 | 權限 | Python |
| --- | --- | --- |
| [查詢合約設定](./getting-started/first-request.md) | Read | [原始碼](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/api.py) |
| [取得即時報價](./getting-started/get-prices.md) | Read | [原始碼](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/price_client.py) |
| [查詢歷史 K 線](./realtime-chart-server/overview.md) | Read | [原始碼](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/commands.py) |
| [提交模擬交易](./getting-started/first-trade.md) | Read + Trade | [原始碼](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/execution.py) |
| [回放 RSI 策略](https://github.com/mF-Technologies/trader-api-client-starter-kit#verify-the-connection) | 離線 | [原始碼](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/strategies/rsi.py) |

## 執行範例

安裝完成後，執行離線回放，無需連接帳戶。

```sh
trader-api-examples rsi-algo-demo --config config.local.yaml --mode replay
```

設定模擬帳戶後，執行以下指令檢查連線。

```sh
trader-api-examples account-inspector --config config.local.yaml
```

[查看 MCP 提問範例](./mcp/overview.mdx)
