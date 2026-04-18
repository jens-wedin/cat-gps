// SIM7080G modem driver — AT command wrapper over UART.
//
// Note: this is a scaffold with the right shape and real AT sequences, but
// the UART glue is intentionally minimal. First bring-up uses ESP-IDF's
// uart_driver on UART1 at 115200 8N1 with the LilyGO default pinout:
//     MODEM_TX = GPIO4  (ESP -> SIM)
//     MODEM_RX = GPIO5  (SIM -> ESP)
//     MODEM_PWRKEY = GPIO41
//     MODEM_DTR    = GPIO42
//
// Replace the stubs below with real uart_write_bytes / uart_read_bytes once
// you've flashed a first build and confirmed the pinout against your board.

#include "modem.h"

#include <string.h>
#include <stdio.h>

#include "driver/gpio.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

static const char *TAG = "modem";

#define PIN_MODEM_PWRKEY GPIO_NUM_41

static bool send_at(const char *cmd, const char *expect, int timeout_ms) {
    // TODO(bench-bringup): real UART write + read-until. For now log the
    // intent so the state machine flow is reviewable on the bench.
    ESP_LOGI(TAG, "AT> %s  (expect %s, %dms)", cmd, expect, timeout_ms);
    return true;
}

bool modem_power_on(void) {
    gpio_set_direction(PIN_MODEM_PWRKEY, GPIO_MODE_OUTPUT);
    gpio_set_level(PIN_MODEM_PWRKEY, 1);
    vTaskDelay(pdMS_TO_TICKS(1100));      // SIM7080G wants >1s PWRKEY pulse
    gpio_set_level(PIN_MODEM_PWRKEY, 0);
    vTaskDelay(pdMS_TO_TICKS(5000));      // boot settle

    // Probe with AT a few times.
    for (int i = 0; i < 10; i++) {
        if (send_at("AT", "OK", 500)) return true;
        vTaskDelay(pdMS_TO_TICKS(500));
    }
    return false;
}

void modem_power_off(void) {
    send_at("AT+CPOWD=1", "NORMAL POWER DOWN", 10000);
    gpio_set_level(PIN_MODEM_PWRKEY, 0);
}

bool modem_attach(const char *apn, int timeout_s) {
    char buf[96];
    send_at("AT+CFUN=1", "OK", 2000);
    send_at("AT+CMEE=2", "OK", 500);

    snprintf(buf, sizeof(buf), "AT+CGDCONT=1,\"IP\",\"%s\"", apn);
    send_at(buf, "OK", 2000);

    send_at("AT+CNMP=38", "OK", 2000);    // LTE only
    send_at("AT+CMNB=1",  "OK", 2000);    // CAT-M

    // Poll registration.
    for (int i = 0; i < timeout_s; i++) {
        if (send_at("AT+CEREG?", "+CEREG: 0,1", 1000) ||
            send_at("AT+CEREG?", "+CEREG: 0,5", 1000)) {
            return true;
        }
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
    return false;
}

int modem_rssi_dbm(void) {
    // TODO: parse +CSQ: <rssi>,<ber> and map to dBm
    send_at("AT+CSQ", "+CSQ:", 500);
    return -85;  // placeholder until UART wired
}

int modem_https_post(const char *url,
                     const char *const *headers,
                     const char *body, size_t body_len,
                     char *resp_out, size_t resp_cap) {
    // SIM7080G HTTP stack:
    //   AT+SHCONF="URL","https://..."
    //   AT+SHCONF="BODYLEN",<n>
    //   AT+SHCONF="HEADERLEN",<n>
    //   AT+SHCHEAD, AT+SHAHEAD="Key","Value" (per header)
    //   AT+SHBOD="<body>",<body_len>
    //   AT+SHREQ="<path>",3   (3 = POST)
    //   AT+SHREAD=<start>,<len>
    ESP_LOGI(TAG, "POST %s (%u bytes)", url, (unsigned)body_len);
    for (const char *const *h = headers; h && *h; h++) {
        ESP_LOGI(TAG, "  hdr: %s", *h);
    }
    if (resp_out && resp_cap) resp_out[0] = 0;
    (void)body;
    return 200;  // placeholder — replace once UART + SHREQ sequence is wired
}
