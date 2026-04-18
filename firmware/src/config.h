#pragma once

#include <stdbool.h>
#include <stddef.h>

#define CAT_GPS_DEVICE_ID_LEN 37   // uuid + null
#define CAT_GPS_API_KEY_LEN   65   // 64 hex chars + null
#define CAT_GPS_URL_LEN       128
#define CAT_GPS_APN_LEN       32

typedef struct {
    char device_id[CAT_GPS_DEVICE_ID_LEN];
    char api_key[CAT_GPS_API_KEY_LEN];
    char ingest_url[CAT_GPS_URL_LEN];
    char apn[CAT_GPS_APN_LEN];
    unsigned interval_s;
} cat_cfg_t;

// Load from NVS. Returns false if unprovisioned.
bool cat_cfg_load(cat_cfg_t *out);

// Persist to NVS.
bool cat_cfg_save(const cat_cfg_t *cfg);

// Blocking USB-serial provisioning REPL. Call early in boot when a flag
// is set (e.g. GPIO jumper) or when NVS is empty.
void cat_cfg_serial_repl(cat_cfg_t *cfg);
