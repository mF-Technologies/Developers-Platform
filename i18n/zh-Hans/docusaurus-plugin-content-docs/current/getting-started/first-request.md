---
title: 首次 API 请求
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

使用具有 **Read** 权限的 API Key 查询合约设置。此请求不会下单。

## 1. 获取连接信息

登录模拟账户，在交易终端的 **API Key Management** 创建只读 API Key 并妥善保存。复制完整的 **WebProxy REST** 网址，包括路径。

## 2. 验证身份并查询合约

按提示输入 WebProxy REST 地址和只读 API Key。示例先调用 `POST /api/tokens/auth` 获取短期 Access Token，再调用 `GET /api/contractSetting` 查询合约设置。

<Tabs>
<TabItem value="curl" label="cURL" default>

请在已安装 cURL 和 `jq` 的 Bash 中运行。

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

在 Python 环境运行 `python -m pip install requests` 安装依赖。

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

## 3. 检查结果

示例仅显示市场及合约大小。实际合约和数值以账户为准。

```json
[
  {
    "market": "EURUSD",
    "contractSize": 100000
  }
]
```

如收到 `401`，请确认地址及 API Key 来自同一账户。

[示例](../examples.md) · [获取实时报价](./get-prices.md)
