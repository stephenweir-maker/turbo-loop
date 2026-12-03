# Jawbreaker PC model: job log (3 Dec 2026)

All free and local on the owner's PC (RTX 3090), driven through the job runner (D:\GameDev\jobs).
Files: D:\GameDev\projects\turbo-loop\jawbreaker\

| Step | Tool | Result |
|---|---|---|
| Anchor | Z-Image Turbo (free HF), seed 60745 | anchor_jawbreaker.png: A-pose, red kickboxing shorts + gold waistband, red side stripes (owner picked "A, arms out") |
| Kart anchor | Z-Image Turbo, seed 363256 | anchor_southpaw_kart.png: boxing-ring cage removed at owner's request |
| Models downloaded | curl from Comfy-Org HF repos into D:\Comfy-Desktop\ComfyUI-Shared\models (owner OK'd) | trellis_2_int8_convrot (5.0 GB), dino_v3_L_naf_fp32 (1.2 GB), birefnet (0.4 GB), moge_2_vitl_normal_fp16 (0.6 GB); about 2 min |
| Image to 3D | ComfyUI 0.46.3 native TRELLIS.2 (template 3d_pixal3d_trellis2_image_to_model, switch set to TRELLIS.2), API on 127.0.0.1:8188 | jb_a / jb_b / kart_a: about 150 s each on the 3090, peak around 6 GB in use after; 700k tris, 4096 base colour + 4096 + 2048 maps, 51-63 MB GLB. Owner picked try A |
| Prep | Blender 5.3 headless | weld UV-seam splits (447k to 346k verts, one island), scale 1.6 m, feet on y=0, faces glTF +Z, decimate to 60k tris |
| Rig | Blender custom armature, automatic (heat) weights | 24 bones: root, pelvis, spine1, chest, neck, head, jaw, upperarm/forearm/hand L+R, thigh/shin/foot L+R, tail1-5. 0 unweighted verts |
| Fixes | Blender | jaw hinge moved to mouth corner (0,-0.22,1.21 Blender), jaw weights re-split along the measured mouth line; stray ball TRELLIS added behind his back removed and the hole patched |
| Audit | glb_audit.py | all PASS except "animations: 0" (none made yet). 59.8k tris, 24 bones, 7.1 MB, 1 material |

Output: jawbreaker_pc_rigged.glb + jawbreaker_pc_rigged.blend. Kart is still the raw 700k-tri kart_a_00001_.glb (not prepped).

Known small issues: slight rough patch on his upper back where the ball was; shorts crumple a little in deep crouch/seated poses
(shorts are mostly weighted to the thighs). Bone names are our own (not UAL/Mixamo); driving poses are expected to be code/keyframed.

Tools written: /home/claude/jb/tools/ui2api.py (ComfyUI UI workflow to API, resolves switches, dynamic combos as "name.sub").
