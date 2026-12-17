---
sidebar_position: 1
title: Make your first trade
description: Use an API key from API Key Management to retrieve contract settings and submit a market deal.
---

This guide starts with an API key and connection settings from the API Key Management page, exchanges the key for an access token, and submits a market deal to FxServer.

:::warning
Use a demo account. The trade step submits a market deal. On a live account it can open a real position. To test access only, [make a read-only request](./first-request.md).
:::

## 1. Create and copy an API key

Log in to the Trading Terminal and open the API Key Management page. Create an API key with `read` and `trade` permissions, then copy the generated key and the WebProxy and FxServer REST endpoints supplied for the account.

The API key is shown only when it is generated. Store it securely and do not expose it in client-side code, logs, or version control.

Use Bash with cURL and `jq`. In terminal A, set the full REST URLs from your demo account. These examples use Prod Demo.

```bash
WEB_PROXY_URL="https://algomfv22.mfplatform.net/wp"
FXSERVER_URL="https://algomfv22.mfplatform.net/fapi"
```

## 2. Exchange the API key

Enter the key at the hidden prompt. Continue only after you see `Authenticated`.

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

The `expires_in` value is measured in minutes. Repeat step 2 when the access token expires.

## 3. Retrieve the contract settings

This endpoint returns settings for all available contracts. Find the record whose `market` matches the contract you plan to trade:

```bash
printf 'Authorization: Bearer %s\n' "$token" |
  curl -fsS -H @- "$WEB_PROXY_URL/api/contractSetting"
```

Calculate `amount` in contract units:

```text
amount = lotQuantity × contractSize
minimumAmount = minTradeLot × contractSize
incrementAmount = minLotIncrementUnit × contractSize
```

Send an amount that is at least `minimumAmount` and is a multiple of `incrementAmount`. For example, when `contractSize` is `100,000`, `0.01` lot is an `amount` of `1,000`.

## 4. Submit a market deal

In terminal B, repeat steps 1 and 2 with the same demo account. Start the account event stream.

```bash
printf 'Authorization: Bearer %s\n' "$token" |
  curl -iN -H @- -H 'Accept: text/event-stream' "$FXSERVER_URL/updateEventStream"
```

Wait for HTTP `200` and `text/event-stream`. Leave B running. In terminal A, check the contract, amount and direction before sending the demo trade.

Market mode uses FxServer's latest quote. Set `priceMode` to `1`, and omit `price` and `priceTag`. Replace `123456` with an integer that is unique for this logical request.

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

Use one `clientOrderId` per logical request. If the outcome is unclear, check the original request before retrying. Reuse the same ID only for the same request, account and trade date. Do not retry automatically if the trade date has changed or is unknown.

## 5. Handle the outcome

- `200 OK` means the request completed successfully.
- `202 Accepted` means the request is still being processed. Inspect `type`, such as `HEDGE`, `DELAY`, or `MANUAL`, and do not treat the response as a completed deal.
- `400 Bad Request` means the request failed validation or a business rule. Inspect the response body.
- `401 Unauthorized` means authentication is missing, invalid, or expired.
- `409 Conflict` means the server already accepted the `clientOrderId` for the account and trade date.
- `429 Too Many Requests` means the request was rate limited.

For `200`, save `dealRef` or, for netting, `liquidateRef`. For `202`, watch terminal B. When a new position opens, match `clientOrderId` in `PositionUpdate` → `data.added[]` with your request.

Netting can change an existing position without opening a new one. If the stream disconnects or no event matches, check positions and trade history in Trading Terminal. Do not resubmit while the outcome is unclear. Stop the stream with `Ctrl+C` and run `unset token` in both terminals.

## Next steps

- See [Get live prices](./get-prices.md) to install `fxserverclientpython` and fetch live prices for a contract.
- See [REST API essentials](../fx-server/general-rest-api-information.md) for response handling, retries, and quoted pricing.
- See the [FxServer Trader API](../fx-server/openapi-trader.mdx) for request and event schemas.
- See the [WebProxy API](../web-proxy/openapi.mdx) for account data, contract settings, and token exchange.
- Open [Trader API Client Starter Kit](https://github.com/mF-Technologies/trader-api-client-starter-kit) for runnable REST, market-data, and algo workflows.
