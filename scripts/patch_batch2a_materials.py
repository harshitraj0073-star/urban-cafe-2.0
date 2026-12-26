import bpy
import os

scene = bpy.context.scene

# 1. Fix grinder hopper/beans alpha sorting artifact WITHOUT touching Mat_Cafe_Glass on drinks
beans_obj = bpy.data.objects.get("beans_1_Mat_0")
if beans_obj:
    mat_beans = bpy.data.materials.new(name="Mat_Grinder_Beans_Opaque")
    mat_beans.use_nodes = True
    mat_beans.surface_render_method = 'DITHERED'
    bsdf = mat_beans.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.045, 0.022, 0.012, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.30
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = 1.0
        if "Transmission Weight" in bsdf.inputs:
            bsdf.inputs["Transmission Weight"].default_value = 0.0
    if len(beans_obj.data.materials) > 0:
        beans_obj.data.materials[0] = mat_beans
    else:
        beans_obj.data.materials.append(mat_beans)
    print("Patched beans_1_Mat_0 -> Mat_Grinder_Beans_Opaque (DITHERED, opaque)")

# Also check any grinder_low_* glass/hopper object that uses BLENDED or transparent glass
mat_grinder_glass = bpy.data.materials.new(name="Mat_Grinder_Glass")
mat_grinder_glass.use_nodes = True
mat_grinder_glass.surface_render_method = 'DITHERED'
mat_grinder_glass.use_backface_culling = True
g_bsdf = mat_grinder_glass.node_tree.nodes.get("Principled BSDF")
if g_bsdf:
    g_bsdf.inputs["Base Color"].default_value = (0.95, 0.97, 0.98, 1.0)
    g_bsdf.inputs["Roughness"].default_value = 0.05
    g_bsdf.inputs["IOR"].default_value = 1.45
    if "Transmission Weight" in g_bsdf.inputs:
        g_bsdf.inputs["Transmission Weight"].default_value = 0.85
    if "Alpha" in g_bsdf.inputs:
        g_bsdf.inputs["Alpha"].default_value = 0.25

for obj in bpy.data.objects:
    if obj.name.startswith("BeanJar_Glass_"):
        if len(obj.data.materials) > 0:
            obj.data.materials[0] = mat_grinder_glass
        print(f"Patched {obj.name} -> Mat_Grinder_Glass")

# 2. Subtle PBR roughness & micro-bump on counter top (mat_honed_marble_slab) & walls
def add_subtle_pbr(mat, noise_scale, detail, r_min, r_max, bump_strength):
    if not mat or not mat.use_nodes:
        return False
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        return False
    # Skip if already patched
    if any(n.label == "Batch2A_Noise" for n in nt.nodes):
        return False
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.label = "Batch2A_Noise"
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = detail
    noise.inputs["Roughness"].default_value = 0.6

    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["From Min"].default_value = 0.3
    map_r.inputs["From Max"].default_value = 0.7
    map_r.inputs["To Min"].default_value = r_min
    map_r.inputs["To Max"].default_value = r_max

    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], map_r.inputs["Value"])
    if not bsdf.inputs["Roughness"].is_linked:
        nt.links.new(map_r.outputs["Result"], bsdf.inputs["Roughness"])

    if not bsdf.inputs["Normal"].is_linked:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.002
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return True

counter_mat = bpy.data.materials.get("mat_honed_marble_slab")
if add_subtle_pbr(counter_mat, 45.0, 6.0, 0.22, 0.34, 0.03):
    print("Patched counter PBR: mat_honed_marble_slab")

for m in bpy.data.materials:
    n = m.name.lower()
    if any(k in n for k in ["plaster", "cream_wall", "wall_cream", "interior_wall", "stucco"]):
        if add_subtle_pbr(m, 80.0, 8.0, 0.78, 0.90, 0.04):
            print(f"Patched wall PBR: {m.name}")

# 3. Lock 1920x1080 Eevee 64-sample AgX render settings (zero camera/layout edits)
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
print("Saved URBAN_CAFE_BATCH2A_1080P.blend cleanly.")

# 4. Render 3 mandatory 1080p test stills
out_dir = "/Users/harshitraj/Documents/claude/URBAN_CAFE_WEBSITE_ANIMATION/renders_png_1080p_v3/test_stills"
os.makedirs(out_dir, exist_ok=True)
for fname, fnum in [
    ("test_grinder.png", 268),
    ("test_drinks_f289.png", 289),
    ("test_booklet_f680.png", 680),
]:
    scene.frame_set(fnum)
    scene.render.filepath = os.path.join(out_dir, fname)
    bpy.ops.render.render(write_still=True)
    print(f"Rendered {fname} (frame {fnum})")
