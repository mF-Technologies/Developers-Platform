---
sidebar_position: 3
title: 凭证安全日志
description: 为 fxserverclientpython 设置凭证屏蔽及诊断日志。
---

`fxserverclientpython` 库不会自动移除日志输出中的凭证。
可选的 `SecretFilter` 过滤器会替换日志记录中的凭证值。
这个过程称为凭证屏蔽。

每个日志处理程序会将记录发送至指定位置，例如文件或控制台。
应用程序决定哪些处理程序使用过滤器。
没有过滤器时，日志输出可能包含凭证，包括 WebSocket 验证值。

## 环境要求

- Python 3.12 或以上版本。
- 包含 `SecretFilter` 的 `fxserverclientpython` 版本。

安装步骤请参阅 [获取实时价格](./get-prices#1-安装)。

## 设置凭证屏蔽

父级日志记录器会接收所有库模块的日志记录。

1. 将以下代码加入应用程序的启动代码。
2. 在创建客户端之前，执行此代码一次。

```python
import logging
from fxserverclientpython import SecretFilter

library_logger = logging.getLogger("fxserverclientpython")
library_logger.setLevel(logging.INFO)

handler = logging.StreamHandler()
secret_filter = SecretFilter()
handler.addFilter(secret_filter)
library_logger.addHandler(handler)
library_logger.propagate = False  # Do not send these records to root handlers.
```

请将过滤器加入每个需要移除凭证的其他处理程序。

这项要求包括文件及远程日志服务的处理程序。
库日志记录器上现有的处理程序也需要过滤器。

父级日志记录器上的过滤器不会处理子级日志记录器的记录。
`propagate = False` 设置可防止此记录器的记录发送至根记录器的处理程序。

如要停止此处理程序的凭证屏蔽，请执行以下代码：

```python
handler.removeFilter(secret_filter)
```

## 选择日志级别

日志级别控制日志输出量。
它不会控制凭证屏蔽。
任何级别的异常消息都可能包含凭证。

| 级别 | 库输出 |
| --- | --- |
| `INFO` | 连接事件包含端点主机及路径。 |
| `ERROR` | 连接失败及 JavaScript 失败包含简短摘要。其他失败包含堆栈信息，如下所述。 |
| `DEBUG` | 输出包含完整 WebSocket URI、JavaScript 控制台详细信息及 JSON 响应数据。连接失败及握手失败包含堆栈信息。 |

在 `ERROR` 级别，以下失败包含堆栈信息：

- 回调失败。
- 消息处理失败。
- 发送或接收操作失败。
- 断开连接失败。
- JSON 解析失败。

将过滤器加入处理程序后，使用以下代码显示诊断详细信息：

```python
library_logger.setLevel(logging.DEBUG)
```

处理程序也必须接受 `DEBUG` 记录。
示例使用处理程序的默认级别 `NOTSET`。
在此级别，处理程序接受它收到的所有记录。

库将 JSON 响应数据放在结构化日志字段中。
如要显示这些数据，请使用包含这些字段的格式化程序或处理程序。

## 过滤器工作方式

过滤器会移除日志记录以下部分中的凭证：

- 已知的凭证字段。
- WebSocket 验证值。
- 结构化日志数据。
- 已格式化的异常文本。

WebSocket 客户端会将连接 URI 提供给过滤器。
过滤器使用此 URI 识别在错误消息中单独出现的凭证值。

过滤器会先复制每个日志记录，再移除凭证。
其他处理程序仍可接收原始记录。
过滤器将堆栈信息保留为已屏蔽凭证的文本。
它不会更改库返回至代码的验证值或异常。

## 加入其他机密值

部分机密值可能在没有已知凭证字段名称或连接 URI 的情况下出现。
`secrets` 参数可让过滤器识别这些值。

1. 从应用程序的安全设置获取机密值。
2. 创建过滤器时，在 `secrets` 参数中提供这些值。

以下示例显示参数格式：

```python
secret_filter = SecretFilter(secrets=("additional-secret",))
```

## 过滤器限制

过滤器只会处理其处理程序收到的记录。
它不会处理 `print()` 或未捕获异常的输出。
除非其他日志记录器的处理程序也使用过滤器，否则它不会处理那些记录器的输出。

不要打印可能包含凭证的登录响应或异常。
对于处理凭证的应用程序日志记录器，请将过滤器加入其处理程序。
