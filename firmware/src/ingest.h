#pragma once

#include "config.h"
#include "gnss.h"

typedef struct {
    const gnss_fix_t *fix;
    int battery_mv;
    int rssi_dbm;
} ingest_sample_t;

// Build JSON body + HMAC-SHA256 signature, POST to the ingest URL.
// Returns HTTP status code, or <0 on error.
int ingest_post(const cat_cfg_t *cfg, const ingest_sample_t *s);
