#pragma once

#include <stdint.h>

// Battery voltage in millivolts, read via ADC on the LilyGO board's divider.
int power_battery_mv(void);

// Enter deep sleep for `seconds`. Does not return.
void power_deep_sleep(uint32_t seconds);
