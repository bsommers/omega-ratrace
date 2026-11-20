# blender-art report
## What I built
tools/blender/promo.py: procedural low-poly Blender 5.3 EEVEE scene (cheese-wheel arena with neon rings, Colby cat in a saucer spacesuit-ship with glass dome, 7 mice/rats, hairballs, stars) using PALETTE colors. Writes docs/site/img/hero.png (1600x900), og.png (1200x630), favicon.png (128x128). Run: `blender -b -P tools/blender/promo.py` (~10 s total).
## Verification evidence
Rendered; PNG headers checked (sizes exact); viewed hero and favicon.
## Deviations from the contract
None. No game assets touched; temp renders go to /datanapps/claude-tmp/blender-art.
## Mistakes I made and how I fixed them
os.replace across devices failed (use shutil.move). Default AgX view blew out neon: set Standard. Glass dome was opaque: needs Alpha < 1 on the material. Cyan key light tinted the orange cat: made it cream.
## Learnings for a future agent
Blender 5 has no EEVEE bloom setting; neon comes from emission strength only. Did not reuse game-factory builders (too heavy).
## Requests for other modules
None.
