"""Studio light plate for the Sillage liquid surface. Model a transparent,
rolling sheet with a raised rim and a few secondary threads. The same light
plate takes a different dye for each family in the browser.
blender -b -P scripts/bottles/tide.py -- /path/to/tide.png 2048 48
"""
import bpy, sys, random, math as m
from mathutils import Vector, noise
from math import sin, cos, exp, pi, sqrt
path, width, samples = sys.argv[sys.argv.index('--')+1:]
random.seed(32)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
if sys.platform=='darwin':
    cp=bpy.context.preferences.addons['cycles'].preferences
    cp.compute_device_type='METAL'
    cp.get_devices()
    for dev in cp.devices: dev.use=dev.type=='METAL'
    sc.cycles.device='GPU'
sc.cycles.samples=int(samples)
sc.cycles.use_denoising=True
sc.cycles.use_adaptive_sampling=True
sc.cycles.adaptive_min_samples=6
sc.cycles.adaptive_threshold=.024
sc.cycles.sample_clamp_indirect=30
sc.cycles.max_bounces=12
sc.cycles.glossy_bounces=6
sc.cycles.transmission_bounces=10
sc.render.resolution_x=int(width)
sc.render.resolution_y=int(width)*9//16
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.view_settings.view_transform='Khronos PBR Neutral'
sc.render.filepath=path

def add(name,data,pos=(0,0,0),target=None):
    o=bpy.data.objects.new(name,data)
    sc.collection.objects.link(o)
    o.location=pos
    if target is not None: o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return o

def mesh(name,V,F,mat):
    data=bpy.data.meshes.new(name)
    data.from_pydata(V,[],F)
    data.update()
    data.materials.append(mat)
    for face in data.polygons: face.use_smooth=True
    return add(name,data)

world=bpy.data.worlds.new('midnight')
world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.004,.004,.004,1)
sc.world=world
cam=add('camera',bpy.data.cameras.new('lens'),(0,-16,0),(0,0,0))
cam.data.lens=36
cam.data.sensor_width=36
cam.data.dof.use_dof=True
cam.data.dof.focus_distance=16.0
cam.data.dof.aperture_fstop=.46
cam.data.dof.aperture_blades=9
sc.camera=cam
glass=bpy.data.materials.new('essence')
glass.use_nodes=True
bs=glass.node_tree.nodes['Principled BSDF']
bs.inputs['Transmission Weight'].default_value=1
bs.inputs['Roughness'].default_value=.022
bs.inputs['IOR'].default_value=1.401
bs.inputs['Base Color'].default_value=(.984,.984,.984,1)

# A continuous luminous cyclorama with long diagonal slats of light.
light=bpy.data.materials.new('shutters')
light.use_nodes=True
nt=light.node_tree
def node(kind): return nt.nodes.new('ShaderNode'+kind)
xyz=node('SeparateXYZ')
nt.links.new(node('NewGeometry').outputs['Position'],xyz.inputs[0])
def calc(op,a,b):
    n=node('Math')
    n.operation=op
    for i,p in enumerate((a,b)):
        if isinstance(p,(int,float)): n.inputs[i].default_value=p
        else: nt.links.new(p,n.inputs[i])
    return n.outputs[0]
def plus(a,b): return calc('ADD',a,b)
def mul(a,b): return calc('MULTIPLY',a,b)
def beam(x0,z0,sx,sz,angle,energy):
    x=plus(xyz.outputs[0],-x0)
    z=plus(xyz.outputs[2],-z0)
    a=mul(plus(mul(x,cos(angle)),mul(z,sin(angle))),1/sx)
    b=mul(plus(mul(z,cos(angle)),mul(x,-sin(angle))),1/sz)
    return mul(energy,calc('POWER',2.71828,mul(-1,plus(mul(a,a),mul(b,b)))))
mask=.010
for shape in [(3,0,10,8,.24,.056),(6,.5,6,4,.86,.21),(4.1,-.1,7.4,1.65,.95,.52),(4.5,-1,3,2.2,.35,.46),(8.5,.2,6,1.2,1.08,.24),(-1,-2.8,8,.8,.66,.092),(-3,-2.7,11,1.2,.80,.065),(-2,2,10,.53,.78,.024),(-4,1.3,7,1.65,.83,.028),(-8,-2.05,7,.73,.93,.039)]:
    mask=plus(mask,beam(*shape))
em=node('Emission')
nt.links.new(mask,em.inputs['Strength'])
nt.links.new(em.outputs[0],nt.nodes['Material Output'].inputs['Surface'])
mesh('silk wall',[(-40,6,-20),(40,6,-20),(40,6,20),(-40,6,20)],[(0,1,2,3)],light)
def strip(origin,w,h,power,angle=0):
    data=bpy.data.lights.new('strip','AREA')
    data.shape='RECTANGLE'
    data.size=w
    data.size_y=h
    data.energy=power
    o=add('strip',data,origin,(2,0,-1))
    o.rotation_euler.rotate_axis('Z',angle)
    o.visible_camera=False
    o.visible_transmission=False
strip((-1,-1,7),8,.45,570,.9)
strip((9,-1,1),2,9,1200,.45)
strip((-8,-1,2),.23,7,560,.27)
strip((5,-4,-7),3.8,1.2,560,.15)
strip((-4,1,-8),9,.41,1350,-.2)
strip((-.9,4,6),5,2,1200,.18)
strip((1.8,-8,3),.21,8,710,.6)
strip((3,3.5,3),5,.28,550,.3)
strip((-1,3.5,6),7,.45,860,-.7)
strip((5,3.2,-2),1.6,.21,860,.18)
strip((1.5,-2,4),2.6,.1,720,.31)
strip((-3,-4,-5),.25,6,380,.48)

def ripple(x,s,k=0):
    return noise.noise(Vector((x,s,k)),noise_basis='PERLIN_NEW')
def crest(t):
    return -2.76 + .27*sin(t*1.19) + .12*sin(2.33*t) + 6.7/(1+exp(-1.1*(t-5.88))) + .16*ripple(1.7*t,0) + 1.02*exp(-.4*(t-1.15)**2)
def surface(t,u):
    twist=sin(t*1.11+.8)
    w=.6+.34*twist
    y=.32*cos(t)+sin(4.8*u+t*1.05)*.75+u*1.46
    # Curl the lip back on itself.
    y+=.52*exp(-u*4)*sin(10*u+1.2*t)+.12*ripple(t*1.1,3*u)
    z=crest(t)-u*(2.56+w) + .36*sin(6*u+.5*t)*sin(pi*u)
    z+=.28*(1-u)*ripple(1.35*t,4*u)+.076*ripple(3*t,6*u)+.019*ripple(7*t,29*u)
    x=t+.51*u*sin(1.51*t)+.26*sin(7*u+.85*t)*u
    return Vector((x,y,z))
def sheet():
    V,F=[],[]
    n,r=680,84
    for i in range(n+1):
        t=-11+22*i/n
        for j in range(r+1):
            v=surface(t,j/r)
            V.append(v)
            p=i*(r+1)+j
            if i*j>0: F.append((p-r-2,p-1,p,p-r-1))
    obj=mesh('tide',V,F,glass)
    shell=obj.modifiers.new('skin','SOLIDIFY')
    shell.thickness=.135
    shell.offset=0
    polish=obj.modifiers.new('round','SUBSURF')
    polish.render_levels=1

def tube(fn,rad,t0,t1,n=600,sides=14):
    V,F=[],[]
    for i in range(n+1):
        t=t0+(t1-t0)*i/n
        p=fn(t)
        tangent=(fn(t+.002)-fn(t-.002)).normalized()
        v=tangent.cross(Vector((0,1,0))).normalized()
        w=tangent.cross(v)
        for j in range(sides):
            a=j*2*pi/sides
            V.append(p+rad(t)*(v*cos(a)+w*sin(a)))
            if i:
                q=(i-1)*sides+j
                k=(i-1)*sides+(j+1)%sides
                F.append((q,k,k+sides,q+sides))
    mesh('edge',V,F,glass)

def drop(x,y,z,rad,elong,tilt):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3 if rad>.073 else 2,radius=rad,location=(x,y,z))
    obj=bpy.context.object
    obj.scale=(1,1,elong)
    obj.rotation_euler.y=tilt
    obj.data.materials.append(glass)
    for face in obj.data.polygons: face.use_smooth=True
def pool():
    V,F=[],[]
    n,r=540,350
    for i in range(n+1):
        x=i/n*26-13
        for j in range(r+1):
            y=j/r*17-11
            d=sqrt((x-3)**2+(y+.9)**2)
            z=-3.20+.062*sin(7*d+.16*x)*exp(-d*.2)+.064*ripple(.72*x,.82*y,1)+.014*ripple(x,2.2*y)
            V.append((x,y,z))
            p=i*(r+1)+j
            if i*j>0: F.append((p-r-2,p-1,p,p-r-1))
    mesh('pool',V,F,glass)
pool()
sheet()
tube(lambda t:surface(t,0),lambda t:.065+.036*ripple(2*t,0),-11,11)
for start,end,height in [(-7,2.3,.44),(-1.62,5.8,.80),(3.1,10,.7),(3.8,9,.89)]:
    def thread(t):
        k=sin((t-start)/(end-start)*pi)
        return surface(t,.09)+Vector((-.4*k,k*.27,k*(height+.18*sin(t*2))+.06))
    tube(thread,lambda t:.039+.024*sin(t*2.5)+.013*ripple(t*5,0),start,end,220,8)

for i in range(320):
    t=random.uniform(-8.5,8.3)
    if t < -1 and random.random() < .86: continue
    x,y,z=surface(t,0)
    height=random.uniform(.04,1.74)*random.random()**2
    drop(x,y+random.uniform(-1,1),z+height,random.uniform(.008,.060),random.uniform(1,1.8),.56)
for i in range(100):
    t=random.uniform(-.65,8.5)
    drop(t,random.uniform(-4,4),random.uniform(-4.5,4.5),.006+.08*random.random()**4,1+random.uniform(0,.28),.32)
bpy.ops.render.render(write_still=True)
