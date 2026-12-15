---
sidebar_position: 2
title: 取得即時價格
description: 安裝 fxserverclientpython，使用 API key 連線並取得合約的最新價格。
---

本指南說明如何安裝 `fxserverclientpython` 程式庫、登入帳戶及取得即時價格。
交易操作請使用 [完成第一筆交易](./first-trade) 介紹的 REST APIs。

## 環境要求

- Python 3.12 或以上版本。

## 1. 安裝

使用 pip 從套件索引安裝程式庫：

```powershell
pip install fxserverclientpython --extra-index-url https://mf-technologies.github.io/Python-package-repositories/simple/
```

## 2. 取得連線設定

1. 登入 Trading Terminal。
2. 開啟 API Key Management 頁面。
3. 從帳戶入口網站複製設定。

設定格式如下：

```python
user_config_dict = {
    "endpoint": "wss://<your-fxserver-address>/websocket",
    "price_agent_endpoint": "wss://<your-price-agent-address>/websocket",
    "trade_key": "<your-trade-key>",
    "webproxy_endpoint": "https://algomfv22.mfplatform.net/wp",
    "username": "<your-username>",
    "valid_generated_token": "<your-generated-token>"
}
```

上述 WebProxy 網址為 Prod Demo 範例。請從同一帳戶的 API Key Management 複製所有設定，保留 WebProxy 網址的完整路徑。
不要自行組合端點或憑證。
`valid_generated_token` 是由該頁面複製的 API key。
它不是 WebProxy `POST /api/tokens/auth` 回傳的短效 `access_token`。

`FxServerClientLib.login()` 會透過已設定的 WebProxy 端點交換 API key。
程式庫接著建立受支援的價格工作階段。
不要用 access token 取代 `valid_generated_token`。

### 建立新 API key

登入及取得價格只需 Read 權限。

1. 在 API Key Management 頁面選擇 **Create**。
2. 輸入必要資料。
3. 選擇 Read 權限。
4. 將 API key 儲存在安全位置。
5. 使用 API key 作為 `valid_generated_token` 的值。

## 3. 連線及登入

以下範例使用附有 `SecretFilter` 的處理常式，遮蔽日誌輸出中的憑證。
篩選器設定及限制請參閱 [憑證安全日誌](./credential-safe-logging)。
日誌篩選器不會處理 `print()` 或未捕獲例外的輸出。

建立名為 `quickstart.py` 的檔案，內容如下：

```python
import asyncio
import logging
from fxserverclientpython import FxServerClientLib, SecretFilter

library_logger = logging.getLogger("fxserverclientpython")
library_logger.setLevel(logging.INFO)

handler = logging.StreamHandler()
handler.addFilter(SecretFilter())
library_logger.addHandler(handler)
library_logger.propagate = False

async def main():
    loop = asyncio.get_running_loop()
    fxserver_client_lib = FxServerClientLib(loop)

    # Replace these values with the configuration from the account portal.
    user_config_dict = {
        "endpoint": "wss://<your-fxserver-address>/websocket",
        "price_agent_endpoint": "wss://<your-price-agent-address>/websocket",
        "trade_key": "<your-trade-key>",
        "webproxy_endpoint": "https://algomfv22.mfplatform.net/wp",
        "username": "<your-username>",
        "valid_generated_token": "<your-generated-token>"
    }

    fxserver_client_lib.init(user_config_dict)

    try:
        await fxserver_client_lib.login()
        print("Login successful")
    except Exception:
        library_logger.exception("Login failed")
        return

if __name__ == "__main__":
    asyncio.run(main())
```

執行檔案：

```powershell
python quickstart.py
```

如果登入失敗，請執行以下檢查：

1. 確認設定與帳戶入口網站提供的值相同。
2. 確認 API key 仍然有效。

如果 API key 已過期，請從帳戶入口網站取得新金鑰。

## 4. 取得合約的最新價格

登入後，請使用帳戶合約設定回傳的完整 contract code。
價格會以非同步方式更新。
`None` 結果可能表示尚未收到報價。

在 `main()` 內，將以下程式碼放在登入例外處理區塊之後，如完整範例所示：

```python
    contract_code = "CONTRACT_CODE_FROM_CONTRACT_SETTINGS"

    for _ in range(100):
        price = fxserver_client_lib.get_price_info(contract_code)
        if price is not None:
            break
        await asyncio.sleep(0.1)
    else:
        raise TimeoutError(f"No price received for {contract_code}")

    print(f"{contract_code} price:", price)
```

如果約 10 秒內仍未收到報價，範例會拋出 `TimeoutError`。
重試前，請檢查 contract code 及連線設定。

### 完整範例

此範例包含登入呼叫及價格請求：

```python
import asyncio
import logging
from fxserverclientpython import FxServerClientLib, SecretFilter

library_logger = logging.getLogger("fxserverclientpython")
library_logger.setLevel(logging.INFO)

handler = logging.StreamHandler()
handler.addFilter(SecretFilter())
library_logger.addHandler(handler)
library_logger.propagate = False

async def main():
    loop = asyncio.get_running_loop()
    fxserver_client_lib = FxServerClientLib(loop)

    user_config_dict = {
        "endpoint": "wss://<your-fxserver-address>/websocket",
        "price_agent_endpoint": "wss://<your-price-agent-address>/websocket",
        "trade_key": "<your-trade-key>",
        "webproxy_endpoint": "https://algomfv22.mfplatform.net/wp",
        "username": "<your-username>",
        "valid_generated_token": "<your-generated-token>"
    }

    fxserver_client_lib.init(user_config_dict)

    try:
        await fxserver_client_lib.login()
        print("Login successful")
    except Exception:
        library_logger.exception("Login failed")
        return

    contract_code = "CONTRACT_CODE_FROM_CONTRACT_SETTINGS"

    for _ in range(100):
        price = fxserver_client_lib.get_price_info(contract_code)
        if price is not None:
            break
        await asyncio.sleep(0.1)
    else:
        raise TimeoutError(f"No price received for {contract_code}")

    print(f"{contract_code} price:", price)

if __name__ == "__main__":
    asyncio.run(main())
```

## 後續步驟

- 閱讀 [Realtime Chart Server](../realtime-chart-server/overview) 對應 chart code 及讀取歷史 K 線。
- 閱讀 [價格概念](../business-logic/price-concept) 了解價格的組成及報價方式。
- 閱讀 [即時價格串流](../fx-server/price-steaming) 取得持續價格更新。
- 閱讀 [憑證安全日誌](./credential-safe-logging) 了解憑證遮蔽及日誌層級。
