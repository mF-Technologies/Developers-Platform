---
sidebar_position: 3
title: 憑證安全日誌
description: 為 fxserverclientpython 設定憑證遮蔽及診斷日誌。
---

`fxserverclientpython` 程式庫不會自動移除日誌輸出中的憑證。
可選的 `SecretFilter` 篩選器會替換日誌記錄中的憑證值。
這個過程稱為憑證遮蔽。

每個日誌處理常式會將記錄傳送至指定目的地，例如檔案或主控台。
應用程式決定哪些處理常式使用篩選器。
沒有篩選器時，日誌輸出可能包含憑證，包括 WebSocket 驗證值。

## 環境要求

- Python 3.12 或以上版本。
- 包含 `SecretFilter` 的 `fxserverclientpython` 版本。

安裝步驟請參閱 [取得即時價格](./get-prices#1-安裝)。

## 設定憑證遮蔽

父層日誌記錄器會接收所有程式庫模組的日誌記錄。

1. 將以下程式碼加入應用程式的啟動程式碼。
2. 在建立用戶端之前，執行此程式碼一次。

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

請將篩選器加入每個需要移除憑證的其他處理常式。

這項要求包括檔案及遠端日誌服務的處理常式。
程式庫日誌記錄器上現有的處理常式也需要篩選器。

父層日誌記錄器上的篩選器不會處理子層日誌記錄器的記錄。
`propagate = False` 設定可防止此記錄器的記錄傳送至根記錄器的處理常式。

如要停止此處理常式的憑證遮蔽，請執行以下程式碼：

```python
handler.removeFilter(secret_filter)
```

## 選擇日誌層級

日誌層級控制日誌輸出量。
它不會控制憑證遮蔽。
任何層級的例外訊息都可能包含憑證。

| 層級 | 程式庫輸出 |
| --- | --- |
| `INFO` | 連線事件包含端點主機及路徑。 |
| `ERROR` | 連線失敗及 JavaScript 失敗包含簡短摘要。其他失敗包含追蹤資訊，如下所述。 |
| `DEBUG` | 輸出包含完整 WebSocket URI、JavaScript 主控台詳細資料及 JSON 回應資料。連線失敗及交握失敗包含追蹤資訊。 |

在 `ERROR` 層級，以下失敗包含追蹤資訊：

- 回呼失敗。
- 訊息處理失敗。
- 傳送或接收操作失敗。
- 中斷連線失敗。
- JSON 解析失敗。

將篩選器加入處理常式後，使用以下程式碼顯示診斷詳細資料：

```python
library_logger.setLevel(logging.DEBUG)
```

處理常式也必須接受 `DEBUG` 記錄。
範例使用處理常式的預設層級 `NOTSET`。
在此層級，處理常式接受它收到的所有記錄。

程式庫將 JSON 回應資料放在結構化日誌欄位中。
如要顯示這些資料，請使用包含這些欄位的格式化程式或處理常式。

## 篩選器運作方式

篩選器會移除日誌記錄以下部分中的憑證：

- 已知的憑證欄位。
- WebSocket 驗證值。
- 結構化日誌資料。
- 已格式化的例外文字。

WebSocket 用戶端會將連線 URI 提供給篩選器。
篩選器使用此 URI 識別在錯誤訊息中單獨出現的憑證值。

篩選器會先複製每個日誌記錄，再移除憑證。
其他處理常式仍可接收原始記錄。
篩選器將追蹤資訊保留為已遮蔽憑證的文字。
它不會變更程式庫回傳至程式碼的驗證值或例外。

## 加入其他機密值

部分機密值可能在沒有已知憑證欄位名稱或連線 URI 的情況下出現。
`secrets` 引數可讓篩選器識別這些值。

1. 從應用程式的安全設定取得機密值。
2. 建立篩選器時，在 `secrets` 引數中提供這些值。

以下範例顯示引數格式：

```python
secret_filter = SecretFilter(secrets=("additional-secret",))
```

## 篩選器限制

篩選器只會處理其處理常式收到的記錄。
它不會處理 `print()` 或未捕獲例外的輸出。
除非其他日誌記錄器的處理常式也使用篩選器，否則它不會處理那些記錄器的輸出。

不要列印可能包含憑證的登入回應或例外。
對於處理憑證的應用程式日誌記錄器，請將篩選器加入其處理常式。
