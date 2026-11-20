# Omega Ratrace promo art. Run: blender -b -P tools/blender/promo.py  (writes docs/site/img/{hero,og,favicon}.png)
import bpy, math, os, random
from mathutils import Vector
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
IMG = os.path.join(REPO, "docs", "site", "img"); os.makedirs(IMG, exist_ok=True)
TMP = "/datanapps/claude-tmp/blender-art"; os.makedirs(TMP, exist_ok=True)
random.seed(7)

def hexc(h, a=1.0):
    h = h.lstrip('#'); return tuple(pow(int(h[i:i+2], 16)/255, 2.2) for i in (0, 2, 4)) + (a,)
PAL = dict(bg='#05030f', wall='#7df9ff', wallHot='#ff4fd8', cheese='#ffc933', orange='#ff8a1f', cream='#fff3cf',
           colby='#ff9b2e', colbyWhite='#fff6e0', mouse='#a8b0d8', rat='#c27bff', cmd='#ff5470', ebullet='#ff5fa2', hairball='#fff6a8')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.film_transparent = False
sc.view_settings.view_transform = 'Standard'
try: sc.eevee.taa_render_samples = 32
except Exception: pass

def mat(name, color, emit=0.0, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hexc(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit > 0:
        b.inputs["Emission Color"].default_value = hexc(color)
        b.inputs["Emission Strength"].default_value = emit
    return m
def glassify(m, a=0.18):
    m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    m.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = a
    return m
M = {k: mat(k, v) for k, v in dict(body=PAL['colby'], white=PAL['colbyWhite'], mouse=PAL['mouse'], pink=PAL['ebullet'], rat=PAL['rat']).items()}
M['cheese'] = mat('cheese', PAL['cheese'], 0.25, 0.4)
M['hole'] = mat('hole', PAL['bg'], 0, 0.9)
M['wall'] = mat('wall', PAL['wall'], 6)
M['hot'] = mat('hot', PAL['wallHot'], 6)
M['hair'] = mat('hair', PAL['hairball'], 10)
M['suit'] = mat('suit', '#e8ecff', 0, 0.35, 0.3)
M['glass'] = mat('glass', PAL['cream'], 0.05, 0.05)
M['eye'] = mat('eye', PAL['hairball'], 4)
glassify(M['glass'])
M['floor'] = mat('floor', PAL['bg'], 0, 0.7)

def add(kind, loc, scale=(1,1,1), rot=(0,0,0), m=None, **kw):
    if kind == 'sphere': bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=kw.get('sub', 2), location=loc)
    elif kind == 'cone': bpy.ops.mesh.primitive_cone_add(vertices=kw.get('v', 6), radius1=kw.get('r1', 1), radius2=kw.get('r2', 0), depth=kw.get('d', 2), location=loc)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=kw.get('v', 6), radius=kw.get('r', 1), depth=kw.get('d', 2), location=loc)
    elif kind == 'torus': bpy.ops.mesh.primitive_torus_add(major_radius=kw.get('R', 1), minor_radius=kw.get('r', .1), major_segments=kw.get('ms', 48), minor_segments=6, location=loc)
    elif kind == 'cube': bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object; o.scale = scale; o.rotation_euler = [math.radians(a) for a in rot]
    if m: o.data.materials.append(m)
    bpy.ops.object.shade_flat()
    return o

# floor + cheese wheel arena
add('cyl', (0, 0, -1.2), m=M['floor'], r=60, d=1, v=32)
add('cyl', (0, 0, -0.3), m=M['cheese'], r=7, d=0.6, v=40)
for (x, y, r) in [(-3.5, 2.2, .9), (2.8, 3.4, 1.1), (4.2, -1.5, .7), (-2.0, -3.9, 1.0), (0.4, -1.0, .5), (-5.0, -0.5, .6), (1.2, 5.0, .5)]:
    add('cyl', (x, y, -0.28), m=M['hole'], r=r, d=0.62, v=10)
add('torus', (0, 0, 0.1), m=M['wall'], R=7.1, r=0.14, ms=64)
add('torus', (0, 0, 0.55), m=M['hot'], R=7.6, r=0.1, ms=64)
for i in range(12):
    a = i/12*math.tau
    add('cube', (math.cos(a)*7.1, math.sin(a)*7.1, 0.5), (.12, .12, .5), (0, 0, math.degrees(a)), M['wall'] if i % 2 else M['hot'])

# Colby: orange low-poly cat in spacesuit ship
S = Vector((-0.8, -1.2, 0.0))
def at(x, y, z): return (S.x+x, S.y+y, S.z+z)
add('sphere', at(0, 0, 1.0), (1.5, 1.0, 0.45), m=M['suit'], sub=2)           # saucer hull
add('torus', at(0, 0, 1.0), m=M['hot'], R=1.5, r=0.06, ms=24).scale = (1, .68, 1)
add('sphere', at(0, 0.05, 1.45), (0.95, 0.9, 0.85), m=M['body'], sub=2)       # cat head
add('sphere', at(0, -0.55, 1.35), (.5, .35, .35), m=M['white'], sub=1)        # muzzle
add('cone', at(-.55, .05, 2.2), rot=(0, -12, 0), m=M['body'], r1=.35, d=.7, v=3)   # ears
add('cone', at(.55, .05, 2.2), rot=(0, 12, 0), m=M['body'], r1=.35, d=.7, v=3)
add('sphere', at(-.35, -.7, 1.65), (.16, .1, .2), m=M['eye'], sub=1)
add('sphere', at(.35, -.7, 1.65), (.16, .1, .2), m=M['eye'], sub=1)
add('sphere', at(0, 0.05, 1.5), (1.25, 1.2, 1.2), m=M['glass'], sub=2)
for sx in (-1, 1):
    add('cyl', at(sx*1.9, .3, 1.0), rot=(90, 0, 0), m=M['hot'], r=.18, d=.9, v=6)   # thrusters
    add('cone', at(sx*1.9, 1.05, 1.0), rot=(-90, 0, 0), m=M['hair'], r1=.16, d=.9, v=5)
for k in range(5):  # hairball shots
    add('sphere', at(-.3+k*.1, -1.6-k*.9, 1.1), (.18, .18, .18), m=M['hair'], sub=1)

# cartoon mice
def mouse(x, y, ang, m, s=1.0):
    add('sphere', (x, y, .6*s), (.6*s, .8*s, .5*s), rot=(0, 0, ang), m=m, sub=2)
    c, sn = math.cos(math.radians(ang+90)), math.sin(math.radians(ang+90))
    fx, fy = -sn, c
    add('cone', (x+fx*.8*s, y+fy*.8*s, .55*s), rot=(-90, 0, ang), m=m, r1=.28*s, d=.5*s, v=5)       # snout
    add('sphere', (x+fx*1.1*s, y+fy*1.1*s, .55*s), (.1*s,)*3, m=M['pink'], sub=1)                   # nose
    for sd in (-1, 1):
        add('sphere', (x+fx*.25*s-fy*sd*.5*s, y+fy*.25*s+fx*sd*.5*s, 1.0*s), (.38*s, .38*s, .1*s), rot=(60, 0, ang), m=m, sub=1)  # ears
        add('sphere', (x+fx*.6*s-fy*sd*.2*s, y+fy*.6*s+fx*sd*.2*s, .85*s), (.1*s,)*3, m=M['eye'], sub=1)
    add('cyl', (x-fx*1.0*s, y-fy*1.0*s, .3*s), rot=(90, 0, ang+90), m=M['pink'], r=.05*s, d=1.2*s, v=4)  # tail
for (x, y, a, mm, s) in [(3.0, 1.5, 150, M['mouse'], 1.0), (4.6, -0.8, 170, M['mouse'], .9), (1.4, 3.6, 215, M['rat'], 1.2),
                         (-3.6, 3.0, 300, M['mouse'], 1.0), (-4.2, -2.6, 20, M['rat'], 1.1), (2.2, -3.8, 120, M['mouse'], .9), (5.4, 2.4, 190, M['mouse'], .8)]:
    mouse(x, y, a, mm, s)
# enemy cheese pellets
for (x, y) in [(2.2, 0.6), (3.3, -0.2), (0.6, 2.4), (-2.4, 1.4)]:
    add('sphere', (x, y, .5), (.16, .16, .16), m=M['pink'] if False else M['hot'], sub=1)

# world / light
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = hexc(PAL['bg']); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
def light(kind, loc, color, e, size=4):
    d = bpy.data.lights.new(kind, kind); d.energy = e; d.color = hexc(color)[:3]
    if kind == 'AREA': d.size = size
    o = bpy.data.objects.new(kind, d); sc.collection.objects.link(o); o.location = loc; return o
light('POINT', (-3, -3, 6), PAL['cream'], 900); light('POINT', (6, 5, 5), PAL['wallHot'], 900); light('POINT', (0, 0, 9), PAL['cream'], 900)
# stars
for _ in range(120):
    a, r, z = random.random()*math.tau, random.uniform(14, 40), random.uniform(-0.5, 18)
    add('sphere', (math.cos(a)*r, math.sin(a)*r, z), (.07,)*3, m=M['hair'] if random.random() < .5 else M['wall'], sub=1)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
def aim(loc, tgt, lens=35):
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
# compositor glow
try:
    sc.use_nodes = True
except Exception: pass
def render(path, w, h, loc, tgt, lens):
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    aim(loc, tgt, lens); sc.render.filepath = os.path.join(TMP, os.path.basename(path)); sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)
    import shutil; shutil.move(sc.render.filepath, path)
render(os.path.join(IMG, 'hero.png'), 1600, 900, (-1.5, -11.5, 7.5), (0.3, 0.2, 0.8), 38)
render(os.path.join(IMG, 'og.png'), 1200, 630, (-1.5, -11.5, 7.5), (0.3, 0.2, 0.8), 38)
render(os.path.join(IMG, 'favicon.png'), 128, 128, (S.x, S.y-4.2, 3.0), (S.x, S.y, 1.5), 40)
print("DONE")
