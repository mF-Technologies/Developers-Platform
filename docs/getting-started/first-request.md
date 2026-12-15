---
title: Make your first API request
---

Read contract settings with a **Read** API key. This request does not place a trade.

## 1. Get your credentials

In Trading Terminal, open **API Key Management** on your demo account. Create a Read key and keep it somewhere secure. Copy the **WebProxy REST** URL, including its path.

## 2. Authenticate and read contracts

Run this block in PowerShell 7 on Windows or Linux. Enter the URL and key when prompted. The script exchanges the key for a short-lived access token and calls `GET /api/contractSetting`.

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

Look for the market name and contract size. A `401` means authentication failed. Check that the URL and key come from the same account.

[Examples](../examples.md) · [Get live prices](./get-prices.md)
