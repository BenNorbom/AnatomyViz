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
  - the five lung lobes
- Changes made: each of these meshes was warped into the 4.0 body by a measured, locally weighted displacement field (see `pipeline/v3fill.ts` and `pipeline/out/report.txt`). Organs use a separate field in which reference pairs that disagree between the two releases (leave-one-out error over 15 mm) are dropped; the musculoskeletal field is unchanged. The derived meshes are shared under the same license.

**Z-Anatomy**: nerves and spinal cord. "Z-Anatomy" models by Gauthier Kervyn and contributors, from the Z-Anatomy app by Lluís Vinent Juanico, licensed under CC Attribution-ShareAlike 4.0 International.
- Source: https://github.com/LluisV/Z-Anatomy (FBX models in `Resources/Models/FBX`, branch `PC-Version`)
- License: https://creativecommons.org/licenses/by-sa/4.0/
- It applies to these structures, which neither BodyParts3D release models:
  - the brachial and lumbosacral plexuses and their branches
  - the intercostal, iliohypogastric and ilio-inguinal nerves
  - cranial nerves I–XII (except the optic nerve, trochlear nerve and orbital branches, which come from BodyParts3D)
  - the sympathetic trunk, cauda equina, spinal nerve roots and the spinal cord
- Changes made: exported from FBX with Blender (`pipeline/zanatomy/export.py`), then warped into the BodyParts3D 4.0 body by a uniform scale and translation plus a measured, locally weighted displacement field built from matching bones (see `pipeline/zanatomy.ts` and `pipeline/out/report.txt`).
  - Each nerve's local error is checked along its whole length. Nerves over 12 mm are not imported.
  - The build also checks textbook nerve relations: for example, the ulnar nerve medial to the median nerve in the forearm, and the sciatic nerve posterior to the femur.
  - These derived meshes are shared under the same license.

### Changes made to all models

- Converted from OBJ (mm, Z-up) to glTF (m, Y-up).
- Recentred, welded, simplified within a strict error bound (0.2% of each mesh radius, under 0.5 mm for the largest muscles), and meshopt-compressed.
- Parts grouped into whole muscles, organs and vessels using FMA names (for example liver segments into the liver, valve cusps into valves). Duplicate overlapping meshes of the same structure are removed.
- Four left/right labels corrected from geometry (listed in `pipeline/out/report.txt`).
- Excluded: skin, hair, genital and sexual organs (including the prostate, testis, ductus deferens, seminal vesicle and urethra), the vessels and nerves named for them, and perineal muscles. The full list is in `pipeline/out/excluded.txt`.

## Ontology

Structure names and IDs come from the Foundational Model of Anatomy (FMA), as distributed with BodyParts3D.
