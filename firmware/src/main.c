// cat-gps collar firmware — main state machine.
//
// Flow per wake cycle:
//   1. load config from NVS (or enter provisioning REPL if missing)
//   2. power on modem, attach to LTE-M
//   3. acquire GNSS fix
//   4. read battery + rssi
//   5. POST to ingest endpoint
//   6. power off modem, deep sleep for cfg.interval_s

#include <stdio.h>
#include <string.h>

#include "esp_log.h"
#include "esp_task_wdt.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "nvs_flash.h"

#include "config.h"
#include "gnss.h"
#include "ingest.h"
#include "modem.h"
#include "power.h"

static const char *TAG = "main";

#define ATTACH_TIMEOUT_S 60
#define GNSS_TIMEOUT_S   90
#define WDT_TIMEOUT_S    300

static void init_nvs(void) {
    esp_err_t err = nvs_flash_init();
    if (err == ESP_ERR_NVS_NO_FREE_PAGES || err == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        ESP_ERROR_CHECK(nvs_flash_init());
    } else {
        ESP_ERROR_CHECK(err);
    }
}

void app_main(void) {
    ESP_LOGI(TAG, "cat-gps fw %s booting", CAT_GPS_FW_VERSION);

    esp_task_wdt_config_t wdt = {
        .timeout_ms    = WDT_TIMEOUT_S * 1000,
        .idle_core_mask = 0,
        .trigger_panic = true,
    };
    esp_task_wdt_reconfigure(&wdt);
    esp_task_wdt_add(NULL);

    init_nvs();

    cat_cfg_t cfg;
    if (!cat_cfg_load(&cfg)) {
        ESP_LOGW(TAG, "unprovisioned — entering serial REPL");
        cat_cfg_serial_repl(&cfg);
        if (!cat_cfg_load(&cfg)) {
            ESP_LOGE(TAG, "still unprovisioned, sleeping 5 min");
            power_deep_sleep(300);
        }
    }

    esp_task_wdt_reset();

    if (!modem_power_on()) {
        ESP_LOGE(TAG, "modem failed to power on");
        goto sleep;
    }
    if (!modem_attach(cfg.apn, ATTACH_TIMEOUT_S)) {
        ESP_LOGE(TAG, "lte attach failed");
        goto sleep;
    }

    esp_task_wdt_reset();

    gnss_fix_t fix;
    if (!gnss_acquire(&fix, GNSS_TIMEOUT_S)) {
        ESP_LOGW(TAG, "no fix this cycle");
        goto sleep;
    }

    ingest_sample_t sample = {
        .fix        = &fix,
        .battery_mv = power_battery_mv(),
        .rssi_dbm   = modem_rssi_dbm(),
    };

    int status = ingest_post(&cfg, &sample);
    ESP_LOGI(TAG, "cycle done, ingest status=%d", status);

sleep:
    modem_power_off();
    power_deep_sleep(cfg.interval_s ? cfg.interval_s : 300);
}
