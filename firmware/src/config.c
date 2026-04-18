#include "config.h"

#include <stdio.h>
#include <string.h>

#include "esp_log.h"
#include "nvs.h"
#include "nvs_flash.h"

static const char *TAG = "cfg";
static const char *NVS_NS = "catgps";

static bool read_str(nvs_handle_t h, const char *key, char *out, size_t cap) {
    size_t len = cap;
    return nvs_get_str(h, key, out, &len) == ESP_OK;
}

bool cat_cfg_load(cat_cfg_t *out) {
    memset(out, 0, sizeof(*out));
    out->interval_s = 300;

    nvs_handle_t h;
    if (nvs_open(NVS_NS, NVS_READONLY, &h) != ESP_OK) return false;

    bool ok = read_str(h, "device_id", out->device_id, sizeof(out->device_id))
           && read_str(h, "api_key",   out->api_key,   sizeof(out->api_key))
           && read_str(h, "url",       out->ingest_url,sizeof(out->ingest_url))
           && read_str(h, "apn",       out->apn,       sizeof(out->apn));

    uint32_t iv = 0;
    if (nvs_get_u32(h, "interval", &iv) == ESP_OK && iv > 0) out->interval_s = iv;

    nvs_close(h);
    return ok;
}

bool cat_cfg_save(const cat_cfg_t *cfg) {
    nvs_handle_t h;
    if (nvs_open(NVS_NS, NVS_READWRITE, &h) != ESP_OK) return false;
    bool ok = nvs_set_str(h, "device_id", cfg->device_id) == ESP_OK
           && nvs_set_str(h, "api_key",   cfg->api_key)   == ESP_OK
           && nvs_set_str(h, "url",       cfg->ingest_url)== ESP_OK
           && nvs_set_str(h, "apn",       cfg->apn)       == ESP_OK
           && nvs_set_u32(h, "interval",  cfg->interval_s)== ESP_OK;
    if (ok) nvs_commit(h);
    nvs_close(h);
    return ok;
}

// Very small line-based REPL. Commands: set <key> <value>, show, save, quit.
void cat_cfg_serial_repl(cat_cfg_t *cfg) {
    char line[256];
    printf("\n[cfg] provisioning REPL. commands: set <key> <val> | show | save | quit\n");
    printf("[cfg] keys: device_id api_key url apn interval\n");
    while (1) {
        printf("> ");
        fflush(stdout);
        if (!fgets(line, sizeof(line), stdin)) continue;
        line[strcspn(line, "\r\n")] = 0;

        if (!strcmp(line, "show")) {
            printf("device_id=%s\napi_key=%s\nurl=%s\napn=%s\ninterval=%u\n",
                cfg->device_id, cfg->api_key, cfg->ingest_url, cfg->apn, cfg->interval_s);
        } else if (!strcmp(line, "save")) {
            ESP_LOGI(TAG, "saving: %s", cat_cfg_save(cfg) ? "ok" : "FAIL");
        } else if (!strcmp(line, "quit")) {
            break;
        } else if (!strncmp(line, "set ", 4)) {
            char key[32], val[192];
            if (sscanf(line + 4, "%31s %191[^\n]", key, val) != 2) {
                printf("usage: set <key> <value>\n");
                continue;
            }
            if      (!strcmp(key, "device_id")) strncpy(cfg->device_id,  val, sizeof(cfg->device_id)-1);
            else if (!strcmp(key, "api_key"))   strncpy(cfg->api_key,    val, sizeof(cfg->api_key)-1);
            else if (!strcmp(key, "url"))       strncpy(cfg->ingest_url, val, sizeof(cfg->ingest_url)-1);
            else if (!strcmp(key, "apn"))       strncpy(cfg->apn,        val, sizeof(cfg->apn)-1);
            else if (!strcmp(key, "interval"))  cfg->interval_s = (unsigned)atoi(val);
            else printf("unknown key\n");
        } else if (line[0]) {
            printf("unknown command\n");
        }
    }
}
