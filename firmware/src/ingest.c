#include "ingest.h"
#include "modem.h"

#include <stdio.h>
#include <string.h>
#include <time.h>

#include "esp_log.h"
#include "mbedtls/md.h"

static const char *TAG = "ingest";

static void hmac_sha256_hex(const char *key, size_t key_len,
                            const char *msg, size_t msg_len,
                            char out_hex[65]) {
    unsigned char digest[32];
    mbedtls_md_context_t ctx;
    const mbedtls_md_info_t *info = mbedtls_md_info_from_type(MBEDTLS_MD_SHA256);
    mbedtls_md_init(&ctx);
    mbedtls_md_setup(&ctx, info, 1);
    mbedtls_md_hmac_starts(&ctx, (const unsigned char *)key, key_len);
    mbedtls_md_hmac_update(&ctx, (const unsigned char *)msg, msg_len);
    mbedtls_md_hmac_finish(&ctx, digest);
    mbedtls_md_free(&ctx);

    static const char HEX[] = "0123456789abcdef";
    for (int i = 0; i < 32; i++) {
        out_hex[i*2]   = HEX[digest[i] >> 4];
        out_hex[i*2+1] = HEX[digest[i] & 0xf];
    }
    out_hex[64] = 0;
}

// ISO-8601 UTC: "2026-04-18T09:30:12Z"
static void iso8601(time_t t, char *buf, size_t cap) {
    struct tm tm;
    gmtime_r(&t, &tm);
    strftime(buf, cap, "%Y-%m-%dT%H:%M:%SZ", &tm);
}

int ingest_post(const cat_cfg_t *cfg, const ingest_sample_t *s) {
    char ts[32];
    iso8601(s->fix->ts_utc ? s->fix->ts_utc : time(NULL), ts, sizeof(ts));

    char body[256];
    int n = snprintf(body, sizeof(body),
        "{\"ts\":\"%s\",\"lat\":%.6f,\"lon\":%.6f,"
        "\"hdop\":%.2f,\"batt_mv\":%d,\"rssi\":%d}",
        ts, s->fix->lat, s->fix->lon, s->fix->hdop, s->battery_mv, s->rssi_dbm);
    if (n <= 0 || n >= (int)sizeof(body)) return -1;

    char sig[65];
    hmac_sha256_hex(cfg->api_key, strlen(cfg->api_key), body, n, sig);

    char h_device[96], h_sig[96];
    snprintf(h_device, sizeof(h_device), "X-Device-Id: %s", cfg->device_id);
    snprintf(h_sig,    sizeof(h_sig),    "X-Signature: %s",  sig);
    const char *headers[] = {
        "Content-Type: application/json",
        h_device,
        h_sig,
        NULL,
    };

    char resp[256] = {0};
    int status = modem_https_post(cfg->ingest_url, headers, body, (size_t)n,
                                  resp, sizeof(resp));
    ESP_LOGI(TAG, "ingest -> %d  %s", status, resp);
    return status;
}
