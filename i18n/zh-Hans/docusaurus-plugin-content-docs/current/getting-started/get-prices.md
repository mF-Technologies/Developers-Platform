---
sidebar_position: 2
title: 获取实时价格
description: 安装 fxserverclientpython，使用 API key 连接并获取合约的最新价格。
---

本指南说明如何安装 `fxserverclientpython` 库、登录账户及获取实时价格。
交易操作请使用 [完成第一笔交易](./first-trade) 介绍的 REST APIs。

## 环境要求

- Python 3.12 或以上版本。

## 1. 安装

使用 pip 从软件包索引安装库：

```powershell
pip install fxserverclientpython --extra-index-url https://mf-technologies.github.io/Python-package-repositories/simple/
```

## 2. 获取连接设置

1. 登录 Trading Terminal。
2. 打开 API Key Management 页面。
3. 从账户入口网站复制设置。

设置格式如下：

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

上述 WebProxy 地址为 Prod Demo 示例。请从同一账户的 API Key Management 复制所有设置，保留 WebProxy 地址的完整路径。
不要自行组合端点或凭证。
`valid_generated_token` 是由该页面复制的 API key。
它不是 WebProxy `POST /api/tokens/auth` 返回的短期 `access_token`。

`FxServerClientLib.login()` 会通过已设置的 WebProxy 端点交换 API key。
库接着创建受支持的价格会话。
不要用 access token 取代 `valid_generated_token`。

### 创建新 API key

登录及获取价格只需 Read 权限。

1. 在 API Key Management 页面选择 **Create**。
2. 输入所需信息。
3. 选择 Read 权限。
4. 将 API key 保存在安全位置。
5. 使用 API key 作为 `valid_generated_token` 的值。

## 3. 连接及登录

以下示例使用带有 `SecretFilter` 的处理程序，屏蔽日志输出中的凭证。
过滤器设置及限制请参阅 [凭证安全日志](./credential-safe-logging)。
日志过滤器不会处理 `print()` 或未捕获异常的输出。

创建名为 `quickstart.py` 的文件，内容如下：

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

执行文件：

```powershell
python quickstart.py
```

如果登录失败，请执行以下检查：

1. 确认设置与账户入口网站提供的值相同。
2. 确认 API key 仍然有效。

如果 API key 已过期，请从账户入口网站获取新密钥。

## 4. 获取合约的最新价格

登录后，请使用账户合约设置返回的完整 contract code。
价格会以异步方式更新。
`None` 结果可能表示尚未收到报价。

在 `main()` 内，将以下代码放在登录异常处理块之后，如完整示例所示：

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

如果约 10 秒内仍未收到报价，示例会抛出 `TimeoutError`。
重试前，请检查 contract code 及连接设置。

### 完整示例

此示例包含登录调用及价格请求：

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

## 后续步骤

- 阅读 [Realtime Chart Server](../realtime-chart-server/overview) 对应 chart code 及读取历史 K 线。
- 阅读 [价格概念](../business-logic/price-concept) 了解价格的组成及报价方式。
- 阅读 [实时价格数据流](../fx-server/price-steaming) 获取持续价格更新。
- 阅读 [凭证安全日志](./credential-safe-logging) 了解凭证屏蔽及日志级别。
