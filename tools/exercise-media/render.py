"""Original IronSync procedural exercise illustrations. No external model/media.

Run with Blender --background --python tools/exercise-media/render.py -- --exercise arm-circles
The simplified character illustrates a movement; it is not motion capture or form assessment.
"""
import bpy, math, os, sys, argparse
from mathutils import Vector

parser = argparse.ArgumentParser()
parser.add_argument('--exercise', choices=['arm-circles', 'bodyweight-squat', 'standing-dumbbell-curl', 'recovery-breathing'], required=True)
parser.add_argument('--output', default='build/exercise-frames')
parser.add_argument('--frames', type=int, default=72)
args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = 'BLENDER_WORKBENCH'
scene.render.resolution_x = 600; scene.render.resolution_y = 600; scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.render.image_settings.file_format = 'PNG'
scene.render.film_transparent = False
scene.display.shading.light = 'FLAT'
scene.display.shading.studiolight_rotate_z = math.radians(25)
scene.display.shading.color_type = 'MATERIAL'
scene.display.shading.show_shadows = False
scene.display.shading.show_cavity = False
scene.display.shading.cavity_type = 'BOTH'
scene.display.shading.curvature_ridge_factor = 1.1
scene.display.shading.curvature_valley_factor = .7
scene.display.shading.show_specular_highlight = False
scene.display.shading.background_type = 'WORLD'
scene.world.color = (.92, .95, .98)
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.color_mode = 'RGB'
scene.camera = None

def mat(name, color):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); return m
skin=mat('warm skin',(.55,.31,.20)); shirt=mat('training blue',(.025,.35,.61))
shorts=mat('navy shorts',(.027,.061,.11)); shoe=mat('charcoal trainers',(.09,.12,.17))
hair=mat('dark hair',(.055,.035,.027)); white=mat('white sole',(.7,.77,.81))
metal=mat('equipment',(.13,.17,.24)); ground=mat('mat',(.70,.86,.94))
objects={}
def ellipsoid(name, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16)
    o=bpy.context.object; o.name=name; o.scale=scale; o.data.materials.append(material)
    for p in o.data.polygons:p.use_smooth=True
    objects[name]=o; return o
def segment(name,r1,r2,material):
    bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=r1,radius2=r2,depth=1)
    o=bpy.context.object;o.name=name;o.data.materials.append(material)
    bevel=o.modifiers.new('soft edges','BEVEL');bevel.width=.035;bevel.segments=3
    for p in o.data.polygons:p.use_smooth=True
    objects[name]=o;return o
def place_segment(name,a,b):
    a=Vector(a);b=Vector(b);o=objects[name];d=b-a
    o.location=(a+b)/2;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');o.scale.z=d.length

# Torso uses an original loft, rather than a placeholder box.
verts=[];faces=[]
rings=[(0,.145,.10),(.12,.165,.11),(.40,.225,.125),(.49,.20,.11)]
for z,rx,ry in rings:
    for i in range(32):
        a=math.tau*i/32;verts.append((math.cos(a)*rx,math.sin(a)*ry,z))
for j in range(len(rings)-1):
    for i in range(32):faces.append((j*32+i,j*32+(i+1)%32,(j+1)*32+(i+1)%32,(j+1)*32+i))
faces += [tuple(reversed(range(32))),tuple(range(96,128))]
mesh=bpy.data.meshes.new('shirt mesh');mesh.from_pydata(verts,[],faces);mesh.update()
torso=bpy.data.objects.new('torso',mesh);scene.collection.objects.link(torso);torso.data.materials.append(shirt)
for f in mesh.polygons:f.use_smooth=True
bevel=torso.modifiers.new('shirt contours','BEVEL');bevel.width=.035;bevel.segments=3
objects['torso']=torso
ellipsoid('hips',(.17,.11,.13),shorts)
ellipsoid('head',(.105,.103,.14),skin);ellipsoid('hair',(.107,.104,.062),hair)
segment('neck',.054,.058,skin)
for side in [-1,1]:
    s=str(side)
    ellipsoid('shoulder'+s,(.077,.075,.078),shirt)
    segment('upperarm'+s,.049,.068,skin);ellipsoid('elbow'+s,(.049,.049,.049),skin)
    segment('forearm'+s,.035,.049,skin);ellipsoid('hand'+s,(.04,.037,.062),skin)
    segment('thigh'+s,.085,.105,shorts);ellipsoid('knee'+s,(.064,.062,.066),skin)
    segment('shin'+s,.038,.061,skin);ellipsoid('foot'+s,(.063,.12,.047),shoe)
    ellipsoid('sole'+s,(.065,.12,.015),white)
    if args.exercise=='standing-dumbbell-curl':
        segment('handle'+s,.018,.018,metal)
        for plate in [-1,1]:ellipsoid('plate'+s+str(plate),(.035,.073,.073),metal)
ellipsoid('nose',(.025,.025,.035),skin)
for side in [-1,1]:ellipsoid('eye'+str(side),(.008,.006,.008),hair)

bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.022));bpy.context.object.data.materials.append(mat('floor',(.94,.96,.985)))
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,.03,-.008));mat_obj=bpy.context.object;mat_obj.scale=(.95,.62,.018);mat_obj.data.materials.append(ground)
bev=mat_obj.modifiers.new('rounded mat','BEVEL');bev.width=.06;bev.segments=5
bpy.ops.object.camera_add(location=(3.3,5.5,2.6));camera=bpy.context.object
camera.rotation_euler=(Vector((0,0,.85))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=2.25;scene.camera=camera

def pose(frame):
    t=(frame-1)/args.frames;wave=(1-math.cos(math.tau*t))/2
    depth=.36*wave if args.exercise=='bodyweight-squat' else 0
    hip=Vector((0,-depth*.6,.91-depth)); shoulder=hip+Vector((0,depth*.5,.49))
    objects['hips'].location=hip
    objects['torso'].location=hip
    objects['torso'].rotation_euler.x=-math.atan2(depth*.5,.49)
    head=shoulder+Vector((0,0,.22))
    objects['head'].location=head;objects['hair'].location=head+Vector((0,-.005,.105))
    objects['nose'].location=head+Vector((0,.101,-.005))
    for side in [-1,1]:objects['eye'+str(side)].location=head+Vector((side*.037,.09,.035))
    place_segment('neck',shoulder,shoulder+Vector((0,0,.14)))
    for side in [-1,1]:
        s=str(side);sh=shoulder+Vector((side*.21,0,0))
        if args.exercise=='arm-circles':
            el=sh+Vector((side*.27,.045*math.sin(math.tau*t),.045*math.cos(math.tau*t)))
            wrist=sh+Vector((side*.52,.09*math.sin(math.tau*t),.09*math.cos(math.tau*t)))
        elif args.exercise=='bodyweight-squat':
            el=sh+Vector((side*.03,.19+.09*wave,-.20+.12*wave));wrist=el+Vector((0,.25,.03))
        elif args.exercise=='standing-dumbbell-curl':
            el=sh+Vector((side*.015,0,-.29));a=.07+2.15*wave;wrist=el+Vector((0,.27*math.sin(a),-.27*math.cos(a)))
        else:
            el=sh+Vector((side*.02,0,-.28));wrist=el+Vector((side*.015,.02,-.25))
        objects['shoulder'+s].location=sh;objects['elbow'+s].location=el;objects['hand'+s].location=wrist
        place_segment('upperarm'+s,el,sh);place_segment('forearm'+s,wrist,el)
        knee=Vector((side*.12,depth*.8,.52-depth*.2));ankle=Vector((side*.15,0,.09));h=hip+Vector((side*.10,0,0))
        objects['knee'+s].location=knee;place_segment('thigh'+s,knee,h);place_segment('shin'+s,ankle,knee)
        objects['foot'+s].location=ankle+Vector((0,.05,-.04));objects['sole'+s].location=ankle+Vector((0,.05,-.077))
        if args.exercise=='standing-dumbbell-curl':
            place_segment('handle'+s,wrist+Vector((-.11,0,0)),wrist+Vector((.11,0,0)))
            for plate in [-1,1]:objects['plate'+s+str(plate)].location=wrist+Vector((plate*.095,0,0))
    if args.exercise=='recovery-breathing':objects['torso'].scale.y=1+.018*math.sin(math.tau*t)

def handler(scene):pose(scene.frame_current)
bpy.app.handlers.frame_change_pre.clear();bpy.app.handlers.frame_change_pre.append(handler)
scene.frame_start=1;scene.frame_end=args.frames
out=os.path.abspath(os.path.join(args.output,args.exercise));os.makedirs(out,exist_ok=True)
scene.render.filepath=out+'/frame-'
pose(1)
bpy.ops.wm.save_as_mainfile(filepath=out+'/source.blend')
bpy.ops.render.render(animation=True)
print('IRONSYNC_RENDER_COMPLETE '+args.exercise)
