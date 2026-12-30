'use strict';
// Coordinates shared by the lake, stars and pyrotechnics are in CSS pixels.
const Night = (() => {
  const $ = id => document.getElementById(id);
  const { PI, sin, cos, pow, sqrt, max, min, ceil, floor, abs, random, exp } = Math;
  const TAU = PI * 2;
  const clamp = (n, a=0, b=1) => min(b,max(a,n));
  const ease = p => (p=clamp(p), p*p*(3-2*p));
  const rand = (a,b) => a + (b-a)*random();
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const canvas = (width,height=width) => {
    const node = document.createElement('canvas');
    node.width = width; node.height = height;
    return node.getContext('2d');
  };
  const contexts = {};
  for(const id of ['land','sky','fire','water','magic']) contexts[id] = $(id).getContext('2d');
  const {land,sky,water,magic,fire} = contexts;
  let W=0,H=0,S=0,shore=0,photo,aspect=0,mobile=false,px=1,wp=1,sp=1,widthRatio=1;
  let t=0, last=0, lastLake=0, since=0, stars=[], motes=[], shot, nextShot=0, glitter=[];
  let cursorX=0,cursorY=0,dx=0,dy=0,quality=1, average=16.7, frameCount=0;
  let scene='cover', coverBox, burstMask=false, haloTime=0;
  const night = {
    $,clamp,rand,ease,TAU,reduced,canvas,...contexts,
    get W(){return W},get H(){return H},get S(){return S},get shore(){return shore},
    get t(){return t},get since(){return since},get age(){return t-since},
    get scene(){return scene},get quality(){return quality},
    get px(){return sp}, get mobile(){return mobile},
    set showReflection(v){burstMask=v},
    enter(id) {
      scene = id; since=t;
      night.layout?.();
      if (id==='cover') haloTime=0;
    },
    dimOrbit(){haloTime = t || .001},
    resize,onFrame:null,drawFire:null,drawGleams:null,layout:null,
    flare,light,starAt,heart,hearts,scatter,point,drawPath
  };

  const bloom = new Map();
  function light(ctx,x,y,r,color,alpha=1,ry=r) {
    if(alpha<=.001 || r<.15 || ry<.15) return;
    if(!bloom.has(color)) {
      const glow=canvas(128), gradient=glow.createRadialGradient(64,64,0,64,64,64);
      for(const [n,a] of [[0,'ff'],[.1,'b1'],[.22,'73'],[.45,'36'],[.7,'13'],[1,'00']])gradient.addColorStop(n,color+a);
      glow.fillStyle=gradient;glow.fillRect(0,0,128,128);bloom.set(color,glow.canvas);
    }
    ctx.globalAlpha=clamp(alpha);ctx.drawImage(bloom.get(color),x-r,y-ry,r*2,ry*2);
  }
  const glint = new Map();
  function flare(ctx,x,y,r,color='#ffdb96',alpha=1) {
    if(r<.2||alpha<=.002) return;
    if(!glint.has(color)){
      const sprite=canvas(160);
      light(sprite,80,80,80,color,.35);
      light(sprite,80,80,36,color,.69);
      sprite.fillStyle='#fffceb';sprite.globalAlpha=.99;
      sprite.beginPath();sprite.moveTo(80,16);
      sprite.bezierCurveTo(83,77,83,77,124,80);
      sprite.bezierCurveTo(83,83,83,83,80,144);
      sprite.bezierCurveTo(77,83,77,83,36,80);
      sprite.bezierCurveTo(77,77,77,77,80,16);sprite.fill();
      sprite.fillStyle='#fff';sprite.beginPath();sprite.arc(80,80,6,0,TAU);sprite.fill();
      glint.set(color,sprite.canvas);
    }
    ctx.globalAlpha=clamp(alpha);ctx.drawImage(glint.get(color),x-r,y-r,2*r,2*r);
  }
  function point(ctx,x,y,r,color,alpha=1){
    ctx.globalAlpha=clamp(alpha);
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,max(.01,r),0,TAU);ctx.fill();
  }
  function heart(ctx,x,y,r,alpha=1,color='#ffacc1',turn=0){
    ctx.save();ctx.globalAlpha=clamp(alpha);ctx.fillStyle=color;
    ctx.translate(x,y);ctx.rotate(turn);ctx.scale(r,r);
    ctx.beginPath();ctx.moveTo(0,1);
    ctx.bezierCurveTo(-.17,.78,-1,.28,-1,-.38);
    ctx.bezierCurveTo(-1,-1.12,-.2,-1.11,0,-.51);
    ctx.bezierCurveTo(.24,-1.11,1,-1.12,1,-.38);
    ctx.bezierCurveTo(1,.28,.17,.78,0,1);
    ctx.fill();ctx.restore();
  }
  function drawPath(ctx,path,alpha,width,color){
    ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.beginPath();for(let i=0;i<path.length;i++)ctx.lineTo(path[i][0],path[i][1]);ctx.stroke();
  }

  // Soft wisps, with multiple octaves of periodic value noise. Built once off-screen.
  function cloudBank() {
    const c=canvas(720,140),img=c.createImageData(720,140);
    const randGrid=Array.from({length:8192},()=>random());
    const grid=(x,y)=>randGrid[(x&127)+((y&63)<<7)];
    function noise(x,y){
      const x0=floor(x),y0=floor(y),u=ease(x-x0),v=ease(y-y0);
      return (grid(x0,y0)*(1-u)+grid(x0+1,y0)*u)*(1-v)+(grid(x0,y0+1)*(1-u)+grid(x0+1,y0+1)*u)*v;
    }
    for(let y=0;y<140;y++)for(let x=0;x<720;x++){
      let n=0;
      for(let j=0;j<5;j++)n+=noise(x/130*(1<<j),y/30*(1<<j)+sin(x/62)*.6+12)/pow(1.95,j);
      const alpha=pow(clamp(n-.68),1.36)*pow(sin(PI*x/720)*sin(PI*y/140),1.75);
      const i=4*(720*y+x);
      img.data[i]=209;img.data[i+1]=184;img.data[i+2]=255;img.data[i+3]=floor(alpha*134);
    }
    c.putImageData(img,0,0);return c.canvas;
  }
  const bank=cloudBank();
  const moon = (() => {
    const c=canvas(400);
    light(c,200,200,190,'#ffdc94',.21);
    light(c,200,200,102,'#ffdb97',.29);
    light(c,200,200,60,'#ffde99',.4);
    c.globalAlpha=1;c.translate(200,200);c.rotate(-.54);
    const lunar=canvas(120);
    lunar.fillStyle='#ffebc4';lunar.beginPath();lunar.arc(60,60,46,0,TAU);lunar.fill();
    lunar.globalCompositeOperation='destination-out';
    lunar.beginPath();lunar.arc(77,52,45,0,TAU);lunar.fill();
    lunar.globalCompositeOperation='source-atop';
    for(let i=0;i<360;i++)point(lunar,rand(15,100),rand(15,105),rand(.2,4),'#cfa26c',rand(.01,.09));
    c.shadowColor='#ffe6ad';c.shadowBlur=9;c.drawImage(lunar.canvas,-60,-60);return c.canvas;
  })();
  const plates={};
  // Tiny images travel with the opening type. Draw the same composition
  // immediately and swap in each larger texture only after it has decoded.
  const draft=name=>getComputedStyle(document.documentElement).getPropertyValue('--draft-'+name).trim().replace(/^["']|["']$/g,'');
  const fullArt=name=>'assets/'+name+'.webp?v=1231';
  function improve(name,ready,priority='low'){
    const run=()=>{
      const image=new Image();
      image.decoding='async';image.fetchPriority=priority;
      image.onload=()=>ready(image);
      image.src=fullArt(name);
    };
    if(document.readyState==='complete')run();
    else window.addEventListener('load',run,{once:true});
  }
  const rocket=$('rocket');
  rocket.src=draft('rocket')||rocket.dataset.src;
  improve('rocket',image=>rocket.src=image.src);
  for(const name of ['letter','bottle']){
    improve(name,image=>document.documentElement.style.setProperty('--draft-'+name,'url("'+image.src+'")'),name==='letter'?'auto':'low');
  }
  function loadPlate(source){
    if(!plates[source]){
      const img=new Image();
      img.onload=()=>{if(img===photo) paintLand()};
      img.src=draft(source)||fullArt(source);plates[source]=img;
      improve(source,full=>{
        if(photo===plates[source]){photo=full;paintLand()}
        plates[source]=full;
      },'auto');
    }
    return plates[source];
  }
  function fit(ctx,w,h,scale){
    ctx.canvas.width=Math.ceil(w*scale);ctx.canvas.height=Math.ceil(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.imageSmoothingEnabled=true;
  }
  function paintLand(){
    if(!photo?.naturalWidth)return;
    land.clearRect(0,0,W,H);
    const dw=W*widthRatio, x=(W-dw)*.5;
    const src=photo.naturalHeight*(mobile?.8868:.8475);
    land.drawImage(photo,0,0,photo.naturalWidth,src,x,0,dw,shore+.8);
    land.drawImage(photo,0,src,photo.naturalWidth,photo.naturalHeight-src,x,shore,dw,H-shore);
    const color=land.createLinearGradient(0,0,0,H);
    color.addColorStop(0,'#06071a29');color.addColorStop(.48,'#190d3420');
    color.addColorStop(.7,'#130d331e');color.addColorStop(.84,'#160b2522');color.addColorStop(1,'#07061833');
    land.fillStyle=color;land.fillRect(0,0,W,H);
    lastLake=0;
  }
  const fixedStars=[
    [.092,.33],[.178,.5],[.29,.22],[.077,.62],[.36,.082],[.645,.134],[.864,.242],
    [.796,.475],[.921,.55],[.692,.617],[.932,.368],[.253,.645],[.558,.087],[.112,.162]
  ];
  function seedStars(){
    stars.length=0;
    for (let i=0;i<fixedStars.length+clamp(floor(W*H/3900),108,580);i++){
      const big=i<fixedStars.length;
      const pos=big?fixedStars[i]:[random(),random()*.71];
      if(mobile&&big&&(pos[0]>.12&&pos[0]<.88&&pos[1]<.3||pos[1]<.095))continue;
      const depth=rand(.25,1);
      stars.push({x:pos[0]*W,y:pos[1]*H,depth,speed:rand(.58,2.35),o:rand(0,TAU),big,
        r:big?rand(.72,1.25)*clamp(S*.016,7,17):rand(.28,1.16)*depth+.2,
        gold:random()<.37});
    }
    motes=Array.from({length:clamp(W/14,24,100)|0},()=>({x:random()*W,y:random()*H,r:rand(.45,1.85),speed:rand(2,11),o:rand(0,TAU)}));
    glitter=Array.from({length:360},(_,i)=>({q:rand(0,TAU),size:rand(.24,1.45),depth:rand(.95,1.045),speed:rand(.018,.09),
      height:(random()-.5)*random()*(i%3?.2:.48),o:rand(0,TAU),big:i%23===0}));
    shot=null;nextShot=t+rand(.25,1.1);
  }
  function resize(){
    W=window.innerWidth; H=window.innerHeight; S=min(W,H);
    if(W<8||H<8)return;
    document.documentElement.style.setProperty('--h',H/100+'px');
    aspect=W/H;mobile=aspect<.9;
    shore=Math.round(H*(mobile?.815:.831));
    widthRatio=mobile?clamp(.47/aspect,1,1.16):clamp(1.54/aspect,1,1.25);
    photo = loadPlate(mobile?'tall':'wide');
    px=min(devicePixelRatio||1,2.5,3100/W,3100/H);
    sp=min(px,2,Math.sqrt(3200000/(W*H)));
    wp=min(1.5,px);
    fit(land,W,H,px);fit(sky,W,H,sp);fit(magic,W,H,sp);
    fit(fire,W,H,min(sp,1.75));fit(water,W,H-shore,wp);water.canvas.style.height=H-shore+'px';
    paintLand();seedStars();
    measureCover();night.layout?.();
  }
  function measureCover(){
    const box=document.querySelector('.hover-space').getBoundingClientRect();
    if(box.width)coverBox={x:box.left+box.width/2,y:box.top+box.height/2,w:box.width};
  }
  function starAt(x,y){
    const moonX=W*(mobile?.217:.164),moonY=H*(mobile?.136:.244);
    if(scene!=='time'&&(moonX-x)**2+(moonY-y)**2<max(26,S*.041)**2)return true;
    return stars.some(a=>{
      const limit=a.big?max(18,a.r*1.65):10;
      return (a.x+dx*a.depth-x)**2+(a.y+dy*a.depth-y)**2<limit*limit;
    });
  }
  function drawStars(){
    const selected=scene==='show'||scene==='countdown';
    const haze=selected?.44:1;
    const mr=clamp(S*.028,11,33),mx=W*(mobile?.217:.164)+dx*.25,my=H*(mobile?.136:.244)+dy*.25;
    sky.save();sky.globalCompositeOperation='lighter';
    if((!mobile||H>680)&&scene!=='time'){
      sky.globalAlpha=.91*haze;
      sky.drawImage(moon,mx-mr*4.35,my-mr*4.35,mr*8.7,mr*8.7);
      flare(sky,mx+mr*1.28,my-mr*.45,mr*.49,'#ffe7bb',.87*haze);
    }
    for(let i=0;i<2;i++){
      const cx=W*(i?.92:.12)+sin(.026*t+i)*W*.072+dx*.5;
      const cy=H*(i?.61:.57)+dy*.55;
      sky.save();sky.translate(cx,cy);sky.rotate(i?-.18:.22);
      sky.globalAlpha=.65;sky.drawImage(bank,-W*.48,-H*.084,W*.96,H*.17);sky.restore();
    }
    for(const s of stars){
      const x=s.x+dx*s.depth,y=s.y+dy*s.depth;
      const shine=.5+.5*sin(s.o+t*s.speed);
      if(s.big) {
        const v=.65+shine*.47;
        const arm=s.r*v*.85;
        drawPath(sky,[[x-arm*.63,y],[x+arm*.63,y]],.41*haze,.74,'#feefd5');
        drawPath(sky,[[x,y-arm],[x,y+arm]],.56*haze,.8,'#feefd5');
        flare(sky,x,y,s.r*v,s.gold?'#ffdb96':'#9dcaff',(.46+.43*shine)*haze);
        light(sky,x,y,s.r*1.36,s.gold?'#ffc876':'#91b6ff',.05*shine*haze);
      }else{
        const a=(.12+.51*shine)*haze;
        const r=s.r*(.82+shine*.22);
        if(s.r>.9)light(sky,x,y,r*6,s.gold?'#ffce81':'#98baff',a*.44);
        point(sky,x,y,r,s.gold?'#ffe5b2':'#e4eeff',a);
      }
    }
    if(!reduced){
      if(t>=nextShot&&!shot){
        shot={x:rand(.33,1.08)*W,y:rand(-.085,.195)*H,time:t,speed:rand(.8,1.23),angle:rand(.36,.62)};
        nextShot=t+rand(5,10);
      }
      if(shot){
        const q=(t-shot.time)/shot.speed,len=clamp(W*.15,85,290);
        const xx=shot.x-len*q*2.3,yy=shot.y+len*q*2.3*shot.angle;
        const strength=sin(clamp(q)*PI)**1.5*haze;
        const gr=sky.createLinearGradient(xx,yy,xx+len,yy-len*shot.angle);
        gr.addColorStop(0,'#fff2d2');gr.addColorStop(.23,'#ffcf97aa');gr.addColorStop(1,'#adb9ff00');
        drawPath(sky,[[xx,yy],[xx+len,yy-len*shot.angle]],strength,1.25,gr);
        drawPath(sky,[[xx,yy],[xx+len,yy-len*shot.angle]],strength*.11,4.7,gr);
        flare(sky,xx,yy,13,'#ffd993',strength);
        if(q>1)shot=null;
      }
    }
    sky.restore();
  }
  function drawDust(){
    magic.save();magic.globalCompositeOperation='lighter';
    for(const m of motes){
      const x=m.x+dx*1.55+sin(t*.41+m.o)*14,y=H-((m.y+t*m.speed)%(H*.84))+dy;
      const a=pow(.5+.5*sin(t*.82+m.o*2),2)*.65;
      light(magic,x,y,m.r*8,'#ffb555',a*.41);
      point(magic,x,y,m.r,'#ffda8c',a);
    }
    magic.restore();
  }

  // Dust wraps behind the flap, with a few glints crossing the edges in front.
  function orbit(){
    if(!coverBox)measureCover();
    if(!coverBox)return;
    const alpha=haloTime?1-ease((t-haloTime)/.75):ease(t/1.45);
    if(!alpha)return;
    const {x,y,w}=coverBox;
    const a=w*(mobile?.716:.821),b=w*.179;
    for(const ctx of [sky,magic]){
      ctx.save();ctx.translate(x+dx*.45,y+dy*.55+sin(t*.95)*w*.012);ctx.rotate(-.245);
      ctx.globalCompositeOperation='lighter';
    }
    for(const p of glitter){
      const u=p.q-t*p.speed;
      const xx=a*cos(u)*p.depth,yy=b*sin(u)+w*p.height;
      const side=clamp((abs(xx)/w-.4)*4.5);
      const front=sin(u)>0&&abs(xx)>w*.38;
      const ctx=front?magic:sky;
      const bright=(.2+.8*pow(.5+.5*sin(p.o+t*1.72),1.7))*alpha*(.15+.85*side);
      const r=p.size*clamp(w/340,.72,1.22);
      if(p.big){
        flare(ctx,xx,yy,clamp(w*.043,8,20), '#ffcb77',bright);
      }else {
        if(r>.75)light(ctx,xx,yy,r*6,'#ffbe51',bright*.52);
        point(ctx,xx,yy,r,'#ffda90',bright);
      }
    }
    for(let i=0;i<4;i++){
      const rad=a*(1-.027*i),reach=b*(.83+.09*i);
      sky.globalAlpha=alpha*[.38,.19,.13,.09][i];
      sky.strokeStyle='#fcd598';sky.lineWidth=i===0?.85:.57;
      sky.beginPath();sky.ellipse(0,0,rad,reach,-.02+i*.012,-.98,TAU-.99);sky.stroke();
    }
    for(let i=0;i<6;i++){
      const sx=[-.645,.655,-.568,.588,-.54,.475][i]*w,sy=[-.205,.189,.14,-.135,-.303,.34][i]*w;
      const size=[.044,.048,.028,.031,.024,.025][i]*w;
      flare(sky,sx,sy,size*(.8+.35*sin(t*2.3+i*3)), '#ffc573',alpha);
      light(sky,sx,sy,size*1.65,'#ffca7f',.22*alpha);
    }
    sky.restore();magic.restore();
  }
  // Reflections have a sharp broken image under the skyline and a softer
  // vertical path of glints on the facets that face each shell.
  const diffusion=canvas(1);
  function ripple(){
    const height=H-shore;
    const landScale=land.canvas.height/H,fireScale=fire.canvas.height/H;
    water.save();water.setTransform(1,0,0,1,0,0);
    const ww=water.canvas.width,hh=water.canvas.height;
    water.clearRect(0,0,ww,hh);
    water.globalCompositeOperation='source-over';
    const count=min(160,ceil(hh/(quality<.6?2.8:1.7)));
    if(photo.naturalWidth)for(let i=0;i<count;i++){
      const q=i/count,d=floor(q*hh),dh=floor((i+1)*hh/count)-d;
      const ripple=sin(112*q+t*1.77)+.5*sin(88*q-t*2.3)+.4*sin(395*q+t*3.1);
      const shift=(1.06+3.3*q)*ripple*wp;
      const source=clamp(shore+height*q+q*.71*sin(70*q+t*1.18),shore,H-.5);
      water.drawImage(land.canvas,0,source*landScale,land.canvas.width,min(dh/wp*landScale,(H-source)*landScale),shift-9,d,ww+18,dh);
    }
    if(burstMask){
      water.globalCompositeOperation='lighter';
      // An inexpensive low-pass pass removes the fine streaks before stretching
      // the reflected light. Never read pixels back from the live canvas.
      const spread=quality>.56;
      if(spread){
        const w=min(440,ceil(W*.46)),h=min(84,ceil(height*.53));
        if(diffusion.canvas.width!==w||diffusion.canvas.height!==h){
          diffusion.canvas.width=w;diffusion.canvas.height=h;
        }
        diffusion.clearRect(0,0,w,h);
        diffusion.drawImage(fire.canvas,0,0,fire.canvas.width,shore*fireScale,0,0,w,h);
      }
      for(let i=0;i<count;i++){
        const q=i/count,d=floor(q*hh),dh=floor((i+1)*hh/count)-d;
        const wav=sin(108*q+t*2.1)+.7*sin(76*q-t*2.6)+sin(357*q+t*2.13);
        const shift=(.8+q*6.3)*wav*wp;
        const s=clamp(1-pow(q,.91)*1.01+q*wav*.016,0,.998);
        const y=s*shore,slit=min(shore-y,2+q*6);
        const sparkle=.86+.32*sin(i*47+t*3.3)+.29*sin(i*12+t*2.37);
        const opacity=(.74-.16*q)*sparkle;
        water.globalAlpha=clamp(opacity);
        water.drawImage(fire.canvas,0,y*fireScale,fire.canvas.width,fireScale*slit,shift,d,ww,dh);
        if(spread){
          const src=diffusion.canvas;
          const mid=clamp(s+.057*sin(51*q+t*1.54)+wav*.026);
          water.globalAlpha=clamp(opacity*.54);
          water.drawImage(src,0,max(0,mid*src.height-2),src.width,4,shift*1.54,d,ww,dh+1);
        }
      }
    }
    water.restore();
    water.save();water.globalCompositeOperation='lighter';
    if(burstMask)night.drawGleams?.(water,height,t);
    for(let i=0;i<45;i++){
      const pos=(i*.754877666)%1;
      const x=(.5+.48*sin(i*17.14))*W+sin(i*71+t*.67)*5;
      const a=pow(.5+.5*sin(i*12.2+t*2.2),4)*.48;
      const y=pos*height*.94;
      light(water,x,y,2+pos*13,'#ffdca3',a,1+pos*1.1);
      if(i%11===0)flare(water,x,y,6.5,'#ffd89a',a);
    }
    water.restore();
  }
  const particles=[];
  function scatter(x,y,n=140,power=1,pink=false) {
    const colors=pink?['#ff89ae','#ffd9dc','#ffc094']:['#ffe2a7','#ffffee','#ffb985'];
    for(let i=0;i<n*quality;i++){
      const angle=random()*TAU,v=rand(14,250)*power;
      particles.push({x,y,vx:v*cos(angle),vy:v*sin(angle)-8*power,age:0,life:rand(.4,1.94),r:rand(.5,2.1),color:colors[i%3]});
    }
    if(particles.length>1400)particles.splice(0,particles.length-1400);
  }
  function hearts(x,y){
    for(let j=0;j<21;j++){
      const a=rand(-2.9,-.24),v=rand(42,166);
      particles.push({heart:true,x,y,vx:v*cos(a),vy:v*sin(a)-24,age:0,life:rand(.95,2.19),r:rand(2.8,7.2),
        color:['#ffb0c4','#ff8eac','#ffdfdd'][j%3],angle:rand(-.45,.45)});
    }
    scatter(x,y,36,.53,true);
  }
  function sparks(dt){
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.age+=dt;
      const s=p.age/p.life;
      if(s>1){particles.splice(i,1);continue}
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      p.vy+=(p.heart?6:48)*dt;
      p.vx*=exp(-1.25*dt);p.vy*=exp(-1.04*dt);
      const a=ease(1-s)*min(s*12,1);
      light(magic,p.x,p.y,p.r*(p.heart?2.5:6),p.color,a*.39);
      if(p.heart)heart(magic,p.x,p.y,p.r*(.85+.15*sin(s*8)),a,p.color,p.angle);
      else point(magic,p.x,p.y,p.r,p.color,a);
    }
  }
  function frame(stamp){
    requestAnimationFrame(frame);
    if(document.hidden||W<=0)return;
    let delta=last?(stamp-last):16.67;
    const calm=!burstMask&&particles.length===0&&!['match','hug','show','countdown'].includes(scene);
    if(last&&delta<1000/(calm?(reduced?26:46):65))return;
    last=stamp;
    if(!calm&&delta>0&&delta<160){
      average=average*.93+delta*.07;
      if(++frameCount>=44){
        frameCount=0;
        if(average>28)quality=max(.43,quality-.14);
        else if(average<20)quality=min(1,quality+.055);
      }
    }
    const dt=min(.12,delta/1000);
    t+=dt;
    const follow=1-exp(-dt*3.6);
    dx+=(cursorX-dx)*follow;dy+=(cursorY-dy)*follow;
    sky.clearRect(0,0,W,H);magic.clearRect(0,0,W,H);
    sky.globalAlpha=1;magic.globalAlpha=1;
    drawStars();drawDust();
    if(scene==='cover'&&!night.visiting)orbit();
    night.onFrame?.(t,dt,dx,dy);
    night.drawFire?.(dt);
    sparks(dt);
    if(t-lastLake>(burstMask?.025:.043)){ripple();lastLake=t}
  }
  function move(e){
    if (reduced)return;
    cursorX=(.5-e.clientX/W)*22;
    cursorY=(.5-e.clientY/H)*16;
    if(scene==='cover'&&coverBox&&!haloTime){
      const box=$('cover').querySelector('.hover-space');
      box.style.translate=cursorX*.23+'px '+cursorY*.32+'px';
    }
  }
  addEventListener('pointermove',move,{passive:true});
  addEventListener('pointerdown',move,{passive:true});
  addEventListener('pointerout',e=>{if(!e.relatedTarget)cursorX=cursorY=0});
  addEventListener('resize',resize);
  addEventListener('orientationchange',()=>setTimeout(resize,240));
  document.addEventListener('visibilitychange',()=>{last=0});
  resize(); requestAnimationFrame(frame);
  return night;
})();
