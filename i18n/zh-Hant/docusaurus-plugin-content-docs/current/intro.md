---
sidebar_position: 1
slug: /intro
title: 平台概覽
description: 了解 Trader APIs，並按建議流程完成整合。
---

Trader OpenAPI 讓應用程式及 AI 助手存取交易帳戶與市場數據。

## 選擇接入方式

- [**連接 AI 工具**](./getting-started/connect-your-ai)，透過 MCP 查詢帳戶及市場數據。設定完成後以唯讀模式開始。
- [**首次 API 請求**](./getting-started/first-request.md)，以唯讀權限查詢合約設定。
- [**瀏覽 API 參考**](./api-reference)，查閱 API Endpoint、資料結構及請求範例。

## 整合流程

由 Trading Terminal 內的 API Key Management 頁面開始：

1. 建立 API Key：取得即時價格需要 `read` 權限；進行交易需要 `trade` 權限。
2. 複製 API Key 及系統為帳戶提供的連線設定。
3. 使用 WebProxy `POST /api/tokens/auth`，用 API Key 換取短期 Access Token。
4. 讀取所選合約的設定，並計算有效 `amount`。
5. 演算法策略使用 `fxserverclientpython` 取得即時價格，並由 Realtime Chart Server 讀取歷史 K 線。
6. 連接 `GET /updateEventStream`，等候事件串流建立。
7. 使用 FxServer REST API 提交市價交易或掛單，並核對事件與帳戶狀態。

參閱 [取得即時價格](./getting-started/get-prices) 了解 Python 價格用戶端，或透過 [Realtime Chart Server](./realtime-chart-server/overview) 取得歷史 K 線。[REST API 基礎](./fx-server/general-rest-api-information) 涵蓋請求處理及價格模式。可執行的 Python 程式碼見[範例](./examples.md)。

## 交易前檢查

> **警告：** 交易請求可能建立真實金融持倉。請先在測試環境操作。提交正式環境請求前，必須核對環境、帳戶、合約、方向及數量。

- 將 API Key 及 Access Token 儲存在伺服器端秘密管理工具，不要放入用戶端程式碼、日誌或版本控制系統。
- `amount` 使用合約單位，不是手數。請根據所選合約設定計算。
- `202 Accepted` 表示系統仍在非同步處理，不代表交易已完成。
- 如請求支援 `clientOrderId`，每個邏輯請求應使用唯一 ID。重複檢查只適用於同一帳戶及同一交易日。
- 必須明確處理身份驗證、驗證、重複請求、速率限制、服務及交易商故障。

## 選擇參考文件

- [FxServer Trader API](./fx-server/openapi-trader) 涵蓋成交、掛單、持倉、帳戶狀態及即時更新。
- [WebProxy API](./web-proxy/openapi) 涵蓋 Token 交換、帳戶資料及合約設定。
- [Realtime Chart Server API](./realtime-chart-server/openapi) 涵蓋 OHLC K 線、開市價及市場統計。使用 FxServer `/chartCode` 查詢圖表商品代碼。
