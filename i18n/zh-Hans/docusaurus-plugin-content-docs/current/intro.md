---
sidebar_position: 1
slug: /intro
title: 平台概览
description: 了解 Trader APIs，并按建议流程完成集成。
---

Trader OpenAPI 让应用程序及 AI 助手访问交易账户与市场数据。

## 选择接入方式

- [**连接 AI 工具**](./getting-started/connect-your-ai)，通过 MCP 查询账户及市场数据。设置完成后以只读模式开始。
- [**完成第一笔交易**](./getting-started/first-trade)，使用 REST 验证身份、提交测试交易并核对结果。
- [**浏览 API 参考**](./api-reference)，查阅端点、数据结构及请求示例。

## 集成流程

由 Trading Terminal 内的 API Key Management 页面开始：

1. 创建 API key：获取实时价格需要 `read` 权限；进行交易需要 `trade` 权限。
2. 复制 API key 及系统为账户提供的连接设置。
3. 使用 WebProxy `POST /api/tokens/auth` 将 API key 交换成短期 access token。
4. 读取选择的合约的设置，并计算有效 `amount`。
5. 算法策略使用 `fxserverclientpython` 获取实时价格，并由 Realtime Chart Server 读取历史 K 线。
6. 使用 FxServer REST API 提交市价交易或挂单。
7. 连接 `GET /updateEventStream`，将异步更新与交易状态对账。

参阅 [获取实时价格](./getting-started/get-prices) 了解 Python 价格客户端，或通过 [Realtime Chart Server](./realtime-chart-server/overview) 获取历史 K 线。[REST API 基础](./fx-server/general-rest-api-information) 涵盖请求处理及价格模式。[Trader API Client Starter Kit](https://github.com/mF-Technologies/trader-api-client-starter-kit) 提供可执行示例。

## 交易前检查

> **警告：** 交易请求可能创建真实金融持仓。请先在测试环境操作。提交正式环境请求前，必须核对环境、账户、合约、方向及数量。

- 将 API keys 及 access tokens 存储在服务器端秘密管理工具，不要放入客户端代码、日志或版本控制系统。
- `amount` 使用合约单位，不是手数。请根据选择的合约设置计算。
- `202 Accepted` 表示系统仍在异步处理，不代表交易已完成。
- 每个逻辑交易请求生成一个 `clientOrderId`。只有重试同一请求时才沿用该 ID。
- 必须明确处理身份验证、验证、重复请求、速率限制、服务及交易商故障。

## 选择参考文档

- [FxServer Trader API](./fx-server/openapi-trader) 涵盖成交、挂单、持仓、账户状态及实时更新。
- [WebProxy API](./web-proxy/openapi) 涵盖会话、API keys、access tokens、账户数据及合约设置。
- [Realtime Chart Server API](./realtime-chart-server/openapi) 涵盖 OHLC K 线、开盘价及市场统计。使用 FxServer `/chartCode` 查询图表品种代码。
