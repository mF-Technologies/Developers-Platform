---
title: 首次 API 请求
---

使用具有 **Read** 权限的 API 密钥查询合约设置。此请求不会下单。

## 1. 获取连接信息

登录模拟账户，在交易终端的 **API Key Management** 创建只读密钥并妥善保存。复制完整的 **WebProxy REST** 网址，包括路径。

## 2. 验证身份并查询合约

在 Windows 或 Linux 的 PowerShell 7 运行以下命令，按提示输入网址和密钥。程序会换取短期访问令牌，再调用 `GET /api/contractSetting`。

```powershell
& {
  $url = (Read-Host "WebProxy REST URL").TrimEnd('/')
  if ($url -notmatch '^https://') { throw "Use the HTTPS URL from API Key Management" }
  $key = Read-Host "Read API key" -AsSecureString
  $auth = Invoke-RestMethod "$url/api/tokens/auth" -Method Post -Authentication Bearer -Token $key
  $token = ConvertTo-SecureString $auth.access_token -AsPlainText -Force
  $contracts = Invoke-RestMethod "$url/api/contractSetting" -Authentication Bearer -Token $token
  $contracts | Select-Object -First 5 market, contractSize
}
```

成功后会显示市场名称及合约大小。如收到 `401`，请确认网址及密钥来自同一账户。

[示例](../examples.md) · [获取实时报价](./get-prices.md)
