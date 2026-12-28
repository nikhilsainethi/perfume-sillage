# One flacon that turns half way round and becomes the next perfume, four times, back to the start.
# blender -b -P morph.py -- outdir samples W H "frame,frame|start-end"
import sys, os, math
here=os.path.dirname(os.path.abspath(__file__)); argv=sys.argv[sys.argv.index('--')+1:]
out,spp,W0,H0,fr=argv[0],argv[1],int(argv[2]),int(argv[3]),argv[4]
src=open(os.path.join(here,'flacons.py')).read().split("setup(); rects={}")[0]
sys.argv=['x','--',out,spp,str(W0),'x','x']; exec(src)
sc.render.resolution_x,sc.render.resolution_y=W0,H0; setup(); cam=sc.camera
STEP=36; SEG=10; NP=4*(SEG+1)
S=[ # body, neck, ring (lip or collar), cap, liquid, label — edp, parfum, edt, edc
 dict(hx=.80,hy=.34,r=.09,zs=1.655,zn=1.72,p=.20,nr=.19,nt=1.80, rg=(1.75,1.80,.225,'steel'), cap=(.30,.30,.035,1.80,2.32,.10,'black'), lq=(.075,.17,1.44,.05), lb=(.86,.74,.86,0), col='amber', dep=.53),
 dict(hx=.86,hy=.42,r=.16,zs=.76,zn=1.06,p=1.0,nr=.20,nt=1.24, rg=(1.18,1.25,.27,'glass'), cap=(.36,.17,.06,1.25,1.88,.16,'glass'), lq=(.10,.20,.74,.10), lb=(.86,.44,.47,0), col='aromatic', dep=.64),
 dict(hx=.50,hy=.50,r=.4995,zs=1.83,zn=2.05,p=1.0,nr=.19,nt=2.13, rg=(2.08,2.13,.215,'steel'), cap=(.235,.235,.2349,2.12,2.68,.10,'steel'), lq=(.06,.13,1.66,.43), lb=(.74,.80,1.0,1), col='spicy', dep=.80),
 dict(hx=.62,hy=.36,r=.30,zs=1.31,zn=1.86,p=1.0,nr=.155,nt=2.17, rg=(2.13,2.19,.205,'glass'), cap=(.27,.27,.2699,2.14,2.68,1.0,'wood'), lq=(.07,.15,1.24,.23), lb=(.70,.80,.74,0), col='floral', dep=.58)]
M={'steel':((*srgb('#C9C7C1'),1),1,.24,0),'glass':((1,1,1,1),0,0,1),'black':((*srgb('#1B1A18'),1),0,.32,0),'wood':((*srgb('#2A211B'),1),0,.45,0)}
Hf=math.pi/2
def ring(z,hx,hy,r): return [(x,y,z) for x,y in rounded_rect(max(hx,1e-3),max(hy,1e-3),max(1e-4,min(r,hx*.999,hy*.999)),SEG)]
def pw(v,e): return abs(v)**e*(1 if v>=0 else -1)
def body(s):
    R=[]; b=.05
    for i in range(7): t=Hf*i/6; R.append(ring(b-b*math.cos(t), s['hx']-b+b*math.sin(t), s['hy']-b+b*math.sin(t), s['r']))
    for k in (.34,.67): R.append(ring(b+(s['zs']-b)*k,s['hx'],s['hy'],s['r']))
    for i in range(17):
        t=Hf*i/16; c=pw(math.cos(t) if i<16 else 0,s['p']); z=pw(math.sin(t),s['p'])
        hx=s['nr']+(s['hx']-s['nr'])*c; hy=s['nr']+(s['hy']-s['nr'])*c
        R.append(ring(s['zs']+(s['zn']-s['zs'])*z,hx,hy, s['r']*c+s['nr']*(1-c)))
    for k in (.5,1.0): R.append(ring(s['zn']+(s['nt']-s['zn'])*k,s['nr'],s['nr'],s['nr']))
    return R
def liq(s):
    w,z0,z1,r=s['lq']; hx,hy=s['hx']-w,s['hy']-w; b=.03; R=[]
    for i in range(6): t=Hf*i/5; R.append(ring(z0+b-b*math.cos(t),hx-b+b*math.sin(t),hy-b+b*math.sin(t),r))
    R.append(ring((z0+z1)/2,hx,hy,r))
    for i in range(4): t=Hf*i/3; R.append(ring(z1-.012+.012*math.sin(t),hx-.012+.012*math.cos(t),hy-.012+.012*math.cos(t),r))
    return R
def ringpart(s):
    z0,z1,r,_=s['rg']; R=[]; h=(z1-z0)/2
    for i in range(13): t=-Hf+math.pi*i/12; c=pw(math.cos(t) if 0<i<12 else 0,.35); R.append(ring(z0+h+h*pw(math.sin(t),.35),r-.03+.03*c,r-.03+.03*c,r))
    return R
def cap(s):
    hx,hy,r,z0,z1,p,_=s['cap']; R=[]; h=(z1-z0)/2; n=26
    for i in range(n+1): t=-Hf+math.pi*i/n; c=pw(math.cos(t) if 0<i<n else 0,p); R.append(ring(z0+h+h*pw(math.sin(t),p),hx*c,hy*c,r*c if r>.2 else min(r,hx*c)))
    return R
root=bpy.data.objects.new('root',None); sc.collection.objects.link(root)
objs={}
def make(name,fn,m,closed=True):
    A=[sum(fn(s),[]) for s in S]; nr=len(A[0])//NP; fs=[]
    for k in range(nr-1):
        for i in range(NP): j=(i+1)%NP; fs.append((k*NP+i,k*NP+j,(k+1)*NP+j,(k+1)*NP+i))
    fs+= [tuple(reversed(range(NP))),tuple(range((nr-1)*NP,nr*NP))]
    me=bpy.data.meshes.new(name); me.from_pydata(A[0],[],fs); me.update()
    for p in me.polygons: p.use_smooth=len(p.vertices)==4
    me.materials.append(m); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); o.parent=root; keys(o,A); objs[name]=o; return o
def keys(o,A):
    o.shape_key_add(name='0')
    for i in range(1,4):
        k=o.shape_key_add(name=str(i)); 
        for v,c in zip(k.data,A[i]): v.co=c
def label(name,back,texs):
    nx,A=40,[]
    for s in S:
        w,h,cz,cur=s['lb']; P=[]
        for i in range(nx+1):
            u=i/nx-.5
            if cur: R=s['hy']+.003; x,y=R*math.sin(u*w/R),-R*math.cos(u*w/R)
            else: x,y=u*w,-s['hy']-.0025
            for z in (cz-h/2,cz+h/2): P.append((-x,-y,z) if back else (x,y,z))
        A.append(P)
    fs=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(nx)]
    me=bpy.data.meshes.new(name); me.from_pydata(A[0],[],fs); uv=me.uv_layers.new()
    for l in me.loops: i=l.vertex_index; uv.data[l.index].uv=((i//2)/nx,i%2)
    for p in me.polygons:p.use_smooth=True
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.9
    im=[]
    for t in texs:
        n=nt.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(os.path.join(here,'labels',t+'.png')); n.extension='EXTEND'; im.append(n)
    mc=nt.nodes.new('ShaderNodeMix'); mc.data_type='RGBA'; ci=[i for i in mc.inputs if i.type=='RGBA']; nt.links.new(im[0].outputs['Color'],ci[0]); nt.links.new(im[1].outputs['Color'],ci[1])
    ma=nt.nodes.new('ShaderNodeMix'); ma.data_type='FLOAT'; vi=[i for i in ma.inputs if i.type=='VALUE']; nt.links.new(im[0].outputs['Alpha'],vi[1]); nt.links.new(im[1].outputs['Alpha'],vi[2])
    g=nt.nodes.new('ShaderNodeNewGeometry'); pb=nt.nodes.new('ShaderNodeMix'); pb.data_type='RGBA'; pi=[i for i in pb.inputs if i.type=='RGBA']; nt.links.new(g.outputs['Backfacing'],pb.inputs[0]); nt.links.new([o for o in mc.outputs if o.type=='RGBA'][0],pi[0]); pi[1].default_value=(*srgb('#EFECE4'),1)
    nt.links.new([o for o in pb.outputs if o.type=='RGBA'][0],b.inputs['Base Color']); vis=nt.nodes.new('ShaderNodeMath'); vis.operation='MULTIPLY'; nt.links.new([o for o in ma.outputs if o.type=='VALUE'][0],vis.inputs[0]); nt.links.new(vis.outputs[0],b.inputs['Alpha'])
    me.materials.append(m); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); o.parent=root; keys(o,A); objs[name]=o; return (mc.inputs[0],vi[0]),vis.inputs[1]
lm=bpy.data.materials.new('liq'); lm.use_nodes=True; nt=lm.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(1,1,1,1); b.inputs['Roughness'].default_value=0; b.inputs['IOR'].default_value=1.36; b.inputs['Transmission Weight'].default_value=1
sig=lambda s:[-.74*math.log(max(.004,c))/s['dep'] for c in srgb(LIQ[s['col']])]
D=max(max(sig(s)) for s in S); va=nt.nodes.new('ShaderNodeVolumeAbsorption'); va.inputs['Density'].default_value=D; nt.links.new(va.outputs['Volume'],nt.nodes['Material Output'].inputs['Volume'])
capm=mat('capm'); ringm=mat('ringm')
make('body',body,glass); make('liquid',liq,lm); make('lip',ringpart,ringm); make('cap',cap,capm)
F1,V1=label('front',False,('a','c')); F2,V2=label('back',True,('b','d'))
smooth=lambda t:(lambda t:t*t*t*(t*(t*6-15)+10))(max(0,min(1,t)))
lerp=lambda a,b,t:[x+(y-x)*t for x,y in zip(a,b)] if hasattr(a,'__len__') else a+(b-a)*t
for f in range(0,4*STEP+3):
    q=(f-1)%(4*STEP); i=q//STEP; t=(q%STEP)/STEP; turns=(f-1)//(4*STEP); A,B=S[i],S[(i+1)%4]
    root.rotation_euler=(0,0,-math.pi*(i+smooth(t))-turns*4*math.pi); root.keyframe_insert('rotation_euler',frame=f)
    e=smooth((t-.06)/.88); c=smooth((t-.12)/.76)
    for o in objs.values():
        for k in range(1,4):
            kb=o.data.shape_keys.key_blocks[str(k)]; kb.value=(1-e if k==i else 0)+(e if k==(i+1)%4 else 0); kb.keyframe_insert('value',frame=f)
    objs['cap'].location.z=.16*math.sin(math.pi*smooth((t-.04)/.92))**2; objs['cap'].keyframe_insert('location',frame=f)
    s_=lerp(sig(A),sig(B),c); va.inputs['Color'].default_value=(*[1-x/D for x in s_],1); va.inputs['Color'].keyframe_insert('default_value',frame=f)
    for m,k in ((capm,'cap'),(ringm,'rg')):
        a_,b_=M[A[k][-1]],M[B[k][-1]]; n=m.node_tree.nodes['Principled BSDF']
        for nm,v in zip(('Base Color','Metallic','Roughness','Transmission Weight'),(lerp(a_[0],b_[0],e),lerp(a_[1],b_[1],e),lerp(a_[2],b_[2],e),lerp(a_[3],b_[3],e))): n.inputs[nm].default_value=v; n.inputs[nm].keyframe_insert('default_value',frame=f)
    # a label is only there while it faces the camera; it vanishes edge-on, so nobody sees it go
    c1=math.cos(math.pi*(i+smooth(t)))
    for x,on in ((V1,c1>0),(V2,c1<0)): x.default_value=1.0 if on else 0.0; x.keyframe_insert('default_value',frame=f)
    # printed side changes only while that label faces away
    for sock,on in ((F1,1 if STEP<=q<3*STEP else 0),(F2,1 if q>=2*STEP else 0)):
        for x in sock: x.default_value=on; x.keyframe_insert('default_value',frame=f)
def fcs(a):
    for l in a.layers:
        for st in l.strips:
            for cb in st.channelbags: yield from cb.fcurves
for a in bpy.data.actions:
    for fc in fcs(a):
        for k in fc.keyframe_points: k.interpolation='CONSTANT' if fc.data_path.startswith('nodes["Math') else 'LINEAR'
cam.data.lens=85; cam.data.shift_x=-.18; d=15.2; cam.location=(0,-d,1.55); cam.rotation_euler=(Vector((0,0,1.31))-cam.location).to_track_quat('-Z','Y').to_euler()
sc.render.use_motion_blur=True; sc.render.motion_blur_shutter=.45; sc.render.use_persistent_data=True
try: sc.cycles.denoising_use_gpu=True
except Exception: pass
os.makedirs(out,exist_ok=True); fl=range(int(fr.split('-')[0]),int(fr.split('-')[1])+1) if '-' in fr else map(int,fr.split(','))
for f in fl: sc.frame_set(f); sc.render.filepath=os.path.join(out,f'm{f:03d}.png'); bpy.ops.render.render(write_still=True)
print('DONE')
