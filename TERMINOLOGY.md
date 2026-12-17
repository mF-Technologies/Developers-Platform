# Developer Platform terminology

Use these terms in guides, API descriptions and navigation. Keep the exact
spelling of product labels, API paths, field names, enum values and code.
Use Hong Kong terminology for Traditional Chinese.

## API and authentication

| English | 繁體中文 | 简体中文 |
| --- | --- | --- |
| API Key | API Key | API Key |
| Access Token | Access Token | Access Token |
| Token | Token | Token |
| Bearer Token | Bearer Token | Bearer Token |
| Authentication | 身份驗證 | 身份验证 |
| Authorization | 授權 | 授权 |
| Endpoint | API Endpoint | API 端点 |
| Server | 伺服器 | 服务器 |
| Client | 用戶端 | 客户端 |
| Request | 請求 | 请求 |
| Response | 回應 | 响应 |
| Header | Header | Header |
| Request Body | Request Body | 请求体 |
| Parameters | 參數 | 参数 |
| Schema | 資料結構 | 数据结构 |
| Status code | 狀態碼 | 状态码 |
| Example | 範例 | 示例 |
| Callback | Callback | 回调 |

Keep SDK, CLI, MCP, OAuth, SSE and WebSocket in English. Use the exact
credential name when describing authentication. The token exchange takes
an API Key and returns an Access Token in `access_token`. Both credentials
use the `Authorization` header. The endpoint determines which one to send.

- 繁中：使用 API Key 呼叫 `POST /api/tokens/auth` 取得 Access Token。
- 简中：使用 API Key 调用 `POST /api/tokens/auth` 获取 Access Token。

## Trading

| English | 繁體中文 | 简体中文 |
| --- | --- | --- |
| Place an order | 下單 | 下单 |
| Market order | 市價單 | 市价单 |
| Limit order | 限價單 | 限价单 |
| Stop order | 止損掛單 | 止损挂单 |
| Working order | 待執行掛單 | 待执行挂单 |
| Executed order | 已成交訂單 | 已成交订单 |
| Cancel an order | 取消掛單 | 取消挂单 |
| Open a position | 開倉 | 开仓 |
| Open positions | 未平倉持倉 | 未平仓持仓 |
| Close a position | 平倉 | 平仓 |
| Take profit | 止盈 | 止盈 |
| Stop loss | 止損 | 止损 |
| Margin | 保證金 | 保证金 |
| Equity | 淨值 | 净值 |

Use the label shown in Trading Terminal when directing readers to a specific
control. Distinguish a stop order from the stop loss attached to a position.
