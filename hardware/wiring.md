# Wiring — LilyGO T-SIM7080G-S3

Most connections are already made on the dev board. This document captures
the pin assumptions the firmware makes so you can verify against your board
revision before first flash.

## ESP32-S3 ↔ SIM7080G (UART1, 115200 8N1)

| Signal | ESP32-S3 GPIO | Purpose |
| --- | --- | --- |
| TX     | 4  | ESP → SIM (AT commands) |
| RX     | 5  | SIM → ESP (AT responses) |
| PWRKEY | 41 | Pulse high >1 s to power on modem |
| DTR    | 42 | Optional: drive low to wake modem from sleep |

## Battery

| Signal | ESP32-S3 ADC | Divider |
| --- | --- | --- |
| VBAT sense | ADC1_CH3 (GPIO 4 on some revs) | 100k / 100k → scale ×2 |

⚠️ On some T-SIM7080G-S3 board revisions the battery sense pin is different.
Check your board's silkscreen or schematic and update `BATT_ADC_CH` in
`firmware/src/power.c`.

## External connections (add yourself)

- **Provisioning jumper (optional):** pull GPIO 0 to ground on boot to force
  the serial REPL even if NVS is already provisioned.
- **Status LED (optional):** the LilyGO board has a user LED on GPIO 17 —
  blink slowly to signal "sleeping", fast to signal "transmitting".

## Antenna

- **Cellular:** u.FL pigtail → external LTE antenna. Seat it firmly before
  applying power; a missing antenna can damage the PA over time.
- **GNSS:** u.FL pigtail → active GNSS antenna (3.3 V bias supplied by modem).
- Keep the GNSS and cellular antennas at least 10 mm apart and orient the
  GNSS antenna with a clear view of the sky through the enclosure top.

## Collar integration

- Orient the board so the GNSS antenna faces up when the collar is worn.
- Route the LiPo cable through the collar loops away from the cat's neck.
- Final shell sealed with gasket + 4 M2 screws + conformal coat on the PCB.
