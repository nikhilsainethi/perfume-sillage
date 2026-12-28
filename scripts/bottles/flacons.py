# SILLAGE archive flacons — procedural glass bottles, one per concentration, liquid tinted per scent family.
# blender -b -P flacons.py -- outdir samples width "shape,shape|all" "family,...|all|plate"
import bpy, sys, math, json, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--')+1:]
OUT, SAMPLES, W = a[0], int(a[1]), int(a[2]); SH = a[3]; FAM = a[4]
H = int(W*1.25)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
cp = bpy.context.preferences.addons['cycles'].preferences
cp.compute_device_type = 'METAL'; cp.get_devices()
for d in cp.devices: d.use = d.type == 'METAL'
sc.cycles.device = 'GPU'
sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 14; sc.cycles.transparent_max_bounces = 12
sc.cycles.caustics_refractive = True; sc.cycles.caustics_reflective = False; sc.cycles.blur_glossy = 0.6
sc.cycles.sample_clamp_indirect = 6
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.view_settings.view_transform = 'Khronos PBR Neutral'
sc.view_settings.exposure = 0.12

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x/12.92) if x<=0.04045 else ((x+0.055)/1.055)**2.4) for x in c)

def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for k,v in kw.items():
        k = k.replace('_',' ')
        for inp in b.inputs:
            if inp.name.lower()==k.lower(): inp.default_value = v; break
    return m

glass = mat('glass', base_color=(1,1,1,1), roughness=0.0, ior=1.5, transmission_weight=1.0)
steel = mat('steel', base_color=(*srgb('#C9C7C1'),1), metallic=1.0, roughness=0.24)
black = mat('black', base_color=(*srgb('#1B1A18'),1), roughness=0.32)
paper = mat('paper', base_color=(*srgb('#FBF9F3'),1), roughness=0.9)
wood  = mat('wood',  base_color=(*srgb('#2A211B'),1), roughness=0.45)
stone = mat('stone', base_color=(*srgb('#E2E0DB'),1), roughness=0.8)

LIQ = { # colour of the juice as seen through the full depth of the bottle
 'citrus':'#EED04A','fresh':'#93CDB9','aromatic':'#A7B957','floral':'#EFA3AD','spicy':'#D65A22','sweet':'#E9AC48',
 'amber':'#C87A1C','woody':'#94602F','leather':'#6B3119','atelier':'#F0E7CC'}
DEPTH = {'edp':.53,'edt':.80,'parfum':.64,'edc':.58,'vial':.98,'atelier':1.05}
def liquid(fam, shape):
    T=[max(0.004,c) for c in srgb(LIQ[fam])]; sig=[-0.74*math.log(t)/DEPTH[shape] for t in T]; d=max(sig)
    m = bpy.data.materials.new('liq_'+fam); m.use_nodes=True; nt=m.node_tree
    b=nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(1,1,1,1); b.inputs['Roughness'].default_value=0
    b.inputs['IOR'].default_value=1.36; b.inputs['Transmission Weight'].default_value=1
    v=nt.nodes.new('ShaderNodeVolumeAbsorption'); v.inputs['Color'].default_value=(*[1-x/d for x in sig],1); v.inputs['Density'].default_value=d
    nt.links.new(v.outputs['Volume'], nt.nodes['Material Output'].inputs['Volume'])
    return m

def rounded_rect(hx, hy, r, seg=10):
    r=min(r,hx-1e-4,hy-1e-4); pts=[]
    for cx,cy,a0 in ((hx-r,hy-r,0),(-hx+r,hy-r,90),(-hx+r,-hy+r,180),(hx-r,-hy+r,270)):
        for i in range(seg+1):
            t=math.radians(a0+90*i/seg); pts.append((cx+r*math.cos(t), cy+r*math.sin(t)))
    return pts

def loft(name, rings, material, cap=True):
    """rings: list of (z, hx, hy, r) from bottom to top → smooth lofted solid."""
    me=bpy.data.meshes.new(name); vs=[]; fs=[]; n=None
    for z,hx,hy,r in rings:
        p=rounded_rect(hx,hy,r); n=len(p); vs+= [(x,y,z) for x,y in p]
    for k in range(len(rings)-1):
        for i in range(n):
            j=(i+1)%n; fs.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i))
    if cap:
        fs.append(tuple(reversed(range(n)))); fs.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    me.from_pydata(vs,[],fs); me.validate(); me.update()
    for p in me.polygons: p.use_smooth = len(p.vertices)==4
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); me.materials.append(material)
    return o

def edge(z0,z1,hx,hy,r,b, top=True, bottom=True, steps=6):
    """box with eased top/bottom edges of radius b"""
    R=[]
    if bottom:
        for i in range(steps+1):
            t=math.pi/2*i/steps; R.append((z0+b-b*math.cos(t), hx-b+b*math.sin(t), hy-b+b*math.sin(t), r))
    else: R.append((z0,hx,hy,r))
    if top:
        for i in range(steps+1):
            t=math.pi/2*i/steps; R.append((z1-b+b*math.sin(t), hx-b+b*math.cos(t), hy-b+b*math.cos(t), r))
    else: R.append((z1,hx,hy,r))
    return R

def shoulder(z0,z1,hx,hy,r,nx,steps=10,pw=1.0):
    """quarter-ellipse from body half-extents to round neck radius nx"""
    R=[]
    for i in range(1,steps+1):
        t=math.pi/2*i/steps; k=1-math.cos(t); s=math.sin(t)
        x=nx+(hx-nx)*math.cos(t)**pw; y=nx+(hy-nx)*math.cos(t)**pw
        R.append((z0+(z1-z0)*s, x, y, min(x,y)*0.999 if i==steps else r+(min(x,y)-r)*(i/steps)))
    return R

def flat_label(cx,cz,w,h,y):
    o=loft('label',[(0,w/2,h/2,0.035),(0.006,w/2,h/2,0.035)],paper); o.rotation_euler=(math.pi/2,0,0); o.location=(cx,y,cz); return o
def curved_label(cz,w,h,rad):
    me=bpy.data.meshes.new('label'); vs=[];fs=[]; n=40; ang=w/rad
    for i in range(n+1):
        t=-ang/2+ang*i/n
        for z in (cz-h/2,cz+h/2): vs.append((rad*math.sin(t),-rad*math.cos(t),z))
    for i in range(n): fs.append((2*i,2*i+2,2*i+3,2*i+1))
    me.from_pydata(vs,[],fs); me.update()
    for p in me.polygons:p.use_smooth=True
    me.materials.append(paper); o=bpy.data.objects.new('label',me); sc.collection.objects.link(o); return o

# each builder returns the label rect in world space (x0,x1,z0,z1)
def neck_and_collar(z,r=0.17,h=0.12):
    loft('neck',edge(z-0.02,z+h,r,r,r*0.999,0.01),glass); loft('collar',edge(z+0.03,z+h+0.02,r+0.035,r+0.035,r+0.034,0.015),steel); return z+h+0.02
def edp(m):   # heavy slab, black cube cap
    hx,hy,z1=0.80,0.34,1.72; w=0.075; fl=0.17
    loft('glass',edge(0,z1,hx,hy,0.09,0.045),glass)
    loft('liq',edge(fl,1.44,hx-w,hy-w,0.05,0.02),m)
    loft('air',edge(1.4405,z1-0.10,hx-w,hy-w,0.05,0.02),glass_inner)
    t=neck_and_collar(z1,0.19,0.07); loft('cap',edge(t,t+0.52,0.30,0.30,0.035,0.02),black)
    flat_label(0,0.86,0.86,0.74,-hy-0.001); return (-.43,.43,.49,1.23)
def edt(m):   # tall slim cylinder, steel cap
    R=0.50; z1=2.05
    loft('glass',edge(0,z1-0.22,R,R,R*.999,0.05,top=False)+shoulder(z1-0.22,z1,R,R,R*.999,0.19),glass)
    i=R-0.06; loft('liq',edge(0.13,1.66,i,i,i*.999,0.03),m)
    loft('air',edge(1.6605,z1-0.24,i,i,i*.999,0.02,top=False)+shoulder(z1-0.24,z1-0.06,i,i,i*.999,0.15),glass_inner)
    t=neck_and_collar(z1,0.18,0.06); loft('cap',edge(t,t+0.56,0.235,0.235,0.2349,0.02),steel)
    curved_label(1.0,0.74,0.80,R+0.003); x=(R+.003)*math.sin(.37/(R+.003)); return (-x,x,.60,1.40)
def parfum(m):  # squat flacon, ground-glass block stopper
    hx,hy,z1=0.86,0.42,1.06; w=0.10
    loft('glass',edge(0,z1-0.30,hx,hy,0.16,0.05,top=False)+shoulder(z1-0.30,z1,hx,hy,0.16,0.20),glass)
    loft('liq',edge(0.20,0.80,hx-w,hy-w,0.10,0.03),m)
    loft('neck',edge(z1-0.03,z1+0.14,0.20,0.20,0.1999,0.015),glass); loft('lip',edge(z1+0.12,z1+0.19,0.27,0.27,0.2699,0.03),glass)
    loft('stop',edge(z1+0.19,z1+0.26,0.13,0.13,0.1299,0.01)+edge(z1+0.26,z1+0.80,0.36,0.17,0.06,0.05),glass)
    flat_label(0,0.47,0.86,0.44,-hy-0.001); return (-.43,.43,.25,.69)
def edc(m):   # tall splash flask, black ball stopper
    hx,hy,z1=0.62,0.36,1.86; w=0.07
    loft('glass',edge(0,z1-0.55,hx,hy,0.30,0.06,top=False)+shoulder(z1-0.55,z1,hx,hy,0.30,0.155,14),glass)
    loft('liq',edge(0.15,1.24,hx-w,hy-w,0.24,0.03),m)
    loft('neck',edge(z1-0.03,z1+0.30,0.155,0.155,0.1549,0.012),glass); loft('lip',edge(z1+0.27,z1+0.33,0.205,0.205,0.2049,0.02),glass)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=0.27,location=(0,0,z1+0.55)); o=bpy.context.object; o.data.materials.append(wood); bpy.ops.object.shade_smooth()
    flat_label(0,0.74,0.70,0.80,-hy-0.001); return (-.35,.35,.34,1.14)
def vial(m):  # concentration not recorded: round-shouldered laboratory bottle, ground stopper
    R=0.60; z1=1.62
    loft('glass',edge(0,z1-0.42,R,R,R*.999,0.06,top=False)+shoulder(z1-0.42,z1,R,R,R*.999,0.20,14),glass)
    i=R-0.055; loft('liq',edge(0.11,1.12,i,i,i*.999,0.04),m)
    loft('neck',edge(z1-0.03,z1+0.22,0.20,0.20,0.1999,0.01),glass); loft('lip',edge(z1+0.19,z1+0.26,0.27,0.27,0.2699,0.03),glass)
    loft('stop',edge(z1+0.10,z1+0.30,0.155,0.155,0.1549,0.01)+edge(z1+0.30,z1+0.50,0.25,0.25,0.2499,0.05),glass)
    curved_label(0.66,0.84,0.72,R+0.003); x=(R+.003)*math.sin(.42/(R+.003)); return (-x,x,.30,1.02)
def atelier(m): # user creations: conical blending flask
    z1=1.70; b=0.80
    prof=[(z1-0.55+ (0.55)*0, 0.30)]
    R=edge(0,0.10,b,b,b*.999,0.05,top=False)
    n=16
    for k in range(1,n+1):
        t=k/n; r=b+(0.19-b)*t; R.append((0.10+(1.34-0.10)*t,r,r,r*.999))
    R+= [(1.40,0.18,0.18,0.1799),(1.72,0.18,0.18,0.1799),(1.76,0.25,0.25,0.2499),(1.80,0.25,0.25,0.2499)]
    loft('glass',R,glass)
    f=lambda z:b+(0.19-b)*(z-0.10)/1.24-0.07
    L=[(0.08,b-0.12,b-0.12,b-0.121),(0.11,f(0.12),f(0.12),f(0.12)*.999)]+[(z,f(z),f(z),f(z)*.999) for z in (0.3,0.5,0.62)]
    loft('liq',L,m)
    loft('stop',edge(1.70,1.80,0.12,0.12,0.1199,0.01)+edge(1.80,2.10,0.16,0.16,0.1599,0.04),black)
    flat_label(0,0.40,0.72,0.42,-0.86); return (-.36,.36,.19,.61)
SHAPES=dict(edp=edp,edt=edt,parfum=parfum,edc=edc,vial=vial,atelier=atelier)
glass_inner = mat('air', base_color=(1,1,1,1), roughness=0.0, ior=1.0/1.5*1.0, transmission_weight=1.0)

# set: plaster cove + north light
def plane(name,verts,m):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],[(0,1,2,3)]); me.materials.append(m); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); return o
def cove():
    n=24; vs=[];fs=[]; prof=[(-9,0)]+[(3.2+2.2*math.sin(math.pi/2*i/n), 2.2-2.2*math.cos(math.pi/2*i/n)) for i in range(n+1)]+[(5.4,14)]
    for y,z in prof: vs+=[(-14,y,z),(14,y,z)]
    for i in range(len(prof)-1): fs.append((2*i,2*i+1,2*i+3,2*i+2))
    me=bpy.data.meshes.new('cove'); me.from_pydata(vs,[],fs); me.materials.append(stone)
    for p in me.polygons:p.use_smooth=True
    o=bpy.data.objects.new('cove',me); sc.collection.objects.link(o)
def area(loc,target,size,power,color=(1,1,1),sy=None,spread=180):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.size=size; l.color=color; l.spread=math.radians(spread)
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); return o
def setup():
    cove()
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(*srgb('#F1F0EC'),1); w.node_tree.nodes['Background'].inputs[1].default_value=0.55
    area((-4.6,-2.6,5.0),(0,0.4,0.9),2.8,400,(1.0,0.992,0.975),4.2)       # window, high left
    area((4.4,-1.0,2.6),(0,0,1.0),1.0,60,(0.96,0.98,1.0),3.4)          # slim strip right: edge highlight
    b=area((-1.2,2.4,2.6),(0,-0.2,0.9),2.4,30,(1,0.995,0.98),1.6); b.visible_camera=False; b.visible_transmission=False   # behind: lights the liquid
    cam=bpy.data.cameras.new('c'); cam.lens=118; cam.sensor_width=36; o=bpy.data.objects.new('c',cam); sc.collection.objects.link(o)
    o.location=(0,-11.2,1.62); o.rotation_euler=(Vector((0,0,1.22))-o.location).to_track_quat('-Z','Y').to_euler(); sc.camera=o
def clear():
    for o in list(sc.objects):
        if o.name.split('.')[0] in ('glass','liq','air','neck','collar','cap','lip','stop','label','Sphere'): bpy.data.objects.remove(o,do_unlink=True)

setup(); rects={}
sc.render.image_settings.file_format='PNG'
fams=[f for f in LIQ if f!='atelier'] if FAM=='all' else FAM.split(',')
if FAM=='plate':
    sc.render.filepath=os.path.join(OUT,'plate.png'); bpy.ops.render.render(write_still=True)
else:
    for s in (list(SHAPES) if SH=='all' else SH.split(',')):
        for f in fams:
            clear(); x0,x1,z0,z1=SHAPES[s](liquid(f,s)); bpy.context.view_layer.update()
            yy={'edp':-.34,'parfum':-.42,'edc':-.36,'edt':-.5,'vial':-.6,'atelier':-.86}[s]
            p=[world_to_camera_view(sc,sc.camera,Vector((x,yy,z))) for x,z in ((x0,z1),(x1,z0))]
            rects[s]=[round(p[0].x*100,2),round((1-p[0].y)*100,2),round((p[1].x-p[0].x)*100,2),round((p[0].y-p[1].y)*100,2)]
            sc.render.filepath=os.path.join(OUT,f'{s}-{f}.png'); bpy.ops.render.render(write_still=True)
    json.dump(rects,open(os.path.join(OUT,'rects.json'),'w'))
print('DONE',rects)
