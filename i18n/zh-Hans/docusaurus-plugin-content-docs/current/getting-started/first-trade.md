---
sidebar_position: 1
title: 完成第一笔交易
description: 使用 API Key Management 创建的 API key，读取合约设置并提交市价交易。
---

本指南由 API Key Management 页面开始：获取 API key 及连接设置，交换成 access token，再向 FxServer 提交市价交易。

:::warning
请使用模拟账户。提交市价交易可能在真实账户建立持仓。若只需测试连接，请先[执行只读请求](./first-request.md)。
:::

## 1. 创建并复制 API key

登录 Trading Terminal，打开 API Key Management 页面。创建同时具有 `read` 及 `trade` 权限的 API key，然后复制系统为这个账户提供的 API key、WebProxy 及 FxServer REST 端点。

API key 只会在创建时显示一次。请安全存储，不要放入客户端代码、日志或版本控制系统。

使用 Bash、cURL 和 `jq`。在终端 A 设置模拟账户的完整 REST 地址。以下示例使用 Prod Demo。

```bash
WEB_PROXY_URL="https://algomfv22.mfplatform.net/wp"
FXSERVER_URL="https://algomfv22.mfplatform.net/fapi"
```

## 2. 交换 API key

按提示输入密钥，输入内容会隐藏。看到 `Authenticated` 才继续。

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

`expires_in` 以分钟为单位。Access token 过期后，再次使用原有 API key 交换即可。

## 3. 读取合约设置

这个端点会返回所有可用合约的设置。找出 `market` 与你要交易的合约相符的记录：

```bash
printf 'Authorization: Bearer %s\n' "$token" |
  curl -fsS -H @- "$WEB_PROXY_URL/api/contractSetting"
```

`amount` 使用合约单位，计算方式如下：

```text
amount = lotQuantity × contractSize
minimumAmount = minTradeLot × contractSize
incrementAmount = minLotIncrementUnit × contractSize
```

`amount` 必须不少于 `minimumAmount`，并且是 `incrementAmount` 的倍数。例如 `contractSize` 为 `100,000` 时，`0.01` 手对应的 `amount` 为 `1,000`。

## 4. 提交市价交易

另开终端 B，使用同一模拟账户重复步骤 1 和 2，再启动账户事件流。

```bash
printf 'Authorization: Bearer %s\n' "$token" |
  curl -iN -H @- -H 'Accept: text/event-stream' "$FXSERVER_URL/updateEventStream"
```

等待 HTTP `200` 和 `text/event-stream`。保持 B 连接，回到终端 A 核对合约、数量和方向，再提交模拟交易。

市价模式会使用 FxServer 的最新报价。将 `priceMode` 设为 `1`，并省略 `price` 及 `priceTag`。请将 `123456` 替换为这个逻辑请求的唯一整数。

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

每个逻辑请求使用一个 `clientOrderId`。结果不明时，先核对原始请求。仅可在同一账户及同一交易日沿用原有 ID 重试同一请求。若交易日已切换或无法确认，请勿自动重试。

## 5. 处理交易结果

- `200 OK` 表示请求已成功完成。
- `202 Accepted` 表示请求仍在处理。请检查 `type`，例如 `HEDGE`、`DELAY` 或 `MANUAL`，不要将响应视为已完成交易。
- `400 Bad Request` 表示请求未通过验证或业务规则。请检查响应内容。
- `401 Unauthorized` 表示身份验证数据缺失、无效或已过期。
- `409 Conflict` 表示服务器已接受相同 `clientOrderId`。
- `429 Too Many Requests` 表示请求已超出速率限制。

收到 `200` 时，记录 `dealRef`，净额结算时则记录 `liquidateRef`。收到 `202` 时，留意终端 B。若有新持仓，核对 `PositionUpdate` 的 `data.added[]` 中的 `clientOrderId` 是否与请求相符。

净额结算可能只改变现有持仓。若事件流中断或找不到匹配事件，请在 Trading Terminal 核对持仓和交易记录。结果未明时切勿重新提交。完成后按 `Ctrl+C` 停止事件流，并在两个终端执行 `unset token`。

## 后续步骤

- 阅读 [获取实时价格](./get-prices)，安装 `fxserverclientpython` 并获取实时价格。
- 阅读 [REST API 基础](../fx-server/general-rest-api-information)，了解响应处理、重试及报价模式。
- 查看 [FxServer Trader API](../fx-server/openapi-trader) 的请求及事件 schema。
- 查看 [WebProxy API](../web-proxy/openapi) 的账户数据、合约设置及 token 交换流程。
- 打开 [Trader API Client Starter Kit](https://github.com/mF-Technologies/trader-api-client-starter-kit)，参考可运行的 REST、市场数据及 algo 流程。
