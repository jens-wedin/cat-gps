#pragma once

#include <stdbool.h>
#include <stddef.h>

// Thin wrapper around the SIM7080G modem over UART. Implementations talk AT
// commands; keeping the interface small makes it easy to fake in unit tests
// or swap for a different modem (e.g. BG95) later.

bool modem_power_on(void);
void modem_power_off(void);

// Wait up to `timeout_s` for LTE-M / NB-IoT network registration on `apn`.
bool modem_attach(const char *apn, int timeout_s);

// Get current signal strength in dBm. Returns 0 on failure.
int  modem_rssi_dbm(void);

// POST `body` (`body_len` bytes) to `url` with given headers. `headers` is a
// null-terminated array of "Key: Value" strings. Writes up to `resp_cap` bytes
// of response into `resp_out`; returns HTTP status or <0 on transport error.
int  modem_https_post(const char *url,
                      const char *const *headers,
                      const char *body, size_t body_len,
                      char *resp_out, size_t resp_cap);
