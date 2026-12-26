import bpy
import json
import os
import time

FRAME_MAP_PATH = "/tmp/batch2a_frame_map.json"
OUT_DIR = "/Users/harshitraj/Documents/claude/URBAN_CAFE_WEBSITE_ANIMATION/renders_png_1080p_v3"
os.makedirs(OUT_DIR, exist_ok=True)

with open(FRAME_MAP_PATH, "r") as f:
    frame_map = json.load(f)

assert len(frame_map) == 390, f"Expected 390 frames, got {len(frame_map)}"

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

for i, b_frame in enumerate(frame_map, start=1):
    out_path = os.path.join(OUT_DIR, f"frame_{i:04d}.png")
    if os.path.exists(out_path) and os.path.getsize(out_path) > 50_000:
        skipped += 1
        continue
    scene.frame_set(int(b_frame))
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    rendered += 1
    if i % 25 == 0 or i == 390:
        elapsed = time.time() - t0
        print(f"[{i}/390] rendered={rendered} skipped={skipped} elapsed={elapsed:.1f}s", flush=True)

total_elapsed = time.time() - t0
print(f"BATCH2A_RENDER_DONE total=390 rendered={rendered} skipped={skipped} elapsed={total_elapsed:.1f}s", flush=True)
