---
title: REST API 基礎
description: 驗證請求、理解常見回應、計算有效 amount 並選擇價格模式。
---

本指南介紹 Trader API 流程共用的行為。API 參數、Request Body 及回應結構請參閱 [FxServer Trader API](./openapi-trader) 及 [WebProxy API](../web-proxy/openapi)。

## HTTP 回應

各 API 支援的回應可能不同，請參閱相應的 API 參考文件。

| 狀態碼 | 意義 | 處理方式 |
| --- | --- | --- |
| `200 OK` | 請求已成功完成。 | 處理回應內容。 |
| `201 Created` | API Key 等資源已建立。 | 安全儲存回傳的資源。 |
| `202 Accepted` | 交易請求已接受並進入非同步處理。 | 不要視為已完成；對帳最終狀態。 |
| `400 Bad Request` | 請求未通過驗證或業務規則。 | 檢查回應內容，包括可能出現的 `msg`。 |
| `401 Unauthorized` | 身份驗證資料缺失、無效或已過期。 | 更換或更新 API Endpoint 需要的憑證。 |
| `404 Not Found` | 找不到所請求的資源。 | 核對帳戶、合約、掛單、持倉或參考編號。 |
| `409 Conflict` | FxServer 已接受這個帳戶及交易日期下的相同 `clientOrderId`。 | 對帳原始請求，不要建立新請求。 |
| `429 Too Many Requests` | 請求超出速率限制。 | 按目標環境的速率限制政策處理。 |
| `500 Internal Server Error` | 伺服器無法完成請求。 | 記錄回應，並按重試政策處理。 |
| `503 Service Unavailable` | 服務或交易商無法使用。 | 只按復原政策重試。 |
| `504 Gateway Timeout` | 等待交易商回應逾時。 | 重試前先對帳原始請求。 |

## 身份驗證

建議由 Trading Terminal 的 **API Key Management** 開始：建立 API Key，再[換取 Access Token](#交換-api-key)。

請按各 API 的要求提供 Bearer 憑證。FxServer 的 `GET /chartCode` 等公開 API 無須 Access Token。

### 交換 API Key

呼叫 `POST /api/tokens/auth`，提供 `Authorization: Bearer <apiKey>`，不要傳送 Request Body。回應包含 Access Token 及以分鐘為單位的有效期：

```json
{
  "access_token": "access-token",
  "expires_in": 60
}
```

呼叫需要 Access Token 的 API 時，請使用 `Authorization: Bearer <accessToken>`。Access Token 過期後，用原有的 API Key 重新取得。

## 計算有效 amount

`amount` 欄位使用合約單位，不是手數。由 `GET /api/contractSetting` 讀取 `market` 與所需合約相符的記錄，然後計算：

```text
amount = lotQuantity × contractSize
minimumAmount = minTradeLot × contractSize
incrementAmount = minLotIncrementUnit × contractSize
```

`amount` 必須不少於 `minimumAmount`，並且是 `incrementAmount` 的倍數。無效數量可能令 FxServer 回傳以下 `msg`：

| `msg` | 意義 |
| --- | --- |
| `620` | `amount` 少於最小交易手數。 |
| `621` | `amount` 不符合已設定的手數增量。 |
| `622` | `amount` 因其他原因無效。 |

## 安全使用 clientOrderId

`clientOrderId` 是由用戶端產生的選填整數，用於偵測重複請求。每個邏輯交易請求產生一個值。結果未明時，先核對原始請求。只可在同一帳戶及同一交易日沿用原有 ID 重試同一請求。若交易日已轉換或無法確認，請勿自動重試。

FxServer 接受一個 ID 後，同一帳戶及交易日期下再次使用該 ID 會回傳 `409 Conflict`。此機制可防止重複請求，但不能證明原請求已完成。進一步操作前，先對帳帳戶、持倉、掛單及事件狀態。

## 選擇價格模式

`addDeal` 及 `liquidate` 支援兩種價格模式：

- **市價模式（`priceMode: 1`）**：FxServer 使用最新的合資格報價。省略 `price` 及 `priceTag`。
- **報價模式（`priceMode: 2`）**：傳送報價中的 `price`。當伺服器端價格驗證已啟用時，一併傳送 `priceTag`。

由目標環境設定的價格串流取得報價模式所需數值。將報價的價格及 tag 一併傳送，不要修改任何一個值。`priceTag` 格式為 `${tag};${price}`，例如 `LLG1775716357987;4762.9`。

報價模式請求可能回傳 `400 Bad Request` 及以下 `msg`：

| `msg` | 意義 |
| --- | --- |
| `710` | `priceTag` 已過期或無效。 |
| `2001` | 伺服器端價格驗證已啟用，因此必須提供 `priceTag`。 |
