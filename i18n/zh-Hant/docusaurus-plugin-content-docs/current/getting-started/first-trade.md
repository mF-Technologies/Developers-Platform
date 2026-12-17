---
sidebar_position: 1
title: 完成第一筆交易
description: 使用 API Key Management 建立的 API Key，讀取合約設定並提交市價交易。
---

從 API Key Management 取得 API Key 及連線設定後，用 API Key 換取 Access Token，再向 FxServer 提交市價交易。

:::warning
請使用模擬帳戶。提交市價交易可能在真實帳戶建立持倉。若只需測試連線，請先[執行唯讀請求](./first-request.md)。
:::

## 1. 建立並複製 API Key

登入 Trading Terminal，開啟 API Key Management 頁面。建立同時具有 `read` 及 `trade` 權限的 API Key，然後複製系統為這個帳戶提供的 API Key、WebProxy 及 FxServer REST 網址。

API Key 只會在建立時顯示一次。請安全儲存，不要放入用戶端程式碼、日誌或版本控制系統。

使用 Bash、cURL 和 `jq`。在終端機 A 設定模擬帳戶的完整 REST 網址。以下範例使用 Prod Demo。

```bash
WEB_PROXY_URL="https://algomfv22.mfplatform.net/wp"
FXSERVER_URL="https://algomfv22.mfplatform.net/fapi"
```

## 2. 交換 API Key

按提示輸入 API Key，輸入內容會隱藏。看到 `Authenticated` 才繼續。

```bash
{
  set +x
  read -rsp "Demo API key: " key
  echo
  token=$(printf 'Authorization: Bearer %s\n' "$key" |
    curl -fsS -X POST -H @- "$WEB_PROXY_URL/api/tokens/auth" |
    jq -er '.access_token // empty')
  unset key
  [[ -n $token ]] && echo "Authenticated" || echo "Authentication failed. Stop here."
}
```

`expires_in` 以分鐘為單位。Access Token 過期後，重複第 2 步即可。

## 3. 讀取合約設定

這個 API Endpoint 會回傳所有可用合約的設定。找出 `market` 與你要交易的合約相符的記錄：

```bash
printf 'Authorization: Bearer %s\n' "$token" |
  curl -fsS -H @- "$WEB_PROXY_URL/api/contractSetting"
```

`amount` 使用合約單位，計算方式如下：

```text
amount = lotQuantity × contractSize
minimumAmount = minTradeLot × contractSize
incrementAmount = minLotIncrementUnit × contractSize
```

`amount` 必須不少於 `minimumAmount`，並且是 `incrementAmount` 的倍數。例如 `contractSize` 為 `100,000` 時，`0.01` 手對應的 `amount` 為 `1,000`。

## 4. 提交市價交易

另開終端機 B，使用同一模擬帳戶重做步驟 1 和 2，再啟動帳戶事件串流。

```bash
printf 'Authorization: Bearer %s\n' "$token" |
  curl -iN -H @- -H 'Accept: text/event-stream' "$FXSERVER_URL/updateEventStream"
```

等候 HTTP `200` 和 `text/event-stream`。保持 B 連線，回到終端機 A 核對合約、數量和方向，再提交模擬交易。

市價模式會使用 FxServer 的最新報價。將 `priceMode` 設為 `1`，並省略 `price` 及 `priceTag`。請將 `123456` 替換為這個邏輯請求的唯一整數。

```bash
printf 'Authorization: Bearer %s\n' "$token" |
  curl -sS -H @- -w '\nHTTP %{http_code}\n' "$FXSERVER_URL/addDeal" \
  --header 'Content-Type: application/json' \
  --data '{
    "clientOrderId": 123456,
    "priceMode": 1,
    "contractCode": "EURUSD",
    "amount": 1000,
    "buyOrSell": true
  }'
```

每個邏輯請求使用一個 `clientOrderId`。結果未明時，先核對原始請求。只可在同一帳戶及同一交易日沿用原有 ID 重試同一請求。若交易日已轉換或無法確認，請勿自動重試。

## 5. 處理交易結果

- `200 OK` 表示請求已成功完成。
- `202 Accepted` 表示請求仍在處理。請檢查 `type`，例如 `HEDGE`、`DELAY` 或 `MANUAL`，不要將回應視為已完成交易。
- `400 Bad Request` 表示請求未通過驗證或業務規則。請檢查回應內容。
- `401 Unauthorized` 表示身份驗證資料缺失、無效或已過期。
- `409 Conflict` 表示伺服器已接受相同 `clientOrderId`。
- `429 Too Many Requests` 表示請求已超出速率限制。

收到 `200` 時，記下 `dealRef`，淨額結算時則記下 `liquidateRef`。收到 `202` 時，留意終端機 B。若有新持倉，核對 `PositionUpdate` 的 `data.added[]` 中的 `clientOrderId` 是否與請求相符。

淨額結算可能只改變現有持倉。若串流中斷或找不到相符事件，請在 Trading Terminal 核對持倉和交易紀錄。結果未明時切勿重新提交。完成後按 `Ctrl+C` 停止串流，並在兩個終端機執行 `unset token`。

## 後續步驟

- 閱讀 [取得即時價格](./get-prices)，安裝 `fxserverclientpython` 並取得即時價格。
- 閱讀 [REST API 基礎](../fx-server/general-rest-api-information)，了解回應處理、重試及報價模式。
- 查看 [FxServer Trader API](../fx-server/openapi-trader) 的請求及事件資料結構。
- 查看 [WebProxy API](../web-proxy/openapi) 的帳戶資料、合約設定及 Token 交換流程。
- 開啟 [Trader API Client Starter Kit](https://github.com/mF-Technologies/trader-api-client-starter-kit)，參考可執行的 REST、市場數據及 algo 流程。
