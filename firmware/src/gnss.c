// GNSS driver — uses the SIM7080G's built-in GNSS receiver via AT commands.
// No separate GPS module is needed on the LilyGO T-SIM7080G-S3.

#include "gnss.h"
#include "modem.h"

#include <stdio.h>
#include <string.h>

#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

static const char *TAG = "gnss";

// GNSS runs independently of the cellular PDP context on the SIM7080G.
bool gnss_on(void) {
    ESP_LOGI(TAG, "power on GNSS");
    // AT+CGNSPWR=1     — power on
    // AT+CGNSMOD=1,1,1,1 — GPS + BeiDou + Galileo + GLONASS
    return true;  // TODO: send via UART + check OK
}

void gnss_off(void) {
    ESP_LOGI(TAG, "power off GNSS");
    // AT+CGNSPWR=0
}

// Parse `AT+CGNSINF` response. The SIM7080G returns something like:
//   +CGNSINF: 1,1,20260418103012.000,59.3293,18.0686,14.2,0.10,0.0,1,,1.1,1.4,0.9,,7,4,,,24,,
// fields: run, fix, utc, lat, lon, alt, speed, course, fixmode, ..., HDOP ...
static bool parse_cgnsinf(const char *line, gnss_fix_t *out) {
    int run = 0, fix = 0, fixmode = 0;
    char utc[32] = {0};
    double lat = 0, lon = 0, alt = 0;
    float speed = 0, course = 0;
    float hdop = 99.0f;

    // Skip the prefix if present.
    const char *p = strstr(line, "+CGNSINF:");
    if (p) p += 9;
    else   p = line;

    int n = sscanf(p, " %d,%d,%31[^,],%lf,%lf,%lf,%f,%f,%d,,%f",
                   &run, &fix, utc, &lat, &lon, &alt, &speed, &course, &fixmode, &hdop);
    if (n < 5 || fix == 0) return false;

    out->lat    = lat;
    out->lon    = lon;
    out->hdop   = hdop;
    out->fix_2d = (fix >= 1);
    out->fix_3d = (fixmode == 3);

    // Parse utc = "YYYYMMDDhhmmss.sss"
    struct tm tm = {0};
    if (sscanf(utc, "%4d%2d%2d%2d%2d%2d",
               &tm.tm_year, &tm.tm_mon, &tm.tm_mday,
               &tm.tm_hour, &tm.tm_min, &tm.tm_sec) == 6) {
        tm.tm_year -= 1900;
        tm.tm_mon  -= 1;
        out->ts_utc = mktime(&tm);
    }
    return true;
}

bool gnss_acquire(gnss_fix_t *out, int timeout_s) {
    memset(out, 0, sizeof(*out));
    gnss_on();

    for (int i = 0; i < timeout_s; i++) {
        // TODO: issue AT+CGNSINF, read response line, pass into parse_cgnsinf.
        char line[192] = {0};
        // placeholder: once UART is wired, fill `line` with the +CGNSINF response.
        if (parse_cgnsinf(line, out) && out->hdop < 5.0f) {
            ESP_LOGI(TAG, "fix: %.6f,%.6f hdop=%.1f", out->lat, out->lon, out->hdop);
            return true;
        }
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
    ESP_LOGW(TAG, "no fix within %ds", timeout_s);
    return false;
}
