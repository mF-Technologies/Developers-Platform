---
sidebar_position: 2
title: Get live prices
description: Install fxserverclientpython, connect with your API key, and get the latest price for a contract.
---

This guide shows how to install the `fxserverclientpython` library, log in, and get live prices.
For trading operations, use the REST APIs in [Make your first trade](./first-trade.md).

## Requirements

- Python 3.12 or later.

## 1. Install

Install the library from the package index with pip:

```powershell
python -m pip install fxserverclientpython --extra-index-url https://mf-technologies.github.io/Python-package-repositories/simple/
```

## 2. Get your connection settings

Open **API Key Management** in Trading Terminal. Create a **Read** key and copy the Python settings for the same account. In `quickstart.py`, replace the two WebSocket URLs, WebProxy REST URL (including the path) and username. The WebProxy example uses Prod Demo.

Enter `trade_key` and your Read API key when prompted. The SDK exchanges `valid_generated_token` (your API key) for an access token automatically. Use a `market` code from [your first API request](./first-request.md).

## 3. Run `quickstart.py`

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

If login fails, check the key and connection settings. If no quote arrives within 10 seconds, check the contract code and price connection.

## Next steps

- See [Realtime Chart Server](../realtime-chart-server/overview.md) to resolve a chart code and retrieve historical bars.
- See [Price concept](../business-logic/03-price-concept.md) for how prices are formed and quoted.
- See [Price streaming](../fx-server/price-steaming.md) for streaming price updates instead of one-off fetches.
- For credential redaction and logging levels, see [Credential-safe logging](./credential-safe-logging.md).
