import bpy
import os

def get_bsdf(mat):
    if not mat or not mat.node_tree:
        return None
    return next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)

def add_micro_bump(mat, scale=65.0, detail=6.0, strength=0.09, dist=0.002):
    if not mat or not mat.node_tree:
        return
    nt = mat.node_tree
    bsdf = get_bsdf(mat)
    if not bsdf or any(n.label == "Batch2B_Bump" for n in nt.nodes):
        return
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.label = "Batch2B_Bump"
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    noise.inputs["Roughness"].default_value = 0.65
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = dist
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    if not bsdf.inputs["Normal"].is_linked:
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

# 1. FOOD_MINT_LEMONADE_HERO: ONLY Lemonade_LemonSlice_* & Lemonade_MintLeaf_*
col_lem = bpy.data.collections.get("FOOD_MINT_LEMONADE_HERO")
if col_lem:
    for obj in col_lem.objects:
        if obj.type != 'MESH':
            continue
        if obj.name.startswith("Lemonade_LemonSlice_"):
            sx, sy, sz = obj.scale
            obj.scale = (sx * 1.08, sy * 1.08, sz * 0.20)
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.98, 0.85, 0.22, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.22
                    if "Subsurface Weight" in bsdf.inputs:
                        bsdf.inputs["Subsurface Weight"].default_value = 0.35
            print(f"[Lemonade] Flattened wheel slice: {obj.name}")
        elif obj.name.startswith("Lemonade_MintLeaf_"):
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.06, 0.28, 0.08, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.38
                    add_micro_bump(mat, scale=90.0, strength=0.06)
            print(f"[Lemonade] Deepened mint leaf: {obj.name}")

# 2. FOOD_ALFREDO_HERO: ONLY SaucePool, Mushroom_*, Parsley (leave Alfredo_Bowl white ceramic!)
col_alf = bpy.data.collections.get("FOOD_ALFREDO_HERO")
if col_alf:
    for obj in col_alf.objects:
        if obj.type != 'MESH':
            continue
        if obj.name == "Alfredo_SaucePool" or "pasta" in obj.name.lower() or "penne" in obj.name.lower():
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.93, 0.83, 0.60, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.18
                    if "Coat Weight" in bsdf.inputs:
                        bsdf.inputs["Coat Weight"].default_value = 0.38
                    add_micro_bump(mat, scale=55.0, strength=0.05)
            print(f"[Alfredo] Glossy cream sauce/pasta: {obj.name}")
        elif obj.name.startswith("Alfredo_Mushroom_"):
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.34, 0.19, 0.10, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.30
                    add_micro_bump(mat, scale=75.0, strength=0.10)
            print(f"[Alfredo] Seared mushroom: {obj.name}")
        elif obj.name == "Alfredo_Parsley":
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.07, 0.25, 0.06, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.55

# 3. FOOD_CHILLI_CHEESE_TOAST_HERO: ONLY Bread_*, Cheese_*, RedChilli, GreenChilli (leave Plate white!)
col_tst = bpy.data.collections.get("FOOD_CHILLI_CHEESE_TOAST_HERO")
if col_tst:
    for obj in col_tst.objects:
        if obj.type != 'MESH':
            continue
        if obj.name.startswith("ChilliToast_Bread_"):
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.58, 0.34, 0.15, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.68
                    add_micro_bump(mat, scale=95.0, strength=0.11)
            print(f"[Toast] Toasted crust: {obj.name}")
        elif obj.name.startswith("ChilliToast_Cheese_"):
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.94, 0.68, 0.20, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.20
                    if "Coat Weight" in bsdf.inputs:
                        bsdf.inputs["Coat Weight"].default_value = 0.30
                    add_micro_bump(mat, scale=42.0, strength=0.07)
            print(f"[Toast] Bubbly cheddar: {obj.name}")
        elif "GreenChilli" in obj.name:
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.08, 0.38, 0.07, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.28
        elif "RedChilli" in obj.name:
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.68, 0.10, 0.06, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.28

# 4. FOOD_POTATO_WEDGES_HERO: ONLY PotatoWedge_* (leave Plate, DipBowl, DipMayo, Herbs untouched!)
col_wdg = bpy.data.collections.get("FOOD_POTATO_WEDGES_HERO")
if col_wdg:
    for obj in col_wdg.objects:
        if obj.type != 'MESH':
            continue
        if obj.name.startswith("PotatoWedge_"):
            for mat in obj.data.materials:
                bsdf = get_bsdf(mat)
                if bsdf:
                    bsdf.inputs["Base Color"].default_value = (0.76, 0.44, 0.14, 1.0)
                    bsdf.inputs["Roughness"].default_value = 0.46
                    add_micro_bump(mat, scale=80.0, strength=0.10)
            print(f"[Wedges] Roasted golden-amber: {obj.name}")

# Lock Batch 2A render settings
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

bpy.ops.wm.save_mainfile()
print("Saved clean URBAN_CAFE_BATCH2B_FOOD_1080P.blend")

out_dir = "/Users/harshitraj/Documents/claude/URBAN_CAFE_WEBSITE_ANIMATION/renders_png_1080p_batch2b/test_stills"
os.makedirs(out_dir, exist_ok=True)
for fname, fnum in [
    ("test_f289_lemonade.png", 289),
    ("test_f333_wedges_toast.png", 333),
    ("test_f343_toast.png", 343),
    ("test_f402_alfredo.png", 402),
]:
    scene.frame_set(fnum)
    scene.render.filepath = os.path.join(out_dir, fname)
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {fname} (f{fnum})")
