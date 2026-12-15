---
sidebar_position: 2
title: 取得即時價格
description: 安裝 fxserverclientpython，使用 API Key 連線並取得合約的最新價格。
---

本指南說明如何安裝 `fxserverclientpython` 程式庫、登入帳戶及取得即時價格。
交易操作請使用 [完成第一筆交易](./first-trade) 介紹的 REST APIs。

## 環境要求

- Python 3.12 或以上版本。

## 1. 安裝

使用 pip 從套件索引安裝程式庫：

```powershell
python -m pip install fxserverclientpython --extra-index-url https://mf-technologies.github.io/Python-package-repositories/simple/
```

## 2. 取得連線設定

在 Trading Terminal 的 **API Key Management** 建立 **Read** API Key，取得同一帳戶的 Python 設定。在 `quickstart.py` 填入兩個 WebSocket 網址、WebProxy REST 完整網址（包含路徑）及使用者名稱。範例的 WebProxy 網址來自 Prod Demo。

執行時按提示輸入 `trade_key` 和唯讀 API Key。SDK 會使用 `valid_generated_token` 內的 API Key 自動取得 Access Token。合約代碼請使用[首次 API 請求](./first-request.md)回傳的 `market`。

## 3. 執行 `quickstart.py`

```python
import asyncio
import logging
from getpass import getpass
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
        "trade_key": getpass("Trade key: "),
        "webproxy_endpoint": "https://algomfv22.mfplatform.net/wp",
        "username": "<your-username>",
        "valid_generated_token": getpass("Read API key: ")
    }

    contract_code = input("Contract code: ").strip()
    fxserver_client_lib.init(user_config_dict)

    try:
        await fxserver_client_lib.login()
        print("Login successful")
    except Exception:
        library_logger.exception("Login failed")
        return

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

```powershell
python quickstart.py
```

登入失敗時請檢查 API Key 及連線設定。若 10 秒內未收到報價，請核對合約代碼及報價連線。

## 後續步驟

- 閱讀 [Realtime Chart Server](../realtime-chart-server/overview) 對應 chart code 及讀取歷史 K 線。
- 閱讀 [價格概念](../business-logic/price-concept) 了解價格的組成及報價方式。
- 閱讀 [即時價格串流](../fx-server/price-steaming) 取得持續價格更新。
- 閱讀 [憑證安全日誌](./credential-safe-logging) 了解憑證遮蔽及日誌層級。
