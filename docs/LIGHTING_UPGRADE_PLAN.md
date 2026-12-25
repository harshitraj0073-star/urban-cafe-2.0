# Urban Café — Gated Optional Lighting Upgrade Plan

> **STATUS:** GATED / DOCUMENT ONLY — **ZERO** OpenTV API credits spent and **ZERO** Blender renders executed. Requires explicit user approval before running any step below.

---

## Option A — Pay-As-You-Go OpenTV (`--host agy`) Video-to-Video Relighting

### Hard Exclusion Rule (CRITICAL)
- **SKIP Blender frames `613–708` (WebP `306–353`, especially open-booklet hold `f666–708`)** completely.
- Sending the open reservation booklet into any generative video-to-video relighting model will warp, melt, or shift the cream paper edges and break the pixel-locked `matrix3d()` HTML homography.

### Safe Clip Splits (5–8s Clips at 24 FPS)
| Clip | Chapters | Blender Frames | WebP Frames | Action |
| :--- | :--- | :---: | :---: | :--- |
| Clip 1 | Exterior + Entrance | `1–156` | `1–78` | Relight (warm twilight tungsten + glass reflections) |
| Clip 2 | Interior + Coffee Bar | `157–288` | `79–144` | Relight (warm espresso steam & pendant glow) |
| Clip 3 | Menu Sweep (8 Hero Dishes) | `289–468` | `145–234` | Relight (soft editorial food-photography key light) |
| Clip 4 | Seating + Table Approach | `469–612` | `235–306` | Relight (candlelit amber warmth) |
| **SKIP** | **Booklet Open (Hold)** | **`613–708`** | **`306–353`** | **DO NOT RELIGHT — keep exact Blender PNGs** |
| Clip 5 | Wide Crane Outro | `709–780` | `355–390` | Relight (warm golden-hour wide café finale) |

### Safe Output & Rollback Checklist
1. Confirm OpenTV API key and set an explicit per-job credit cap before running.
2. Output relit frames into a **separate** folder (`renders_opentv_v3/`) and encode into `public_frames_v3_test/` — **never overwrite** `public/frames/` or `renders_png/`.
3. Visually compare side-by-side before swapping `framePathPattern` in `public/animation-manifest.json`.

---

## Option B — $0 Local Blender `Cycles` Hero Pass

Render warm, physically based glass/caustics test frames on a **duplicate** `.blend` copy (`URBAN_CAFE_CYCLES_TEST.blend`, never touching `URBAN_CAFE_FINAL_MASTER.blend`):
- **Target Showcase Frames (8 `FOOD_*_HERO` stations):**
  - `f289` — Iced Spanish Latte
  - `f302` — Fresh Mint Lemonade
  - `f333` — Herb Potato Wedges
  - `f343` — Chilli Cheese Toast
  - `f386` — Pesto Paneer Sandwich
  - `f402` — Creamy Mushroom Alfredo
  - `f431` — Baked New York Cheesecake
  - `f442` — Hot Brownie with Ice Cream
- **Recommended Settings:** Cycles GPU (Metal on M5), `64–96` samples with OpenImageDenoise, `1280×720`, `AgX - Medium High Contrast`.
