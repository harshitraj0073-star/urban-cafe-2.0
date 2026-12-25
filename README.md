<div align="center">

# URBAN CAFÉ 2.0

**Crafted end-to-end in Blender 5.3.1 — scrolled live on the web.**

[![Blender 5.3.1 Eevee](https://img.shields.io/badge/Blender_5.3.1-Eevee-E87D0D?style=for-the-badge&logo=blender&logoColor=white)](https://www.blender.org/)
[![GSAP + Lenis](https://img.shields.io/badge/Scroll_Engine-GSAP_%2B_Lenis-14100d?style=for-the-badge)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Built_With-Vite-d4a359?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![390 WebP Frames](https://img.shields.io/badge/Sequence-390_WebP_Frames-2c1f16?style=for-the-badge)](https://harshitraj0073-star.github.io/urban-cafe-2.0/)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_Site-d49a52?style=for-the-badge)](https://harshitraj0073-star.github.io/urban-cafe-2.0/)

<br/>

<a href="https://harshitraj0073-star.github.io/urban-cafe-2.0/">
  <img src="docs/readme/hero-banner.jpg" alt="Urban Café 2.0 — Blender 5.3.1 Exterior Render" width="100%" />
</a>

</div>

---

## Live Scroll Preview

<div align="center">
  <a href="https://harshitraj0073-star.github.io/urban-cafe-2.0/">
    <img src="docs/readme/scroll-tour-preview.gif" alt="Urban Café 2.0 Scroll Tour Preview" width="720" />
  </a>
  <br/>
  <sub>Scroll-driven journey from the twilight exterior through the espresso bar, 8 plated hero dishes, seating zones, candlelit open reservation booklet, and crane-outro. <strong><a href="https://harshitraj0073-star.github.io/urban-cafe-2.0/">Launch Live Experience →</a></strong></sub>
</div>

---

## How It Was Built (Blender → Web Pipeline)

```mermaid
flowchart LR
  A["Blender 5.3.1<br/>Eevee · 610 objs · 8 Hero Dishes"] --> B["780 Master PNGs<br/>1280×720 · AgX"]
  B --> C["FFmpeg + cwebp<br/>390 Sharpened WebPs (~15.6 MB)"]
  C --> D["Vite + GSAP + Lenis<br/>HiDPI Canvas Scrubber"]
  D --> E["CSS matrix3d()<br/>Interactive 3D Booklet"]
```

---

## 9-Chapter 3D Journey

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/readme/chapters/01-exterior.jpg" alt="01 Exterior" /><br/><strong>01 · Exterior</strong><br/><sub>Blender f1–84</sub></td>
    <td align="center" width="33%"><img src="docs/readme/chapters/02-entrance.jpg" alt="02 Entrance" /><br/><strong>02 · Entrance</strong><br/><sub>Blender f85–156</sub></td>
    <td align="center" width="33%"><img src="docs/readme/chapters/03-interior.jpg" alt="03 Interior" /><br/><strong>03 · Interior</strong><br/><sub>Blender f157–216</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><img src="docs/readme/chapters/04-coffee-bar.jpg" alt="04 Coffee Bar" /><br/><strong>04 · Coffee Bar</strong><br/><sub>Blender f217–288</sub></td>
    <td align="center" width="33%"><img src="docs/readme/chapters/05-menu-sweep.jpg" alt="05 Menu Sweep" /><br/><strong>05 · Menu Sweep</strong><br/><sub>Blender f289–468</sub></td>
    <td align="center" width="33%"><img src="docs/readme/chapters/06-seating.jpg" alt="06 Seating" /><br/><strong>06 · Seating</strong><br/><sub>Blender f469–540</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><img src="docs/readme/chapters/07-table-approach.jpg" alt="07 Table Approach" /><br/><strong>07 · Table Approach</strong><br/><sub>Blender f541–612</sub></td>
    <td align="center" width="33%"><img src="docs/readme/chapters/08-booklet-open.jpg" alt="08 Booklet Open" /><br/><strong>08 · Booklet Open</strong><br/><sub>Blender f613–708 (Hold f666–708)</sub></td>
    <td align="center" width="33%"><img src="docs/readme/chapters/09-outro.jpg" alt="09 Outro" /><br/><strong>09 · Outro</strong><br/><sub>Blender f709–780</sub></td>
  </tr>
</table>

---

## 8 Native Blender Hero Dishes (`FOOD_*_HERO`)

Every dish below was modeled, textured, plated, and lit natively in **Blender 5.3.1 (Eevee)**.

<div align="center">
  <img src="docs/readme/food-contact-sheet.jpg" alt="8 Native Blender Hero Dishes Contact Sheet" width="100%" />
</div>

| # | Dish | Collection | Objects | Showcase Frame | Price |
| :-: | :--- | :--- | :-: | :-: | :-: |
| 1 | **Iced Spanish Latte** | `FOOD_SPANISH_LATTE_HERO` | 8 | `f289` | `₹179` |
| 2 | **Fresh Mint Lemonade** | `FOOD_MINT_LEMONADE_HERO` | 14 | `f302` | `₹129` |
| 3 | **Herb Potato Wedges** | `FOOD_POTATO_WEDGES_HERO` | 20 | `f333` | `₹149` |
| 4 | **Chilli Cheese Toast** | `FOOD_CHILLI_CHEESE_TOAST_HERO` | 13 | `f343` | `₹169` |
| 5 | **Pesto Paneer Sandwich** | `FOOD_PANEER_SANDWICH_HERO` | 15 | `f386` | `₹249` |
| 6 | **Creamy Mushroom Alfredo** | `FOOD_ALFREDO_HERO` | 15 | `f402` | `₹279` |
| 7 | **Baked New York Cheesecake** | `FOOD_CHEESECAKE_HERO` | 13 | `f431` | `₹199` |
| 8 | **Hot Brownie with Ice Cream** | `FOOD_BROWNIE_HERO` | 9 | `f442` | `₹159` |

---

## Where 3D Meets Interactive UI

<div align="center">
  <img src="docs/readme/web-booklet-live.jpg" alt="Live Interactive HTML Reservation Booklet aligned with CSS matrix3d()" width="92%" />
</div>

- **4-Corner CSS `matrix3d()` Homography:** Locks both writable HTML pages flush onto the tilted 3D cream paper spreads of the rendered leather booklet on desktop (`>=768px`).
- **Mobile `<768px` Flat Booking Sheet:** Automatically swaps to a clean, centered, touch-friendly stationery sheet on phones.
- **Interactive `06 · Seating` Zone Picker:** Select *Window Booth (2–4)*, *Power Desk (Solo Work)*, or *Candlelit Corner (Date Night)*—with amenity chips, peak-hours bars, and guest quote card synced directly into `Special Request`.
- **Live Pre-Order Tray & Preloader:** Add dishes straight from the 3D counter pass, apply `URBANBRUNCH` (`₹399` combo), and enjoy a dark-espresso preloader splash with a gold progress bar.

---

## Technical Stats

| Metric | Value |
| :--- | :--- |
| Blender Scene | `610` objects · `28` collections · `157` materials |
| Master Render | `780` PNG frames (`1280×720`, 24 FPS, Eevee, AgX Medium High Contrast) |
| Web Delivery | `390` sharpened WebP frames (`q=82`, `unsharp=3:3:0.45`, **`~15.6 MB`** total) |
| Frontend Stack | Vite · GSAP ScrollTrigger · Lenis · HiDPI Canvas (`dpr <= 2`) |

---

## Run Locally

```bash
npm install
npm run dev      # Start Vite dev server
npm run build    # Build production bundle to dist/
npm run preview  # Preview production build
```

---

## Upcoming Upgrades (Roadmap)
- Optional `1920×1080` high-resolution re-render + `q=88` WebP export *(current renders are `1280×720` Eevee)*.
- Optional Blender `Cycles` GPU hero test pass for glass caustics on the 8 `FOOD_*_HERO` stations.
- Optional studio food photography swap for the final 2 menu cards (`toast.jpg`, `pasta.jpg`).

---

## Credits & Storage Note
- Designed, modeled in Blender, and engineered for **Urban Café** (Koregaon Park, Pune).
- Heavy `.blend` master files and raw PNG sequences (`renders_png*`) are excluded from Git and preserved locally at `/Users/harshitraj/Documents/claude/URBAN_CAFE_WEBSITE_ANIMATION/`.
