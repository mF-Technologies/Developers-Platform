---
title: 首次 API 請求
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

使用具備 **Read** 權限的 API Key 查詢合約設定。此請求不會下單。

## 1. 取得連線資料

登入模擬帳戶，在交易終端的 **API Key Management** 建立唯讀 API Key 並妥善保存。複製完整的 **WebProxy REST** 網址，包括路徑。

## 2. 驗證身份並查詢合約

按提示輸入 WebProxy REST 網址及唯讀 API Key。範例先呼叫 `POST /api/tokens/auth` 取得短期 Access Token，再呼叫 `GET /api/contractSetting` 查詢合約設定。

<Tabs>
<TabItem value="curl" label="cURL" default>

請在已安裝 cURL 及 `jq` 的 Bash 執行。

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

在 Python 環境執行 `python -m pip install requests` 安裝套件。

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

## 3. 核對結果

範例只顯示市場及合約大小。實際合約和數值視帳戶而定。

```json
[
  {
    "market": "EURUSD",
    "contractSize": 100000
  }
]
```

如收到 `401`，請確認網址及 API Key 來自同一帳戶。

[範例](../examples.md) · [取得即時報價](./get-prices.md)
