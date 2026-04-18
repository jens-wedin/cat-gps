# firmware

ESP32-S3 collar firmware. Target board: **LilyGO T-SIM7080G-S3**.

## Build + flash

Install [PlatformIO](https://platformio.org/) (VS Code extension or `pipx install platformio`).

```
cd firmware
pio run                          # build
pio run -t upload                # flash over USB
pio device monitor -b 115200     # serial console
```

## First-time provisioning

On first boot NVS is empty, so the firmware drops into a serial REPL:

```
[cfg] provisioning REPL. commands: set <key> <val> | show | save | quit
[cfg] keys: device_id api_key url apn interval
> set device_id 11111111-2222-3333-4444-555555555555
> set api_key  <64 hex chars from the mobile app>
> set url      https://<your-project>.supabase.co/functions/v1/ingest
> set apn      hologram
> set interval 300
> save
> quit
```

The values persist to NVS (`catgps` namespace) and survive power cycles.

## Architecture

```
main.c
  ├── config.c    NVS-backed provisioning + USB-serial REPL
  ├── modem.c     SIM7080G AT-command wrapper (power, LTE-M attach, HTTPS POST)
  ├── gnss.c      SIM7080G built-in GNSS (CGNSINF parser)
  ├── ingest.c    JSON body + HMAC-SHA256 signature
  └── power.c     Battery ADC + deep-sleep helpers
```

## State on a typical cycle

```
wake → load cfg → modem on → LTE attach → GNSS fix → batt + RSSI
     → POST /ingest → modem off → deep sleep (interval_s)
```

## Known TODOs (wire these after first flash)

- `modem.c`: implement real UART driver on UART1, replace `send_at` stub.
- `gnss.c`: read the `+CGNSINF` line from the modem UART instead of the empty placeholder buffer.
- Tune `BATT_ADC_CH` to match the actual pin on your LilyGO revision.
- Offline queue: persist up to 10 samples in NVS when HTTPS POST fails.
