---
title: Make your first API request
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Read contract settings with a **Read** API key. This request does not place a trade.

## 1. Get your credentials

In Trading Terminal, open **API Key Management** on your demo account. Create a Read key and keep it somewhere secure. Copy the **WebProxy REST** URL, including its path.

## 2. Authenticate and read contracts

Enter your WebProxy REST URL and Read key when prompted. Each example exchanges the key for a short-lived token with `POST /api/tokens/auth`, then calls `GET /api/contractSetting`.

<Tabs>
<TabItem value="curl" label="cURL" default>

Run in Bash with cURL and `jq`.

```bash
(
  set -euo pipefail
  read -rp "WebProxy REST URL: " url
  [[ $url == https://* ]] || exit 1
  read -rsp "Read API key: " key
  echo
  token=$(printf 'Authorization: Bearer %s\n' "$key" |
    curl -fsS -X POST -H @- "${url%/}/api/tokens/auth" |
    jq -er '.access_token')
  printf 'Authorization: Bearer %s\n' "$token" |
    curl -fsS -H @- "${url%/}/api/contractSetting" |
    jq 'map({market, contractSize})'
)
```

</TabItem>
<TabItem value="python" label="Python">

Install `requests` in your Python environment with `python -m pip install requests`.

```python
import json
from getpass import getpass
import requests

url = input("WebProxy REST URL: ").strip().rstrip("/")
if not url.startswith("https://"):
    raise ValueError("Use the HTTPS URL from API Key Management")

key = getpass("Read API key: ")
auth = requests.post(f"{url}/api/tokens/auth",
                     headers={"Authorization": f"Bearer {key}"}, timeout=15)
auth.raise_for_status()
token = auth.json()["access_token"]
response = requests.get(f"{url}/api/contractSetting",
                        headers={"Authorization": f"Bearer {token}"}, timeout=15)
response.raise_for_status()
print(json.dumps([{k: item[k] for k in ("market", "contractSize")}
                  for item in response.json()], indent=2))
```

</TabItem>
<TabItem value="powershell" label="PowerShell 7">

```powershell
& {
  $url = (Read-Host "WebProxy REST URL").TrimEnd('/')
  if ($url -notmatch '^https://') { throw "Use the HTTPS URL from API Key Management" }
  $key = Read-Host "Read API key" -AsSecureString
  $auth = Invoke-RestMethod "$url/api/tokens/auth" -Method Post -Authentication Bearer -Token $key
  $token = ConvertTo-SecureString $auth.access_token -AsPlainText -Force
  $contracts = Invoke-RestMethod "$url/api/contractSetting" -Authentication Bearer -Token $token
  ConvertTo-Json -InputObject @($contracts | Select-Object market, contractSize)
}
```

</TabItem>
</Tabs>

## 3. Check the result

The examples show only the market and contract size. Your contracts and values may differ.

```json
[
  {
    "market": "EURUSD",
    "contractSize": 100000
  }
]
```

A `401` means authentication failed. Check that the URL and key come from the same account.

[Examples](../examples.md) · [Get live prices](./get-prices.md)
