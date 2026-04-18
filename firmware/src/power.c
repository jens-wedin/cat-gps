#include "power.h"

#include "esp_adc/adc_oneshot.h"
#include "esp_log.h"
#include "esp_sleep.h"

static const char *TAG = "power";

// LilyGO T-SIM7080G-S3: battery divider on GPIO4 (ADC1_CH3) — check your
// board revision. 100k/100k divider means mv = raw * 2.
#define BATT_ADC_CH ADC_CHANNEL_3

int power_battery_mv(void) {
    adc_oneshot_unit_handle_t adc;
    adc_oneshot_unit_init_cfg_t init_cfg = { .unit_id = ADC_UNIT_1 };
    if (adc_oneshot_new_unit(&init_cfg, &adc) != ESP_OK) return 0;

    adc_oneshot_chan_cfg_t chan_cfg = {
        .bitwidth = ADC_BITWIDTH_DEFAULT,
        .atten    = ADC_ATTEN_DB_12,
    };
    adc_oneshot_config_channel(adc, BATT_ADC_CH, &chan_cfg);

    int raw = 0;
    adc_oneshot_read(adc, BATT_ADC_CH, &raw);
    adc_oneshot_del_unit(adc);

    // Rough mV conversion at 12 dB atten, 12-bit: ~0.81 mV/LSB, then *2 for divider.
    int mv = (raw * 81 / 100) * 2;
    ESP_LOGI(TAG, "battery raw=%d mv=%d", raw, mv);
    return mv;
}

void power_deep_sleep(uint32_t seconds) {
    ESP_LOGI(TAG, "deep sleep for %us", (unsigned)seconds);
    esp_sleep_enable_timer_wakeup((uint64_t)seconds * 1000000ULL);
    esp_deep_sleep_start();
}
