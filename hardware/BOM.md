# Bill of Materials — v1 (dev board build)

Goal: a wearable collar prototype you can put on a real cat within a few weeks.
No custom PCB; we build around an existing integrated dev board.

## Core

| Qty | Part | Approx USD | Notes |
| --- | --- | --- | --- |
| 1 | LilyGO T-SIM7080G-S3 | $45 | ESP32-S3 + SIM7080G LTE-M/NB-IoT + GNSS, USB-C, built-in LiPo charger |
| 1 | Nano-SIM with LTE-M or NB-IoT data plan | $1–5/mo | Hologram or Soracom; 1 MB/month headroom at 5-min interval |
| 1 | 503035 LiPo 500 mAh, JST-PH 2.0 | $6 | ~10g. Verify polarity matches board before plugging in |
| 1 | Breakaway cat collar | $5 | **Non-negotiable for safety** — breaks at ~1 kg pull |

## Enclosure + weatherproofing

| Qty | Part | Approx USD | Notes |
| --- | --- | --- | --- |
| 1 | 3D-printed shell, PETG | — | STL to be added in `hardware/enclosure/`; 50 × 30 × 15 mm target |
| 1 | Clear epoxy conformal coat | $8 | MG Chemicals 422B or similar |
| 1 | 1 mm silicone gasket | $4 | Cut to shell outline |
| 2 | Nylon collar loops / straps | $2 | To thread the breakaway collar through |

## Optional extras (skip for v1)

| Part | Purpose |
| --- | --- |
| LIS3DH accelerometer breakout | Wake-on-motion, activity tracking (v2) |
| MAX-M10 u-blox GNSS | Faster cold fix than SIM7080G's GNSS (v2) |
| TPL5110 timer | Hard cut power to ESP32 between cycles for <1 µA sleep (v2, custom PCB) |

## Target budget + weight

- BOM cost: ~$65 plus ~$2/month airtime
- Finished weight: **< 30 g** (vet guideline: < 2 % of cat body weight → 80 g max on a 4 kg cat)
- Battery life target at 5-min interval: **3–5 days**

## Where to buy (at time of writing)

- LilyGO T-SIM7080G-S3: LilyGO store (AliExpress) or Amazon
- Hologram SIM: hologram.io — global developer plan
- LiPo + JST-PH pigtail: Adafruit, Pimoroni
- PETG + gasket material: any maker supplier
