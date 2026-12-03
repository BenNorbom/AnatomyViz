# Headless Blender script: import one Z-Anatomy FBX and write every mesh object as an OBJ
# (world-space vertices, triangulated) plus an index TSV with the object's name and parent chain.
#
#   blender -b --factory-startup --python pipeline/zanatomy/export.py -- <in.fbx> <out_dir>
#
# No geometry is modified here beyond applying the object's world transform; alignment to the
# BodyParts3D body is measured and validated in pipeline/zanatomy.ts.
import os
import sys

import bmesh
import bpy

argv = sys.argv[sys.argv.index("--") + 1:]
src, out_dir = argv[0], argv[1]
os.makedirs(out_dir, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src)

dg = bpy.context.evaluated_depsgraph_get()
rows = []
for i, ob in enumerate(o for o in bpy.context.scene.objects if o.type == "MESH"):
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.transform(ob.matrix_world)
    if not bm.verts:
        bm.free()
        ev.to_mesh_clear()
        continue
    fname = f"z{i:05d}.obj"
    with open(os.path.join(out_dir, fname), "w", encoding="utf-8") as f:
        f.write(f"# name: {ob.name}\n")
        for v in bm.verts:
            f.write(f"v {v.co.x:.5f} {v.co.y:.5f} {v.co.z:.5f}\n")
        bm.verts.index_update()
        for fc in bm.faces:
            a, b, c = (v.index + 1 for v in fc.verts)
            f.write(f"f {a} {b} {c}\n")
    chain = []
    p = ob.parent
    while p is not None:
        chain.append(p.name)
        p = p.parent
    rows.append("\t".join([fname, ob.name, " > ".join(reversed(chain)), str(len(bm.verts))]))
    bm.free()
    ev.to_mesh_clear()

with open(os.path.join(out_dir, "index.tsv"), "w", encoding="utf-8") as f:
    f.write("file\tname\tparents\tverts\n")
    f.write("\n".join(rows) + "\n")
print(f"exported {len(rows)} meshes from {src}")
