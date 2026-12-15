---
title: 首次 API 請求
---

使用具備 **Read** 權限的 API 金鑰查詢合約設定。此請求不會下單。

## 1. 取得連線資料

登入模擬帳戶，在交易終端的 **API Key Management** 建立唯讀金鑰並妥善保存。複製完整的 **WebProxy REST** 網址，包括路徑。

## 2. 驗證身份並查詢合約

在 Windows 或 Linux 的 PowerShell 7 執行以下指令，按提示輸入網址和金鑰。程式會換取短期存取權杖，再呼叫 `GET /api/contractSetting`。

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

成功後會顯示市場名稱及合約大小。如收到 `401`，請確認網址及金鑰來自同一帳戶。

[範例](../examples.md) · [取得即時報價](./get-prices.md)
