---
title: 示例
---

按照 [Python Starter Kit](https://github.com/mF-Technologies/trader-api-client-starter-kit#quick-start) 的安装步骤准备 Python 3.12 环境。可使用模拟账户，或先离线回放 RSI 策略。

| 用途 | 权限 | Python |
| --- | --- | --- |
| [查询合约设置](./getting-started/first-request.md) | Read | [源代码](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/api.py) |
| [获取实时报价](./getting-started/get-prices.md) | Read | [源代码](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/price_client.py) |
| [查询历史 K 线](./realtime-chart-server/overview.md) | Read | [源代码](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/commands.py) |
| [提交模拟交易](./getting-started/first-trade.md) | Read + Trade | [源代码](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/execution.py) |
| [回放 RSI 策略](https://github.com/mF-Technologies/trader-api-client-starter-kit#verify-the-connection) | 离线 | [源代码](https://github.com/mF-Technologies/trader-api-client-starter-kit/blob/main/src/trader_api_examples/strategies/rsi.py) |

## 运行示例

安装完成后，运行离线回放，无需连接账户。

```sh
trader-api-examples rsi-algo-demo --config config.local.yaml --mode replay
```

设置模拟账户后，运行以下命令检查连接。

```sh
trader-api-examples account-inspector --config config.local.yaml
```

[查看 MCP 提问示例](./mcp/overview.mdx)
