#pragma once

#include <stdbool.h>
#include <time.h>

typedef struct {
    double lat;
    double lon;
    float  hdop;
    time_t ts_utc;
    bool   fix_2d;
    bool   fix_3d;
} gnss_fix_t;

// Turn on the SIM7080G built-in GNSS receiver.
bool gnss_on(void);
void gnss_off(void);

// Block up to `timeout_s` waiting for a usable fix. Returns true if `out` is populated.
bool gnss_acquire(gnss_fix_t *out, int timeout_s);
