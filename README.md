# Urban Café 2.0

> **Crafted end-to-end in Blender.** Every frame, architectural detail, warm tungsten light, and plated dish in this experience was modeled, staged, lit, and rendered in **Blender 5.3.1 (Eevee)**—then brought to the web as a smooth, scroll-driven 3D journey.

🌐 **Live Website:** https://harshitraj0073-star.github.io/urban-cafe-2.0/

![Built with Blender](https://img.shields.io/badge/3D_Crafted_With-Blender_5.3.1_Eevee-E87D0D?style=for-the-badge&logo=blender&logoColor=white) ![Scroll Engine](https://img.shields.io/badge/Scroll_Engine-GSAP_%2B_Lenis-14100d?style=for-the-badge) ![Bundler](https://img.shields.io/badge/Built_With-Vite-d4a359?style=for-the-badge&logo=vite&logoColor=white)

Cinematic 3D scroll-driven website for **Urban Café** (Koregaon Park, Pune), built with Vite, GSAP ScrollTrigger, Lenis smooth scroll, and a 390-frame sharpened WebP `<canvas>` sequence.

## Features
- **9-Chapter 3D Scroll Journey** powered by 390 WebP frames (`1280×720`, `q=82`, `unsharp=3:3:0.45`) exported from a **780-frame Blender master animation**.
- **Interactive Dish Callouts** (`05 · Menu`) synced to exact Blender hero frames (`₹129`–`₹279`).
- **Interactive Seating Zone Picker** (`06 · Seating`) with amenity chips, peak-hours bars, and guest quote card synced to `Special Request`.
- **3D Perspective Reservation Booklet** (`08 · Booklet Open`) aligned via 4-corner CSS `matrix3d()` homography on desktop, with a clean flat `<768px` mobile booking sheet fallback.
- **Dark-Espresso Preloader Splash Screen** with gold progress bar and `5000ms` safety timeout.
- **Single-Source Menu & Live Pre-Order Tray** including `URBANBRUNCH` (`₹399` combo).

## Run Locally
```bash
npm install
npm run dev      # Start Vite dev server
npm run build    # Build production bundle to dist/
npm run preview  # Preview production build
```

## Heavy Assets & Blender Files
Heavy Blender master files (`.blend`) and raw PNG render sequences (`renders_png*`) are excluded from Git and preserved locally at:
```
/Users/harshitraj/Documents/claude/URBAN_CAFE_WEBSITE_ANIMATION/
```
