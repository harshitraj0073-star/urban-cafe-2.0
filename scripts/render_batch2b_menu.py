import bpy
import json
import os
import time

MENU_MAP_PATH = "/tmp/batch2b_menu_map.json"
OUT_DIR = "/Users/harshitraj/Documents/claude/URBAN_CAFE_WEBSITE_ANIMATION/renders_png_1080p_batch2b"
os.makedirs(OUT_DIR, exist_ok=True)

with open(MENU_MAP_PATH, "r") as f:
    entries = json.load(f)

scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.eevee.taa_render_samples = 64
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = 0.0
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.compression = 15

t0 = time.time()
rendered = 0
skipped = 0

for idx, e in enumerate(entries, start=1):
    webp_name = e["file"]
    png_name = webp_name.replace(".webp", ".png")
    b_frame = int(e["blenderFrame"])
    out_path = os.path.join(OUT_DIR, png_name)
    if os.path.exists(out_path) and os.path.getsize(out_path) > 50_000:
        skipped += 1
        continue
    scene.frame_set(b_frame)
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    rendered += 1
    if idx % 15 == 0 or idx == len(entries):
        print(f"[{idx}/{len(entries)}] {png_name} (f{b_frame}) elapsed={time.time()-t0:.1f}s", flush=True)

print(f"BATCH2B_RENDER_DONE total={len(entries)} rendered={rendered} skipped={skipped} elapsed={time.time()-t0:.1f}s", flush=True)
