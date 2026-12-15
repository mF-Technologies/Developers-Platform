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
pip install fxserverclientpython --extra-index-url https://mf-technologies.github.io/Python-package-repositories/simple/
```

## 2. Get your connection settings

1. Log in to your Trading Terminal.
2. Open the API Key Management Page.
3. Copy the configuration from the account portal website.

The configuration has this format:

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

The WebProxy URL shown here is for Prod Demo. Copy all settings from API Key Management for the same account, including the full WebProxy URL path.
Do not create your own endpoints or credentials.
The `valid_generated_token` value is the API key from that page.
It is not the short-lived `access_token` from WebProxy `POST /api/tokens/auth`.

The `FxServerClientLib.login()` method exchanges the API key through the configured WebProxy endpoint.
The library then establishes the supported price session.
Do not replace `valid_generated_token` with an access token.

### Create a new API key

The Read permission is sufficient to log in and get prices.

1. On the API Key Management Page, select **Create**.
2. Enter the necessary information.
3. Select the Read permission.
4. Save the API key in a secure location.
5. Use the API key as the value for `valid_generated_token`.

## 3. Connect and log in

The examples below use a handler with `SecretFilter` to remove credentials from log output.
For filter settings and limits, see [Credential-safe logging](./credential-safe-logging.md).
Logging filters do not process output from `print()` or uncaught exceptions.

Create a file named `quickstart.py` with this code:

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

Run the file:

```powershell
python quickstart.py
```

If login fails, do these checks:

1. Make sure that the configuration matches the values from the account portal.
2. Make sure that the API key is valid.

If the API key has expired, get a new key from the account portal.

## 4. Get the latest price for a symbol

After login, use the exact contract code from the account's contract settings.
Price updates arrive asynchronously.
A `None` result can mean that no quote has arrived yet.

In `main()`, add this code after the login exception handler, as shown in the complete example:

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

If no quote arrives within about 10 seconds, the example raises `TimeoutError`.
Before you retry, check the contract code and connection settings.

### Complete example

This example includes the login call and the price request:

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

## Next steps

- See [Realtime Chart Server](../realtime-chart-server/overview.md) to resolve a chart code and retrieve historical bars.
- See [Price concept](../business-logic/03-price-concept.md) for how prices are formed and quoted.
- See [Price streaming](../fx-server/price-steaming.md) for streaming price updates instead of one-off fetches.
- For credential redaction and logging levels, see [Credential-safe logging](./credential-safe-logging.md).
