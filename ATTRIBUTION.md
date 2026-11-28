# Attribution

## 3D anatomy models

**BodyParts3D 4.0**: "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International"
- Source: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
- License: https://creativecommons.org/licenses/by/4.0/ (license page: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)

**BodyParts3D 3.0**: "BodyParts3D, Copyright (C) 2010-2011 The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan"
- That license is the one stated in the 3.0 OBJ file headers.
- It applies to these structures, which are missing from 4.0 and were imported from 3.0:
  - latissimus dorsi
  - rectus abdominis
  - internal oblique
  - transversus abdominis
  - quadratus lumborum
  - masseter, temporalis and the pterygoids
  - the muscles of facial expression
- Changes made: each of these meshes was warped into the 4.0 body by a measured, locally weighted displacement field (see `pipeline/v3fill.ts` and `pipeline/out/report.txt`). The derived meshes are shared under the same license.

### Changes made to all models

- Converted from OBJ (mm, Z-up) to glTF (m, Y-up).
- Recentred, welded, simplified within a strict error bound (0.2% of each mesh radius, under 0.5 mm for the largest muscles), and meshopt-compressed.
- Parts grouped into whole muscles using FMA names.
- Four left/right labels corrected from geometry (listed in `pipeline/out/report.txt`).
- Skin, the external anal sphincter (a perineal muscle) and all non-musculoskeletal systems are excluded.

## Ontology

Structure names and IDs come from the Foundational Model of Anatomy (FMA), as distributed with BodyParts3D.
