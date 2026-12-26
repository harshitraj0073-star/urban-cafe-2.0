<div align="center">

# ***URBAN CAFÉ 2.0***

**Crafted end-to-end in Blender 5.3.1 — scrolled live on the web.**

### 🌐 Live Website (Cloudflare Edge): [https://urban-cafe-2-0.harshit-raj-007-3.workers.dev](https://urban-cafe-2-0.harshit-raj-007-3.workers.dev)
<sub>Mirror (GitHub Pages): [https://harshitraj0073-star.github.io/URBAN-CAFE-2.0/](https://harshitraj0073-star.github.io/URBAN-CAFE-2.0/)</sub>

*An interactive 3D scroll-driven café experience for **Urban Café** (Koregaon Park, Pune). Every architectural detail, warm tungsten light, espresso bar, and plated dish was modeled and rendered from scratch in Blender 5.3.1 (Eevee), then brought to the browser with GSAP ScrollTrigger, Lenis smooth scroll, and a pixel-locked 3D reservation booklet.*

[![Blender 5.3.1 Eevee](https://img.shields.io/badge/Blender_5.3.1-Eevee-E87D0D?style=for-the-badge&logo=blender&logoColor=white)](https://www.blender.org/)
[![GSAP + Lenis](https://img.shields.io/badge/Scroll_Engine-GSAP_%2B_Lenis-14100d?style=for-the-badge)](https://gsap.com/)
[![Vite](https://img.shields.io/badge/Built_With-Vite-d4a359?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![390 WebP Frames](https://img.shields.io/badge/Sequence-390_WebP_Frames-2c1f16?style=for-the-badge)](https://harshitraj0073-star.github.io/URBAN-CAFE-2.0/)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_Site-d49a52?style=for-the-badge)](https://harshitraj0073-star.github.io/URBAN-CAFE-2.0/)

<br/>

<a href="https://harshitraj0073-star.github.io/URBAN-CAFE-2.0/">
  <img src="docs/readme/hero-banner.jpg" alt="Urban Café 2.0 — Blender 5.3.1 Exterior Render" width="100%" />
</a>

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
