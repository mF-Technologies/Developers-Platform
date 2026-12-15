---
sidebar_position: 2
title: 获取实时价格
description: 安装 fxserverclientpython，使用 API Key 连接并获取合约的最新价格。
---

本指南说明如何安装 `fxserverclientpython` 库、登录账户及获取实时价格。
交易操作请使用 [完成第一笔交易](./first-trade) 介绍的 REST APIs。

## 环境要求

- Python 3.12 或以上版本。

## 1. 安装

使用 pip 从软件包索引安装库：

```powershell
python -m pip install fxserverclientpython --extra-index-url https://mf-technologies.github.io/Python-package-repositories/simple/
```

## 2. 获取连接设置

在 Trading Terminal 的 **API Key Management** 创建 **Read** API Key，获取同一账户的 Python 设置。在 `quickstart.py` 填入两个 WebSocket 地址、WebProxy REST 完整地址（包含路径）及用户名。示例中的 WebProxy 地址来自 Prod Demo。

运行时按提示输入 `trade_key` 和只读 API Key。SDK 会使用 `valid_generated_token` 中的 API Key 自动获取 Access Token。合约代码请使用[首次 API 请求](./first-request.md)返回的 `market`。

## 3. 运行 `quickstart.py`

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

登录失败时请检查 API Key 和连接设置。若 10 秒内未收到报价，请核对合约代码和报价连接。

## 后续步骤

- 阅读 [Realtime Chart Server](../realtime-chart-server/overview) 对应 chart code 及读取历史 K 线。
- 阅读 [价格概念](../business-logic/price-concept) 了解价格的组成及报价方式。
- 阅读 [实时价格数据流](../fx-server/price-steaming) 获取持续价格更新。
- 阅读 [凭证安全日志](./credential-safe-logging) 了解凭证屏蔽及日志级别。
