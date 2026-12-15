---
sidebar_position: 3
title: Credential-safe logging
description: Set up credential redaction and diagnostic logging for fxserverclientpython.
---

The `fxserverclientpython` library does not automatically remove credentials from log output.
The optional `SecretFilter` filter replaces credential values in log records.
This process is called credential redaction.

Each logging handler sends log records to a destination, such as a file or console.
Your application selects which handlers use the filter.
Without the filter, log output can contain credentials, including WebSocket authentication values.

## Requirements

- Python 3.12 or later.
- A version of `fxserverclientpython` that includes `SecretFilter`.

For installation instructions, see [Get live prices](./get-prices.md#1-install).

## Set up credential redaction

The parent logger receives log records from all library modules.

1. Add this code to your application startup code.
2. Run this code once, before you create a client.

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

Add the filter to each additional handler that must remove credentials.

This requirement includes handlers for files and remote logging services.
Existing handlers on library loggers also need filters.

A filter on the parent logger does not process records from child loggers.
The `propagate = False` setting prevents records from this logger from reaching root handlers.

To stop credential redaction for this handler, run this code:

```python
handler.removeFilter(secret_filter)
```

## Choose a logging level

The logging level controls the amount of log output.
It does not control credential redaction.
Exception messages can contain credentials at any level.

| Level | Library output |
| --- | --- |
| `INFO` | Connection events include the endpoint host and path. |
| `ERROR` | Connection failures and JavaScript failures include short summaries. Other failures include tracebacks, as described below. |
| `DEBUG` | Output includes full WebSocket URIs, JavaScript console details, and JSON response data. Connection failures and handshake failures include tracebacks. |

At `ERROR`, the following failures include tracebacks:

- Callback failures.
- Failures during message processing.
- Failures during send or receive operations.
- Disconnect failures.
- JSON parsing failures.

After you add the filter to the handler, use this code to show diagnostic details:

```python
library_logger.setLevel(logging.DEBUG)
```

The handler must also accept `DEBUG` records.
The example uses the default handler level, `NOTSET`.
At this level, the handler accepts all records that it receives.

The library puts JSON response data in structured log fields.
To show this data, use a formatter or handler that includes these fields.

## Filter operation

The filter removes credentials from these parts of a log record:

- Known credential fields.
- WebSocket authentication values.
- Structured log data.
- Formatted exception text.

WebSocket clients supply the connection URI to the filter.
The filter uses this URI to identify credentials that also occur alone in error messages.

The filter makes a copy of each log record before it removes credentials.
Other handlers can still receive the original record.
The filter keeps tracebacks as text with credential redaction.
It does not change authentication values or exceptions that the library returns to your code.

## Add other secret values

Some secret values can occur without a known credential field name or a connection URI.
The `secrets` argument lets the filter identify these values.

1. Get the secret values from your application's secure configuration.
2. Supply these values in the `secrets` argument when you create the filter.

This example shows the argument format:

```python
secret_filter = SecretFilter(secrets=("additional-secret",))
```

## Filter limits

The filter only processes records that its handler receives.
It does not process output from `print()` or uncaught exceptions.
It does not process output from other loggers unless their handlers also use the filter.

Do not print login responses or exceptions that can contain credentials.
For application loggers that process credentials, add filters to their handlers.
