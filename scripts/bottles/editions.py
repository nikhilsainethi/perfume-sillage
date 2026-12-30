"""The four original Sillage bottles. Blender 5 + Cycles, output RGBA for the web.
blender -b -P scripts/bottles/editions.py -- WORKDIR amber 820 24 -12,0,12
Angles are real turns around the bottle's local axis. Glass and fluid are separate
closed volumes. The free surface of the perfume stays level through the turn.
"""
import bpy
import math as m
import os
import sys
import time
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view

base, family, size, samples, angles = sys.argv[sys.argv.index('--')+1:]
base = os.path.abspath(base)
size = int(size)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
cycles = sc.cycles
prefs = bpy.context.preferences.addons['cycles'].preferences
if sys.platform == 'darwin':
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == 'METAL'
    cycles.device = 'GPU'
cycles.samples = int(samples)
cycles.use_adaptive_sampling = True
cycles.adaptive_min_samples = 8
cycles.adaptive_threshold = .035
cycles.use_denoising = True
cycles.max_bounces = 16
cycles.transmission_bounces = 14
cycles.glossy_bounces = 6
cycles.diffuse_bounces = 2
cycles.blur_glossy = .28
cycles.sample_clamp_indirect = 16
sc.render.use_persistent_data = True
sc.render.resolution_x = round(size * .80)
sc.render.resolution_y = size
sc.render.resolution_percentage = 100
sc.render.film_transparent = True
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.file_format = 'PNG'
sc.view_settings.view_transform = 'Khronos PBR Neutral'
sc.view_settings.exposure = -.25
pi = m.pi
sin, cos = m.sin, m.cos
# half dimensions, corner radius, shoulder, body height, number of ribs, juice, metal and backlight
hx, hy, rad, shoulder, body, ribs, tint, trim, soft, lean = {
    'amber': (.99,.495,.19,.18,2.29,60,'b3660e','ecbc6c','ffbc60',13),
    'fresh': (.795,.62,.42,.32,2.39,44,'60c3e8','d3e0e2','75d9ed',-11),
    'floral':(1.07,.52,.42,.38,2.10,50,'f47789','f9bd90','ffa098',12),
    'woody': (.92,.48,.11,.11,2.40,34,'763e22','db9458','f3b681',-12),
}[family]

def color(rgb):
    comps = [int(rgb[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v < .04045 else ((v+.055)/1.055)**2.4 for v in comps)

def material(name, rgb, rough=.1, metal=0, transmission=0, ior=1.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    for slot, value in [('Base Color',(*color(rgb),1)),('Roughness',rough),('Metallic',metal),('Transmission Weight',transmission),('IOR',ior)]:
        bsdf.inputs[slot].default_value = value
    return mat

def attach(name, data):
    obj = bpy.data.objects.new(name,data)
    sc.collection.objects.link(obj)
    return obj

bottle = attach('turntable',None)
glass = material('crystal','ffffff',.008,transmission=1,ior=1.52)
air = material('head space','ffffff',.005,transmission=1,ior=1/1.52)
gold = material('polished brass',trim,.155,1)
satin = material('satin trim',trim,.25,.86)
dark = material('onyx','120f0e',.18,.26)
dark.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .55
dark.node_tree.nodes['Principled BSDF'].inputs['Coat Roughness'].default_value = .085
perfume = material('perfume','ffffff',.008,transmission=1,ior=1.355/1.52)
tree = perfume.node_tree
v = tree.nodes.new('ShaderNodeVolumeAbsorption')
attenuation = [-m.log(max(.006,t))/(2*hy-.14) for t in color(tint)]
density = max(attenuation)
v.inputs['Color'].default_value = (*[1-s/density for s in attenuation],1)
v.inputs['Density'].default_value = density
tree.links.new(v.outputs['Volume'],tree.nodes['Material Output'].inputs['Volume'])

def mesh(name,vertices,faces,mat,parent=bottle):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.update()
    data.materials.append(mat)
    obj = attach(name,data)
    obj.parent = parent
    return obj

def perimeter(w,d,r,n,depth,flutes):
    # Walk the straight portions and quarter circles at constant arc length.
    r = min(r,w,d)
    a, b, c = w-r,d-r,pi*r/2
    side = a+b+c
    for j in range(n):
        j4 = j*4/n
        k = int(j4)
        s = (j4-k)*side
        if k%2: s = side-s
        if s<=b:
            x,y,normal = w,s,0
        elif s>=b+c:
            x,y,normal = side-s,d,pi/2
        else:
            normal = (s-b)/r
            x,y = a+cos(normal)*r,b+sin(normal)*r
        groove = depth*(.5+.5*cos(2*pi*flutes*j/n))
        x -= groove*cos(normal)
        y -= groove*sin(normal)
        yield (-x if k in (1,2) else x),(-y if k in (2,3) else y)

def loft(name,rings,mat,n=128,flutes=0):
    vertices,faces = [],[]
    for z,w,d,r,depth in rings:
        vertices.extend((x,y,z) for x,y in perimeter(w,d,r,n,depth,flutes))
    for start in range(0,len(vertices)-n,n):
        for j in range(n):
            i = start+j
            nxt = start+(j+1)%n
            faces.append((i,nxt,nxt+n,i+n))
    faces.extend((tuple(reversed(range(n))),tuple(range(len(vertices)-n,len(vertices)))))
    obj = mesh(name,vertices,faces,mat)
    for p in obj.data.polygons: p.use_smooth = len(p.vertices)==4
    return obj

def profile(z0,z1,w,d,r,bevel_top,bevel_base,depth=0):
    rings = []
    for i in range(10):
        t = pi/2*i/9
        off = bevel_base*(1-sin(t))
        rings.append((z0+bevel_base*(1-cos(t)),w-off,d-off,max(.004,r-off*.6),depth*sin(t)**2))
    for i in range(16):
        t = pi/2*i/15
        off = min(bevel_top,d*.90)*(1-cos(t))
        rings.append((z1-bevel_top*(1-sin(t)), w-off, d-off, max(.004,r-off*.6),depth*cos(t)**2))
    return rings

def turned(name,z0,z1,r,bevel,mat,depth=0,count=0):
    return loft(name,profile(z0,z1,r,r,r,bevel,bevel,depth),mat,max(96,count*10),count)

loft('fluted crystal',profile(0,body,hx,hy,rad,shoulder,.102,.015),glass,ribs*12,ribs)
wall=.091
wi,di,ri = hx-wall,hy-wall,rad*.94
# Body of the liquid and a curved meniscus. Store the last rings to tip only the surface.
level = body - shoulder - .06 - m.tan(m.radians(abs(lean))) * m.hypot(wi, di)
fill = profile(.192,level,wi,di,ri,.014,.124)
potion = loft('eau de parfum',fill,perfume)
gap = profile(level+.0008,body-.083,wi,di,ri,max(.025,shoulder-.046),.014)
head = loft('air',gap,air)
# The small golden mechanism inside the clear neck.
turned('shoulder',body-.034,body+.127,.274,.035,glass)
turned('stem',body-.083,body+.30,.14,.011,satin)
turned('thread',body+.028,body+.08,.283,.009,gold)
turned('collar',body+.087,body+.28,.314,.021,gold)
turned('seal',body+.119,body+.24,.319,.006,satin,.006,100)
turned('rim',body+.25,body+.29,.326,.01,gold)
turned('gasket',body+.287,body+.321,.29,.011,dark)
basecap=body+.313
before_cap=set(bottle.children)
if family == 'floral':
    # A round faceted crystal stopper.
    rose = material('rose crystal','ffadba',.016,transmission=1,ior=1.52)
    loft('rose stopper',[(basecap+.48+.49*sin(i*pi/36),.575*cos(i*pi/36),.575*cos(i*pi/36),.575*cos(i*pi/36),.009*cos(i*pi/36)) for i in range(-17,18)],rose,440,40)
    turned('plug',basecap-.02,basecap+.23,.181,.054,gold)
elif family == 'fresh':
    turned('cap',basecap,basecap+.555,.453,.066,satin)
    turned('foot',basecap+.038,basecap+.09,.458,.01,gold)
    turned('cap insert',basecap+.105,basecap+.496,.459,.02,gold,.014,96)
elif family == 'woody':
    oak = material('smoked oak','331915',.34)
    nt=oak.node_tree
    grain=nt.nodes.new('ShaderNodeTexWave')
    grain.bands_direction='Z'
    for key,value in [('Scale',9.),('Distortion',13.),('Detail',6.),('Detail Scale',1.8)]:
        grain.inputs[key].default_value=value
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    for stop, dye in zip(ramp.color_ramp.elements,('2d160b','573124')):
        stop.color=(*color(dye),1)
    nt.links.new(grain.outputs['Fac'],ramp.inputs[0])
    nt.links.new(ramp.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
    loft('dark stopper',profile(basecap,basecap+.554,.512,.36,.08,.041,.035),oak)
    loft('inlay',profile(basecap+.035,basecap+.066,.515,.363,.081,.006,.006),gold)
else:
    turned('black lacquer',basecap,basecap+.644,.534,.058,dark)
    turned('brass seam',basecap+.041,basecap+.078,.537,.008,gold)
    turned('brass seam',basecap+.095,basecap+.107,.536,.004,gold)
    turned('coin',basecap+.63,basecap+.651,.374,.006,gold)
    turned('medallion',basecap+.648,basecap+.653,.348,.002,dark)

cap=set(bottle.children)-before_cap
paper = material('ivory paper','ffffff',.73)
nt = paper.node_tree
image = nt.nodes.new('ShaderNodeTexImage')
image.image = bpy.data.images.load(os.path.join(base,'labels',family+'.png'))
nt.links.new(image.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
noise = nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=230
noise.inputs['Detail'].default_value=3
bump=nt.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value=.33
bump.inputs['Distance'].default_value=.008
nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'],nt.nodes['Principled BSDF'].inputs['Normal'])
label_w=min(hx*.66,.64)
label_h=label_w*112/144
label_z=(body-shoulder+.22)/2 + (-.04 if family=='floral' else .018)
def tag(factor,offset,mat,name):
    # Wrap to the contour only where the bottle face turns towards the sides.
    verts,faces,uv=[],[],[]
    for j in range(81):
        x=(j/40-1)*label_w*factor
        wall_y=hy-rad+m.sqrt(max(.001,rad**2-max(0,abs(x)-(hx-rad))**2))
        for k in [0,1]:
            verts.append((x,-wall_y-offset,label_z+(2*k-1)*label_h*factor))
            uv.append((j/80,k))
        if j>0: faces.append((2*j-2,2*j,2*j+1,2*j-1))
    obj=mesh(name,verts,faces,mat)
    tex=obj.data.uv_layers.new(name='stock')
    for loop in obj.data.loops: tex.data[loop.index].uv=uv[loop.vertex_index]
    return obj

edge=tag(1.029,.0035,gold,'gold leaf')
edge.modifiers.new('thickness','SOLIDIFY').thickness=.014
tag(1,.005,paper,'engraved paper')

def point(obj,origin,target=(0,0,1.4)):
    obj.location=origin
    obj.rotation_euler=(Vector(target)-Vector(origin)).to_track_quat('-Z','Y').to_euler()

def softbox(loc,w,h,power,hexcolor):
    light=bpy.data.lights.new('light','AREA')
    light.shape='RECTANGLE'
    light.size,light.size_y=w,h
    light.energy=power
    light.color=color(hexcolor)
    obj=attach('softbox',light)
    point(obj,loc)
    return obj

world=bpy.data.worlds.new('studio')
world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(*color('352619'),1)
sc.world=world
softbox((-3.5,-4.2,5.9),2.1,3.8,286,'fff1dd')
softbox((2.4,-3.5,2.5),.38,4.8,33,'fff6ed')
softbox((-3.2,-1.8,2.6),.20,5.6,82,'ffeace')
softbox((-1.5,1.9,3.8),1.55,3.85,152,soft)
softbox((3.2,1.1,2.0),.58,4.5,180,'fff5dd')
softbox((.7,.1,6.2),1.5,1.3,50,'fffbea')
softbox((-.6,-.1,-3),2,1.6,16,soft)
# A pair of luminous cards, seen only in reflection and through the glass.
def reflector(loc,w,h,rgb,power):
    mat=material('reflector',rgb)
    bs=mat.node_tree.nodes['Principled BSDF']
    bs.inputs['Emission Color'].default_value=(*color(rgb),1)
    bs.inputs['Emission Strength'].default_value=power
    card=mesh('scrim',[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)],mat,None)
    point(card,loc)
    card.visible_camera=False
    card.visible_shadow=False
    card.visible_diffuse=False

reflector((.3,2.3,1.45),1.88,4.8,'fff4d4',.23)
reflector((2.44,2.14,1.2),1,4.6,soft,1.0)
reflector((-2,2.10,1.0),.8,4.2,soft,.27)
cam=attach('camera',bpy.data.cameras.new('lens'))
cam.data.sensor_fit='VERTICAL'
cam.data.sensor_height=36
cam.data.lens=108
sc.camera=cam
pivot=Vector((0,0,1.63))
point(cam,(0,-12.32,2.6),pivot)
os.makedirs(os.path.join(base,'objects'),exist_ok=True)
fluid=[]
for obj, rings in [(potion, fill),(head,gap)]:
    for v in obj.data.vertices:
        if abs(v.co.z-level)<.022:
            fluid.append((v,v.co.copy()))
operation = angles == 'spray'
if operation:
    for obj in cap: obj.hide_render=True
    turned('stroke',basecap-.025,basecap+.167,.072,.011,gold)
    turned('socket',basecap-.023,basecap+.028,.17,.009,satin)
    turned('socket lip',basecap+.018,basecap+.04,.174,.005,gold)
    before_pump=set(bottle.children)
    turned('actuator',basecap+.109,basecap+.406,.214,.02,satin)
    turned('crown',basecap+.388,basecap+.417,.206,.01,gold)
    turned('crown ridge',basecap+.135,basecap+.15,.217,.004,gold)
    for name,radius,y,mat in [('inset',.076,.19,dark),('nozzle',.059,.206,gold),('aperture',.024,.218,dark)]:
        jet=turned(name,0,.02,radius,.003,mat)
        jet.rotation_euler=(pi/2,0,0)
        jet.location=(0,-y,basecap+.267)
    pump=set(bottle.children)-before_pump
    shell=set(bottle.children)-pump-cap
    angles='-14'

for angle in angles.split(','):
    start=time.monotonic()
    # Roll the body in the plane of the lens and turn it about its own axis.
    roll=Matrix.Rotation(m.radians(lean),3,'Y')
    spin=Matrix.Rotation(m.radians(float(angle)),3,'Z')
    matrix=roll@spin
    bottle.rotation_euler=matrix.to_euler()
    bottle.location=pivot-matrix@pivot
    for vert,rest in fluid:
        vert.co.z=rest.z-(matrix[2][0]*rest.x+matrix[2][1]*rest.y)/matrix[2][2]
    potion.data.update()
    head.data.update()
    if operation:
        import json
        bpy.context.view_layer.update()
        def project(local):
            p=world_to_camera_view(sc,cam,bottle.matrix_world @ Vector(local))
            return [round(p.x,6),round(1-p.y,6)]
        port=project((0,-.24,basecap+.267))
        pressed=project((0,-.24,basecap+.207))
        stroke=[round(b-a,6) for a,b in zip(port,pressed)]
        with open(os.path.join(base,family+'-jet.json'),'w') as output:
            json.dump(dict(port=port,stroke=stroke,lean=lean),output)
        # Same camera and lighting for all layers. During the press only
        # the actuator moves, perpendicular to the top of the bottle.
        for key,parts in [('open',shell),('pump',pump),('cap',cap)]:
            for obj in bottle.children: obj.hide_render=obj not in parts
            sc.render.filepath=os.path.join(base,'objects',family+'_'+key+'.png')
            bpy.ops.render.render(write_still=True)
    else:
        sc.render.filepath=os.path.join(base,'objects',family+'_'+angle+'.png')
        bpy.ops.render.render(write_still=True)
    print('RENDER',family,angle,round(time.monotonic()-start,2),flush=True)
