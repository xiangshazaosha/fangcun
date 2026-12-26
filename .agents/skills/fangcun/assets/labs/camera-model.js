/* C53 — original parametric camera, no imported model, texture, spec or brand.
   Lens axis = +Z; five rigid groups. draw() and pick() always use the same pose. */
(() => {
  'use strict';
  const PI = Math.PI, TAU = PI * 2;
  function surface(width, height, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    paint(canvas.getContext('2d'), width, height);
    return canvas;
  }

  // Soft boxes are reflected by the metal. The scene itself remains transparent.
  function studio(c, w, h) {
    c.fillStyle = '#191b20'; c.fillRect(0,0,w,h);
    const box = (x,y,width,height,fill) => {
      c.fillStyle = fill;
      c.fillRect(x*w,y*h,width*w,height*h);
    };
    box(0,0,1,.16,'#aeb8c2');
    box(.06,.24,.22,.22,'#fbfdff');
    box(.06,.34,.22,.006,'#656874');
    box(.22,.24,.005,.22,'#656874');
    box(.34,.08,.13,.35,'#fff9e9');
    box(.46,.22,.12,.47,'#22212b');
    box(.53,.19,.02,.54,'#bcd4ee');
    box(.62,.28,.17,.085,'#fff');
    box(.64,.39,.14,.13,'#697078');
    box(.82,.15,.052,.52,'#f0f3ff');
    box(.919,.22,.047,.44,'#e9b592');
    box(.025,.68,.16,.028,'#dfa06f');
    box(.52,.8,.45,.14,'#7e8081');
  }
  function leather(c, w, h) {
    // Repeatable stipple; no background animation.
    let seed = 763;
    const rnd = () => {seed = seed * 16807 % 2147483647;return seed / 2147483647;};
    c.fillStyle = '#64676c'; c.fillRect(0,0,w,h);
    for (let i=0; i<18500; i++) {
      const x = rnd()*w, y = rnd()*h, r = 1+rnd()*2;
      c.fillStyle = 'rgba(5,5,4,.55)';
      c.beginPath(); c.ellipse(x,y,r*1.3,r*.92,x,0,TAU); c.fill();
      c.fillStyle = 'rgba(215,216,222,.44)';
      c.beginPath(); c.ellipse(x-.4,y-.7,r,r*.78,x,0,TAU); c.fill();
    }
  }
  function coating(c,w) {
    const r = w/2;
    c.translate(r,r);
    const g = c.createRadialGradient(0,0,0,0,0,r);
    for (const [n,col] of [[0,'#04051422'],[.42,'#20295333'],[.66,'#56357744'],[.83,'#10767a99'],
                           [.88,'#124356cc'],[.95,'#060a14ef'],[1,'#07090fff']]) g.addColorStop(n,col);
    c.fillStyle=g; c.fillRect(-r,-r,w,w);
    c.rotate(-.46);
    for (const [x,y,a,b,col] of [[-.03,-.87,.66,.2,'#b6eeff88'],[0,-.72,.6,.094,'#bcbfff45'],
          [.53,-.36,.115,.22,'#fff7db4d'],[-.5,.56,.38,.1,'#84d4ff6a'],[-.39,.38,.21,.065,'#4f82ff88'],
          [.04,-.28,.19,.09,'#fff0cf44'],[.12,-.22,.022,.028,'#fff7dbad']]) {
      c.fillStyle=col;c.beginPath();c.ellipse(x*r,y*r,a*r,b*r,0,0,TAU);c.fill();
    }
  }
  function glassLabel(c,w) {
    c.translate(w/2,w/2); c.fillStyle='#e3e0d9'; c.textAlign='center';
    c.font='500 31px sans-serif';
    for (const [word,offset] of [['O P T I C S     /     S T U D Y',0],['A P E R T U R E     0 4   —   1 6',PI]]) {
      c.save(); c.rotate(offset);
      [...word].forEach((letter,n) => {
        c.save();c.rotate((n-word.length/2)*.049);
        c.fillText(letter,0,-w*.449);c.restore();
      });c.restore();
    }
    c.fillStyle='#e07130';
    for (const s of [-1,1]) {c.beginPath();c.arc(s*w*.455,0,9,0,TAU);c.fill();}
  }
  function dialFace(c,w) {
    c.translate(w/2,w/2);
    c.font='600 42px sans-serif'; c.fillStyle='#fff';c.textAlign='center';
    for (let i=0; i<60; i++) {
      c.fillRect(-2,-w*.47,4,i%5===0 ? 28 : 13);
      if (i%5===0) c.fillText(String(i/5),0,-w*.29);
      c.rotate(TAU/60);
    }
  }
  function model(canvas, gl) {
    const T = window.FangcunThree;
    const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setClearColor(0,0);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    const scene=new T.Scene(), root=new T.Group();
    const view=new T.OrthographicCamera(-4,4,2,-2,.1,100);
    view.position.z=30;
    const picker = new T.Raycaster();
    const parts = Array.from({length:5}, (_,i) => {
      const g = new T.Group();g.userData.part=i;root.add(g);return g;
    });
    const [body,rear,iris,barrel,front] = parts;
    scene.add(root);
    function texture(width,height,paint) {
      const map = new T.CanvasTexture(surface(width,height,paint));
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      return map;
    }
    const lightmap = texture(512,256,studio);
    lightmap.mapping=T.EquirectangularReflectionMapping;
    scene.environment=lightmap;
    scene.environmentIntensity=1.55;
    const key = (color, power, x,y,z) => {
      const lamp = new T.DirectionalLight(color,power);
      lamp.position.set(x,y,z);scene.add(lamp);
    };
    key(0xfff7e8,2.15,-4,6,3); key(0xb3ceff,2.4,4,3,-5);
    key(0xecc4a4,.52,5,-3,2);
    const metal = (color,roughness=.3,metalness=.82) =>
      new T.MeshStandardMaterial({color,roughness,metalness});
    const label = map => new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
    const charcoal=metal(0x2f3239,.29), shadow=metal(0x101219,.43,.39), graphite=metal(0x52565b,.27);
    const bright=metal(0xe3dfd2,.22,.87), shell=metal(0xc5c2b9,.28,.82);
    const dark=metal(0x141619,.34,.7), brass=metal(0xd2a364,.23), amber=metal(0xff6318,.28,.31);
    const glass=metal(0x152640,.13,.63);
    const grain=texture(256,256,leather);
    grain.wrapS=grain.wrapT=T.RepeatWrapping;
    grain.repeat.set(1.65,1.65);
    const leatherMat=new T.MeshStandardMaterial({color:0x515257,roughness:.68,metalness:.08,
      map:grain,bumpMap:grain,bumpScale:.035});
    const mount = (group,geo,mat,x=0,y=0,z=0) => {
      const mesh = new T.Mesh(geo,mat);mesh.position.set(x,y,z);group.add(mesh);return mesh;
    };
    function block(group,mat,x,y,z,w,h,d,rad=.04,bevel=.013) {
      const a=w/2-bevel,b=h/2-bevel,r=Math.min(rad,a,b);
      const shape = new T.Shape();
      shape.moveTo(-a+r,-b);
      shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);
      shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);
      shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r);
      shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
      const g = new T.ExtrudeGeometry(shape,{depth:d-2*bevel,bevelSegments:3,curveSegments:6,steps:1,
        bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel});
      g.translate(0,0,-d/2+bevel);
      return mount(group,g,mat,x,y,z);
    }
    function wheel(group,mat,x,y,z,r,d,up=false,teeth=0) {
      const g=new T.CylinderGeometry(r,r,d,teeth?teeth*2:64);
      if (teeth) {
        const p=g.attributes.position;
        for (let n=0;n<p.count;n++) {
          const factor=n%2 ? 1 : 1-Math.min(.037,.012/r);
          p.setXYZ(n,p.getX(n)*factor,p.getY(n),p.getZ(n)*factor);
        }
        g.computeVertexNormals();
      }
      const obj=mount(group,g,mat,x,y,z);
      if (!up) obj.rotation.x=PI/2;
      return obj;
    }
    // Revolved shell, open at both ends. Real gaps reveal the iris and sensor.
    function ring(part,mat,z0,z1,r,hole,bevel=.012,teeth=0) {
      const b=Math.min(bevel,(z1-z0)/3,(r-hole)/3);
      const shape=[[hole,z0+b],[hole+b,z0],[r-b,z0],[r,z0+b],[r,z1-b],
        [r-b,z1],[hole+b,z1],[hole,z1-b],[hole,z0+b]];
      const g=new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)), teeth?teeth*2:100);
      if (teeth) {
        const p=g.attributes.position;
        for (let n=0;n<p.count;n++) {
          if (Math.floor(n/shape.length)%2 && [3,4].includes(n%shape.length)) {
            p.setXYZ(n,p.getX(n)*.977,p.getY(n),p.getZ(n)*.977);
          }
        }
        g.computeVertexNormals();
      }
      const obj=mount(part,g,mat);
      obj.rotation.x=PI/2;
      return obj;
    }
    const badge=(part,map,x,y,z,w,h) => mount(part,new T.PlaneGeometry(w,h),label(map),x,y,z);
    const stamping=texture(512,512,dialFace);
    // Leather-clad compact body, metal rails, viewfinder, shutter and separate controls.
    block(body,leatherMat,-.23,.04,-.025,4.34,2.24,1.15,.21,.055);
    block(body,dark,-.23,.981,-.018,4.39,.11,1.23,.09,.018);
    block(body,shell,-.23,1.222,-.02,4.4,.447,1.255,.101,.038);
    block(body,graphite,-.23,-1.077,-.014,4.31,.128,1.168,.06,.024);
    block(body,leatherMat,-1.93,-.046,.657,.89,1.99,.507,.167,.078);
    block(body,charcoal,-1.957,.903,.702,.884,.195,.458,.08,.04);
    block(body,shadow,1.384,1.155,.619,.697,.484,.09,.07,.023);
    block(body,graphite,1.384,1.155,.665,.625,.425,.05,.077,.013);
    block(body,glass,1.384,1.155,.684,.568,.357,.067,.056,.021);
    block(body,bright,1.43,1.277,.722,.374,.012,.006,.004,.002);
    block(body,dark,.84,1.249,.621,.211,.203,.035,.027,.011);
    wheel(body,glass,.84,1.249,.651,.08,.017);
    block(body,shadow,.04,1.47,0,.72,.071,.748,.045,.014);
    for (const side of [-1,1]) {
      block(body,bright,.04+side*.272,1.536,0,.123,.107,.68,.028,.016);
      for (const z of [-.441,.421]) wheel(body,dark,-.23+side*2.011,1.444,z,.053,.013,true);
      const lug=mount(body,new T.TorusGeometry(.111,.028,9,26),bright,-.23+side*2.206,.773,-.05);
      lug.rotation.y=PI/2;
    }
    function dial(x,z,r,mat) {
      wheel(body,dark,x,1.478,z,r+.018,.06,true);
      wheel(body,mat,x,1.58,z,r,.172,true,44);
      wheel(body,dark,x,1.68,z,r-.031,.038,true);
      const top = badge(body,stamping,x,1.702,z,r*1.85,r*1.85);
      top.rotation.x=-PI/2;
    }
    dial(-1.161,-.159,.36,charcoal);dial(1.059,-.102,.415,bright);
    wheel(body,dark,-1.966,1.483,.16,.25,.084,true);
    const collar=wheel(body,bright,-1.966,1.548,.16,.213,.069,true,38);
    const shutter=wheel(body,amber,-1.966,1.602,.16,.169,.058,true);
    wheel(body,dark,-1.985,1.49,-.329,.13,.108,true,20);
    const word = texture(768,108,(c,w,h)=>{
      c.fillStyle='#232428';c.font='bold 87px sans-serif';c.textAlign='center';c.fillText('S T U D Y    01',w/2,h*.8);
    });
    badge(body,word,-1.387,1.23,.612,1.295,.183);
    const initial = texture(512,224,(c,w,h)=>{
      c.fillStyle='#eeebe1';c.font='italic 700 193px serif';c.textAlign='center';c.fillText('01',w/2,h*.81);
    });
    badge(body,initial,1.49,.554,.56,.59,.265);
    wheel(body,bright,-1.126,.489,.587,.103,.081);
    wheel(body,amber,-1.126,.489,.634,.068,.026);
    for (let i=0;i<5;i++) wheel(body,dark,-1.147+i*.076,-.81,.554,.021,.014);
    // Real rear face so the model can be freely rotated.
    block(body,dark,.127,.008,-.627,2.91,1.805,.112,.093,.02);
    block(body,glass,.127,.008,-.692,2.668,1.57,.055,.061,.016);
    block(body,dark,1.377,1.167,-.689,.782,.527,.25,.087,.023);
    block(body,glass,1.377,1.167,-.824,.554,.354,.026,.06,.012);
    wheel(body,graphite,-1.827,-.189,-.64,.342,.103,false,44);
    wheel(body,dark,-1.827,-.189,-.703,.237,.064);
    for(const x of [-2.038,-1.62]) for (const y of [.483,-.793]) wheel(body,charcoal,x,y,-.651,.099,.085);
    // Sensor + bayonet remain on the camera when the lens is removed.
    ring(body,dark,.536,.621,1.083,.72);
    ring(body,bright,.62,.711,1.016,.747);
    ring(body,graphite,.711,.734,.846,.699);
    wheel(body,shadow,0,0,.566,.75,.026);
    block(body,dark,0,0,.596,1.109,.811,.039,.01,.008);
    block(body,glass,0,0,.627,1.025,.696,.031,.011,.007);
    const sensor = texture(540,360,(c,w,h)=>{
      const grad=c.createLinearGradient(0,h,w,0);
      ['#111629','#104a56','#844789','#285b83','#1a1322'].forEach((clr,i)=>grad.addColorStop(i/4,clr));
      c.fillStyle=grad;c.fillRect(0,0,w,h);
    });
    badge(body,sensor,0,0,.645,1.018,.68);
    for(let i=0;i<8;i++) {
      const a=TAU*i/8;
      wheel(body,dark,Math.cos(a)*.934,Math.sin(a)*.934,.711,.037,.013);
      wheel(body,brass,Math.cos(a*.21+3.8)*.669,Math.sin(a*.21+3.8)*.669,.701,.032,.023);
    }
    ring(rear,bright,.718,.80,.939,.73);ring(rear,charcoal,.80,.994,1.007,.695,.016,96);
    ring(rear,brass,.955,.99,1.022,.98);
    ring(rear,shadow,.893,.974,.742,.55);
    const coat = texture(512,512,coating);
    function element(part,z,r) {
      const g = new T.SphereGeometry(r,64,32,0,TAU,0,PI/2);
      const face=mount(part,g,new T.MeshStandardMaterial({
        color:0x375f93,roughness:.105,metalness:.91,transparent:true,opacity:.43,depthWrite:false
      }),0,0,z);
      face.scale.y=.167;face.rotation.x=PI/2;
      const shine=mount(part,new T.CircleGeometry(r,80),label(coat),0,0,z+.027);
      shine.material.side=T.DoubleSide;
    }
    element(rear,.902,.558);
    ring(iris,graphite,.996,1.244,.975,.707);
    ring(iris,amber,1.096,1.151,.99,.966);
    ring(iris,bright,1.234,1.248,.956,.897);
    ring(iris,dark,1.22,1.25,.874,.683);
    const blades = [];
    for (let n=0;n<10;n++) {
      const mesh=new T.BufferGeometry();
      mesh.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));
      mesh.setIndex([0,1,2,0,2,3]);
      const mat=metal([0x43474f,0x30343b,0x242932,0x54565b,0x303237][n%5],.39,.6);
      mat.side=T.DoubleSide;
      blades.push(mount(iris,mesh,mat,0,0,1.181));
    }
    let aperture;
    function opening(index) {
      if (index===aperture) return;
      aperture=index;
      const r=.616*Math.pow(.5,index/2);
      blades.forEach((blade,n)=>{
        const g=blade.geometry,attr=g.attributes.position;
        for(const [id,radius,angle] of [[0,r,n],[1,.84,n+.55],[2,.84,n+1.55],[3,r,n+1]]) {
          const a=angle*TAU/10;
          attr.setXYZ(id,Math.cos(a)*radius,Math.sin(a)*radius,0);
        }
        attr.needsUpdate=true;
        g.computeVertexNormals();g.computeBoundingSphere();
      });
      barrel.rotation.z=index*.137;
    }
    ring(barrel,dark,1.245,1.89,1.003,.688);
    ring(barrel,graphite,1.28,1.445,1.038,.991,.009);
    ring(barrel,bright,1.469,1.495,1.021,.997);
    ring(barrel,charcoal,1.526,1.82,1.067,.979,.024,110);
    ring(barrel,graphite,1.814,1.845,1.036,1.002);
    // Projected scales wrap the barrel. The indexed ring turns with the aperture dial.
    const ticks = texture(2048,128,(c,w,h)=>{
      c.fillStyle='#eae6de';c.font='500 42px sans-serif';c.textAlign='center';
      for(let i=0;i<100;i++) {
        c.fillStyle=i===20?'#ff7730':'#f3f1e3';
        c.fillRect(i*w/100,7,4,i%5===0?40:23);
        if(i%5===0) c.fillText(['4','5.6','8','11','16'][i/5%5],i*w/100,h-25);
      }
    });
    const ticksMesh=mount(barrel,new T.CylinderGeometry(1.01,1.01,.293,100,1,true),label(ticks),0,0,1.661);
    ticksMesh.rotation.x=PI/2;
    // A fixed wide band above the rotating focuser.
    ticksMesh.scale.set(1.031,.64,1.031);ticksMesh.position.z=1.369;
    ring(front,graphite,1.876,2.116,1.009,.683);
    ring(front,amber,1.919,1.952,1.013,.983);
    ring(front,shadow,2.082,2.133,.966,.774);
    ring(front,bright,2.103,2.12,1.013,.976);
    for(let i=0;i<5;i++)ring(front,i%2?charcoal:dark,1.958+i*.03,1.98+i*.03,.798-i*.006,.642+i*.021);
    element(front,1.972,.696);
    badge(front,texture(1024,1024,glassLabel),0,0,2.137,1.92,1.92);
    const markers=parts.map((group,i)=>{
      const mat=new T.MeshBasicMaterial({color:0xff782e,toneMapped:false});
      const mark=mount(group,new T.TorusGeometry([1.088,1.034,.991,1.077,1.025][i],.014,6,100),
        mat,0,0,[.608,.943,1.17,1.8,2.085][i]);
      mark.visible=false;return mark;
    });
    const u=new T.Vector3(), zs=[.02,.866,1.12,1.57,2.017];
    function draw(s) {
      const r=canvas.getBoundingClientRect();
      if(!r.height||!r.width) return;
      const {yaw,pitch,gaps,focus}=s;
      opening(s.stop);
      const ratio=Math.min(1.8,devicePixelRatio || 1);
      const width=Math.min(1680,Math.max(500,Math.round(r.width*ratio)));
      const aspect=(r.width/r.height)||1.65;
      const height=Math.round(width/aspect);
      if (width!==canvas.width||height!==canvas.height) renderer.setSize(width,height,false);
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      function contain(rx,ry) {
        minX=Math.min(minX,u.x-rx);minY=Math.min(minY,u.y-ry);
        maxX=Math.max(maxX,u.x+rx);maxY=Math.max(maxY,u.y+ry);
      }
      root.rotation.set(pitch,yaw,-.024);
      root.updateMatrix();
      const m=root.matrix.elements;
      for(const x of [-2.48,2.05])for(const y of [-1.16,1.711])for(const z of [-.818,.925]) {
        u.set(x,y,z).applyMatrix4(root.matrix);contain(0,0);
      }
      parts.forEach((part,i)=>{
        part.position.z=gaps[i];
        markers[i].visible=focus===i;
        if(!i) return;
        const delta = [0,.156,.136,.33,.157][i];
        for(const dz of [-delta,delta]){
          u.set(0,0,zs[i]+gaps[i]+dz).applyMatrix4(root.matrix);
          contain(1.09*Math.hypot(m[0],m[4]),1.09*Math.hypot(m[1],m[5]));
        }
      });
      const cx=(maxX+minX)/2,cy=(maxY+minY)/2;
      const half=Math.max((maxX-minX)/aspect,maxY-minY,3.28)*.545;
      view.left=cx-half*aspect;view.right=cx+half*aspect;view.top=cy+half;view.bottom=cy-half;
      view.updateProjectionMatrix();renderer.render(scene,view);
    }
    function pick(x,y) {
      picker.setFromCamera({x:2*x-1,y:1-y*2},view);
      const hit=picker.intersectObjects(parts,true).find(h=>h.object.visible&&h.object.geometry.type!=='PlaneGeometry');
      if(hit && (hit.object===shutter||hit.object===collar))return 5;
      return hit ? hit.object.parent.userData.part : -1;
    }
    function toMount(distance) {
      const r=canvas.getBoundingClientRect(),m=root.matrix.elements;
      return [-m[8]*distance*r.width/(view.right-view.left),m[9]*distance*r.height/(view.top-view.bottom)];
    }
    return {draw,pick,toMount};
  }
  window.FangcunCameraModel = model;
})();
