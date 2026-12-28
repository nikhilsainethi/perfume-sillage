# The landing. A flacon drops into a white room, lands, and its colour runs out across the floor and
# up the wall, around the raised white word "Perfume". Then it turns into the next one, and the next: each
# time the new colour spreads from its foot, and where it passes the old word gives way to a note.
# blender -b -P landing.py -- outdir samples W H "frame,frame|start-end[:step]" wide|tall
import sys, os, math
import numpy as np
here=os.path.dirname(os.path.abspath(__file__)); argv=sys.argv[sys.argv.index('--')+1:]
out,spp,W0,H0,frames,fmt=argv[0],argv[1],int(argv[2]),int(argv[3]),argv[4],argv[5]
src=open(os.path.join(here,'morph.py')).read().split("smooth=lambda t")[0].replace("('b','d')","('b','e')")
sys.argv=['x','--',out,spp,str(W0),str(H0),'1']
fl_=open(os.path.join(here,'flacons.py')).read()
_open=open
class _P:                                       # same models; a longer floor and a tighter bend, so the word has a flat wall
    def __init__(s,t): s.t=t
    def read(s): return s.t
def open(p,*a): return _P(fl_.replace('(-9,0)','(-24,0)').replace('(3.2+2.2*math.sin(math.pi/2*i/n), 2.2-2.2*math.cos(math.pi/2*i/n))','(4.5+.9*math.sin(math.pi/2*i/n), .9-.9*math.cos(math.pi/2*i/n))')) if str(p).endswith('flacons.py') else _open(p,*a)
exec(src); open=_open
sc.view_settings.exposure=.12
INTRO=60; TURN=36; LAND=15                      # frames 1..60 land, then three turns of 36
WALLS=['#EFEDE7','#F8C136','#86AE43','#B5A5EE','#F2705C']  # bare room, then one per bottle
smooth=lambda t:(lambda t:t*t*t*(t*(t*6-15)+10))(max(0,min(1,t)))
lerp=lambda a,b,t:[x+(y-x)*t for x,y in zip(a,b)] if hasattr(a,'__len__') else a+(b-a)*t

# ---- the word: outline traced from a print of it, extruded off the wall
BASE=[None]                                       # every word is printed at one size, so the first one's P gives the baseline
def trace(path,width):
    im=bpy.data.images.load(path); w,h=im.size; px=np.empty(w*h*4,dtype=np.float32); im.pixels.foreach_get(px)
    v=px.reshape(h,w,4)[:,:,0]; v=1-v                      # rows run bottom to top
    v=(v[:h//2*2,:w//2*2].reshape(h//2,2,w//2,2)).mean((1,3)); h,w=v.shape; L=.5; seg={}
    ins=v>L; cells=np.argwhere(~((ins[:-1,:-1]==ins[1:,:-1])&(ins[:-1,:-1]==ins[:-1,1:])&(ins[:-1,:-1]==ins[1:,1:])))
    def cut(a,b): # crossing on the edge between two grid points, keyed so neighbours agree
        a,b=(a,b) if a<b else (b,a); va,vb=v[a],v[b]; t=(L-va)/(vb-va); return (a,b),(a[1]+(b[1]-a[1])*t,a[0]+(b[0]-a[0])*t)
    pts={}; nxt={}
    for y,x in cells:
        y,x=int(y),int(x); c=[(y,x),(y,x+1),(y+1,x+1),(y+1,x)]; s=[bool(ins[p]) for p in c]; ent=[];ex=[]
        for i in range(4):
            j=(i+1)%4
            if s[i]!=s[j]:
                k,p=cut(c[i],c[j]); pts[k]=p; (ex if s[i] else ent).append((i,k))
        # inside kept on one side: leave by the exit that follows each entry
        for i,k in ent:
            n=min(ex,key=lambda e:(e[0]-i)%4); nxt[n[1]]=k
    loops=[]
    while nxt:
        a=next(iter(nxt)); l=[a]; b=nxt.pop(a)
        while b!=a and b in nxt: l.append(b); b=nxt.pop(b)
        loops.append([pts[k] for k in l])
    def thin(P,e=.35): # Ramer-Douglas-Peucker on an open run
        keep=[0,len(P)-1]; st=[(0,len(P)-1)]
        A=np.array(P)
        while st:
            i,j=st.pop()
            if j-i<2: continue
            d=A[j]-A[i]; n=np.hypot(*d) or 1; q=np.abs((A[i+1:j,0]-A[i,0])*d[1]-(A[i+1:j,1]-A[i,1])*d[0])/n; k=int(q.argmax())
            if q[k]>e: k+=i+1; keep.append(k); st+=[(i,k),(k,j)]
        return [P[k] for k in sorted(keep)]
    loops=[thin(l[:len(l)//2+1])[:-1]+thin(l[len(l)//2:]+l[:1])[:-1] for l in loops if len(l)>20]
    A=np.concatenate([np.array(l) for l in loops]); x0,x1=A[:,0].min(),A[:,0].max(); k=width/(x1-x0); xm=(x0+x1)/2
    if BASE[0] is None: BASE[0]=min(np.array(l)[:,1].min() for l in loops if np.array(l)[:,0].max()<x0+(x1-x0)*.2)
    return [[((x-xm)*k,(y-BASE[0])*k) for x,y in l] for l in loops]
TALL=fmt=='tall'
word_w,word_z,BIG=(5.2,4.62,1.5) if TALL else (9.0,2.29,1.15)
root.scale=(BIG,)*3; va.inputs['Density'].default_value=D/BIG
words=[]
for w_ in range(4):
    cu=bpy.data.curves.new(f'word{w_}','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=.10; cu.bevel_depth=.014; cu.bevel_resolution=2
    for l in trace(os.path.join(here,'labels',f'word{w_}.png'),word_w):
        sp=cu.splines.new('POLY'); sp.points.add(len(l)-1); sp.use_cyclic_u=True
        for p,(x,y) in zip(sp.points,l): p.co=(x,y,0,1)
    cu.materials.append(mat(f'plaster{w_}',base_color=(*srgb('#FCFBF7'),1),roughness=.85))
    wo=bpy.data.objects.new(f'word{w_}',cu); sc.collection.objects.link(wo); wo.rotation_euler=(Hf,0,0); wo.location=(0,5.4-.08-.014*(w_%2),word_z); words.append(wo)

# ---- the room: two paints and a front that runs outwards from the bottle's foot
def front(nt):                                    # 1 where the new colour has arrived, 0 where it has not
    N=lambda t,**k:(lambda n:[setattr(n,a,v) for a,v in k.items()] and n or n)(nt.nodes.new(t))
    geo=N('ShaderNodeNewGeometry'); ln=N('ShaderNodeVectorMath',operation='LENGTH'); nt.links.new(geo.outputs['Position'],ln.inputs[0])
    no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.55; no.inputs['Detail'].default_value=3; no.inputs['Roughness'].default_value=.45; nt.links.new(geo.outputs['Position'],no.inputs['Vector'])
    wob=N('ShaderNodeMath',operation='MULTIPLY_ADD'); wob.inputs[1].default_value=3.4; wob.inputs[2].default_value=-1.7; nt.links.new(no.outputs[0],wob.inputs[0])
    ds=N('ShaderNodeMath',operation='ADD'); nt.links.new(ln.outputs['Value'],ds.inputs[0]); nt.links.new(wob.outputs[0],ds.inputs[1])
    sb=N('ShaderNodeMath',operation='SUBTRACT'); sb.name='Front'; nt.links.new(ds.outputs[0],sb.inputs[1])
    mr=N('ShaderNodeMapRange'); mr.interpolation_type='SMOOTHSTEP'; mr.inputs['From Min'].default_value=0; mr.inputs['From Max'].default_value=.9; nt.links.new(sb.outputs[0],mr.inputs['Value'])
    return sb.inputs[0],mr.outputs['Result']
nt=stone.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.78
R0,mask=front(nt); RS=[R0]
mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mc_=[i for i in mx.inputs if i.type=='RGBA']; nt.links.new(mask,mx.inputs[0]); nt.links.new([o for o in mx.outputs if o.type=='RGBA'][0],b.inputs['Base Color'])
SHOW=[]                                          # per word: is it there ahead of the front, is it there behind it
for w_ in range(4):
    nt=bpy.data.materials[f'plaster{w_}'].node_tree; r_,mask=front(nt); RS.append(r_)
    mf=nt.nodes.new('ShaderNodeMix'); mf.data_type='FLOAT'; vi=[i for i in mf.inputs if i.type=='VALUE']; nt.links.new(mask,vi[0]); nt.links.new([o for o in mf.outputs if o.type=='VALUE'][0],nt.nodes['Principled BSDF'].inputs['Alpha']); SHOW.append((vi[1],vi[2]))

# ---- keys
FINAL=INTRO+3*TURN
def pose(f,i,t):
    A,B=S[i],S[min(3,i+1)]; root.rotation_euler.z=-math.pi*(i+smooth(t))
    e=smooth((t-.06)/.88); c=smooth((t-.12)/.76)
    for o in objs.values():
        for k in range(1,4):
            kb=o.data.shape_keys.key_blocks[str(k)]; kb.value=(1-e if k==i else 0)+(e if k==i+1 else 0); kb.keyframe_insert('value',frame=f)
    thin=lambda s:[v*(.62 if s['col']=='spicy' else 1) for v in sig(s)]           # orange juice goes brown in front of violet
    s_=lerp(thin(A),thin(B),c); va.inputs['Color'].default_value=(*[1-x/D for x in s_],1); va.inputs['Color'].keyframe_insert('default_value',frame=f)
    for m,k in ((capm,'cap'),(ringm,'rg')):
        a_,b_=M[A[k][-1]],M[B[k][-1]]; n=m.node_tree.nodes['Principled BSDF']
        for nm,v in zip(('Base Color','Metallic','Roughness','Transmission Weight'),(lerp(a_[0],b_[0],e),lerp(a_[1],b_[1],e),lerp(a_[2],b_[2],e),lerp(a_[3],b_[3],e))): n.inputs[nm].default_value=v; n.inputs[nm].keyframe_insert('default_value',frame=f)
    turn=i+smooth(t); c1=math.cos(math.pi*turn)
    for x,on in ((V1,c1>0),(V2,c1<0)): x.default_value=1.0 if on else 0.0; x.keyframe_insert('default_value',frame=f)
    for sock,on in ((F1,1 if turn>=1 else 0),(F2,1 if turn>=2 else 0)):
        for x in sock: x.default_value=on; x.keyframe_insert('default_value',frame=f)
def paint(f,a,b_,r):
    for w_,(ahead,behind) in enumerate(SHOW):
        for s_,on in ((ahead,w_==max(0,a-1)),(behind,w_==b_-1)): s_.default_value=1.0 if on else 0.0; s_.keyframe_insert('default_value',frame=f)
    for s_,h in ((mc_[0],WALLS[a]),(mc_[1],WALLS[b_])): s_.default_value=(*srgb(h),1); s_.keyframe_insert('default_value',frame=f)
    for w_,wo in enumerate(words): wo.hide_render=not (w_==max(0,a-1) or w_==b_-1); wo.keyframe_insert('hide_render',frame=f)   # never two in the same place
    for R in RS: R.default_value=r; R.keyframe_insert('default_value',frame=f)
FAR=13.5; DROP=10 if TALL else 6.4
for f in range(0,FINAL+2):
    if f<=INTRO:
        pose(f,0,0); u=f-LAND; z=ty=lift=0
        if u<0: z=DROP*(1-(f/LAND)**2); ty=math.radians(7)*(1-(f/LAND))
        else:
            if u<8: z=.13*4*(u/8)*(1-u/8)
            ty=math.radians(3.2)*math.exp(-u/7)*math.sin(u*.62)*(1 if u>0 else 0)
            lift=.20*math.exp(-u/6)*abs(math.sin(u*.42)) if u<30 else 0
        root.location.z=max(0,z)+abs(math.sin(ty))*.8*BIG*(1 if u>=0 else 0); root.rotation_euler.y=ty
        objs['cap'].location.z=lift
        k=max(0,min(1,(u-1)/36)); paint(f,0,1,-2.2+(FAR+2.2)*(1-(1-k)**1.9))
    else:
        q=f-INTRO; i=min(2,(q-1)//TURN); t=(q-i*TURN)/TURN; pose(f,i,t); root.location.z=0; root.rotation_euler.y=0
        objs['cap'].location.z=.16*math.sin(math.pi*smooth((t-.04)/.92))**2
        k=max(0,min(1,(t-.16)/.78)); paint(f,i+1 if t<1 else i+2,i+2,-2.2+(FAR+2.2)*(k**1.15))
    root.keyframe_insert('location',frame=f); root.keyframe_insert('rotation_euler',frame=f); objs['cap'].keyframe_insert('location',frame=f)
def fcs(a):
    for l in a.layers:
        for st in l.strips:
            for cb in st.channelbags: yield from cb.fcurves
held={m.node_tree.animation_data.action.name for m in bpy.data.materials if m.name.startswith(('front','back','plaster','stone')) and m.node_tree.animation_data}
for a in bpy.data.actions:
    for fc in fcs(a):
        # switches flip between frames; everything else glides
        hold=fc.data_path=='hide_render' or a.name in held and 'nodes["Front"]' not in fc.data_path
        for k in fc.keyframe_points: k.interpolation='CONSTANT' if hold else 'LINEAR'

# ---- light: the window, plus an even wash so the wall carries its colour to the corners
area((0,-5.5,7.5),(0,5.4,3.0),7.0,520,(1,.995,.985),3.0)
if TALL: area((0,-14.5,9),(0,-8.2,0),9.0,900,(1,.995,.985),5.0)   # the copy stands on this floor
cam.data.lens=85; cam.data.sensor_fit='HORIZONTAL'
dd,cz,cam.data.shift_x,cam.data.shift_y=(15.1,1.75,0,-.094) if TALL else (18.7,1.94,.085,0)
cam.location=(0,-dd,cz); cam.rotation_euler=(Hf,0,0)
for wo in words: wo.location.x=0 if TALL else .085*36/85*(dd+5.4)
sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.45; sc.render.use_persistent_data=True
try: sc.cycles.denoising_use_gpu=True
except Exception: pass
c=sc.cycles; c.use_adaptive_sampling=True; c.adaptive_threshold=float(os.environ.get('NOISE','.04')); c.adaptive_min_samples=6
c.diffuse_bounces=3; c.glossy_bounces=4; c.max_bounces=12; c.transmission_bounces=10   # a bright room of plain walls settles quickly
os.makedirs(out,exist_ok=True)
if '-' in frames: a_,z_=frames.split(':')[0].split('-'); fl=range(int(a_),int(z_)+1,int(frames.split(':')[1]) if ':' in frames else 1)
else: fl=map(int,frames.split(','))
for f in fl: sc.frame_set(f); sc.render.filepath=os.path.join(out,f'l{f:03d}.png'); import time; t0=time.time(); bpy.ops.render.render(write_still=True); print('T',f,round(time.time()-t0,1),flush=True)
print('DONE')
