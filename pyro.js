'use strict';
const Fireworks = ((N)=>{
  const {clamp,ease,TAU,light,flare,canvas,point}=N;
  const {sin,cos,sqrt,pow,exp,max,min,abs,PI,ceil,floor} = Math;
  // Scheduled shells have independent random streams. Their shape, palette and
  // trajectory cannot be changed by another phone's refresh rate or touches.
  let random=Math.random;
  const rand=(lo,hi)=>lo+(hi-lo)*random();
  function seeded(number,run){
    const previous=random;
    let state=(20270101+Math.imul(1103,number))>>>0;
    random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    try{return run()}finally{random=previous}
  }
  const surface=N.fire;
  const trails=canvas(1);
  const colors={
    willow:['#ffb855','#ffcb73','#ffe7a0','#fff2cd'],
    fall:['#ffb343','#ff9e43','#ffd879','#ffeea2'],
    bloom:['#ff6fbd','#fb88aa','#ffa2cd','#ffcadd'],
    violet:['#b68aff','#9767ff','#ec99ff','#ffadf3'],
    ice:['#72bbff','#a7d6ff','#d6edff','#fffaff'],
    heart:['#ff668d','#ff96a6','#ffc4bd','#ffc5de'],
    goldheart:['#ffaf58','#ffdf94','#ffb77c','#fff3c8'],
    double:['#ffca75','#ff8e85','#f9a5d8','#fff6d9']
  };
  const pick=arr=>arr[(random()*arr.length)|0];
  const tint=(kind)=>pick(colors[kind]||colors.willow);
  const shells=[],embers=[],lights=[],smoke=[],stars=[],scheduled=[],comets=[];
  let W,H,S,base,unit,detail,ratio,painting=false,settle=0,film=null,words=null;
  let lastManual=-10, purged=0;
  function resize(){
    const oldW=W||N.W,oldH=H||N.H;
    W=N.W;H=N.H;S=min(W,H*1.04);base=N.shore;
    unit=clamp(S/645,.70,1.45);
    detail=clamp(S/740,.8,1.15);
    ratio=min(N.px,1.55);
    trails.canvas.width=ceil(W*ratio);trails.canvas.height=ceil(H*ratio);
    trails.setTransform(ratio,0,0,ratio,0,0);
    trails.lineCap='round';trails.lineJoin='round';
    surface.lineCap='round';
    // Targets are normalized, existing sparks follow the new view if the phone is rotated.
    const rx=W/oldW,ry=H/oldH;
    for(const p of [...stars,...embers,...smoke,...lights,...comets]){
      p.x*=rx;p.y*=ry;
      if('vx' in p){p.vx*=rx;p.vy*=ry}
    }
    for(const s of shells){s.x*=rx;s.y*=ry;s.startX*=rx;s.startY*=ry;s.tx*=rx;s.ty*=ry}
    if(words)words.fit();
  }
  // The smoke texture is generated in memory. Dissipating smoke stays dim after the flash.
  const puff=(()=>{
    const c=canvas(126);c.globalCompositeOperation='lighter';
    for(let i=0;i<68;i++){
      const a=rand(0,TAU),r=rand(4,42);
      light(c,63+cos(a)*r,63+sin(a)*r*.89,rand(9,30),'#c8b5c1',rand(.043,.19));
    }
    return c.canvas;
  })();
  function haze(x,y,r,alpha,color,life=rand(1.85,3.45)){
    if(smoke.length>190)return;
    smoke.push({x,y,r,alpha,life,color,age:0,vx:rand(1,8),vy:rand(-10,-2)});
  }
  function drawSmoke(dt){
    for(let i=smoke.length-1;i>=0;i--){
      const p=smoke[i];p.age+=dt;
      const q=p.age/p.life;
      if(q>=1){smoke.splice(i,1);continue}
      p.x+=dt*p.vx;p.y+=dt*p.vy;
      const r=p.r*(.37+q*.88),a=pow(1-q,2)*p.alpha;
      light(surface,p.x,p.y,r*1.32,p.color,a*.49);
      surface.globalAlpha=clamp(a*.88);
      surface.drawImage(puff,p.x-r,p.y-r,2*r,2*r);
    }
  }
  const playhead=()=>film?.epoch!=null?max(0,(Date.now()-film.epoch)/1000):N.t-(film?.start||0);
  const clock=()=>film?.epoch!=null?playhead():N.t;
  function after(sec,perform){scheduled.push({at:clock()+sec,perform})}
  function spark(x,y,color,vx,vy,life,r,gravity,drag=1.2){
    if(embers.length>2100*N.quality)return;
    embers.push({x,y,color,vx,vy,life,r,gravity,age:0,frequency:rand(8,40),drag,seed:rand(0,TAU)});
  }
  function glitter(x,y,count,speed,palette='willow',life=.8,gravity=107){
    for(let i=0;i<count*N.quality;i++){
      const a=random()*TAU, v=rand(.07,1.25)*speed;
      spark(x,y,tint(palette),cos(a)*v,sin(a)*v,rand(.42,1.23)*life,rand(.45,1.6)*unit,gravity);
    }
  }
  function fuse(x,y,intensity,dt){
    const r=unit*intensity;
    for(let i=0;i<dt*intensity*145*N.quality;i++){
      const theta=random()*TAU, v=rand(36,260)*r;
      spark(x,y,tint('willow'),cos(theta)*v,sin(theta)*v-34,rand(.12,.52),rand(.7,1.4)*unit,270,2.9);
    }
    if(random()<dt*12)haze(x,y,rand(16,39)*r,.39,'#ecbb72',1.3);
    const m=N.magic;
    m.save();m.globalCompositeOperation='lighter';
    light(m,x,y,68*r,'#ff9121',.55);
    light(m,x,y,23*r,'#ffaf34',.87);
    flare(m,x,y,rand(17,39)*r,'#ffce7e');
    for(let i=0;i<7*intensity;i++){
      const a=rand(0,TAU),v=rand(8,53)*r;
      N.drawPath(m,[[x,y],[x+v*cos(a),y+v*sin(a)]],rand(.28,.95),rand(.5,1.45),'#fff4bc');
    }
    m.restore();
  }
  const reflected={
    heart:'#ff7896',goldheart:'#ffbd62',ice:'#7fbaff',double:'#ff9279',
    willow:'#ffb454',fall:'#ffa54d',violet:'#bd88ff',bloom:'#ff75ab'
  };
  function flash(x,y,r,color,scale=1,kind='',drift=0){
    lights.push({x,y,r,color,scale,age:0,mirror:reflected[kind],drift});
    const a=rand(0,TAU);
    for(let n=0;n<8*N.quality;n++){
      const d=rand(.06,.59)*r;
      haze(x+d*cos(a+n*2.4),y+d*sin(a+n*2.4),r*rand(.21,.5),.3*scale,color);
    }
  }
  function illuminate(dt){
    for(let i=lights.length-1;i>=0;i--){
      const p=lights[i];p.age+=dt;
      if(p.age>(p.mirror?2.94:1.56)){lights.splice(i,1);continue}
      if(p.age>1.56)continue;
      const a=exp(-p.age*7.6)*p.scale*(N.reduced?.36:1);
      const shine=p.scale*exp(-p.age*2.7);
      // The upper bloom and the horizon spill are mirrored by the same water renderer.
      light(surface,p.x,p.y,p.r*2.75,p.color,a*.53);
      light(surface,p.x,p.y,p.r*1.23,p.mirror||p.color,shine*.36);
      light(surface,p.x,p.y,p.r*.36,'#fff1c4',a*.57);
      light(surface,p.x,base*.91,p.r*2.2,p.mirror||p.color,shine*.32,p.r*.58);
      light(surface,p.x,base-2,p.r*.76,p.color,a*.38,p.r*.16);
      flare(surface,p.x,p.y,p.r*.55,'#ffffec',a*.8);
    }
  }
  // At low viewing angles a burst catches hundreds of different sloping
  // facets on its way to the viewer. The twin hearts carry their own ribbons
  // of rose and amber with them as they drift towards each other.
  function drawGleams(c,h,t){
    for(const p of lights){
      if(!p.mirror)continue;
      const a=min(p.scale,1)*(1-ease((p.age-.54)/2.4))*(.88+.12*exp(-p.age*3.5));
      if(a<.025)continue;
      const x=p.x+p.drift*ease((p.age-.2)/1.81);
      const radius=p.r*(.67+.41*ease(p.age/.92));
      const y=h*clamp(.83-p.y/base*.7,.14,.81);
      light(c,x,y,radius*1.16,p.mirror,a*.28,h*.93);
      light(c,x,h*.33,radius*.44,p.mirror,a*.38,h*.69);
      light(c,x,h*.09,radius*.8,p.mirror,a*.26,h*.16);
      const off=p.x*.137+p.y*.081;
      const count=floor((N.mobile?82:131)*N.quality);
      for(let i=0;i<count;i++){
        const depth=(i*.618034)%1,z=i*16.4+off;
        const spread=sin(z)*sin(z*2.05);
        const px=x+spread*radius*(.42+.66*depth)+sin(z*.37+t*1.53)*(1+depth*6);
        const py=h*depth+sin(z+t*1.03)*(1+depth*1.6);
        const twinkle=.5+.5*sin(z*6.72+t*(1.45+sin(z)*.64));
        const brightness=a*(1-abs(spread)*.72)*(1-depth*.71)*twinkle;
        if(brightness<.033)continue;
        const length=radius*(.064+depth*.12)*(.92+sin(z*3.1)*.57);
        light(c,px,py,length*1.77,p.mirror,brightness,1.45+depth*1.57);
        if(brightness>.15)light(c,px,py,length,p.color,brightness*1.4,.81+depth*.76);
      }
    }
  }
  function launch(x,y,size,kind,options={}){
    const tx=x*W,ty=y*H;
    const sx=options.start?.x??clamp(tx+rand(-.12,.12)*W,W*.13,W*.87),sy=options.start?.y??base;
    const life=options.flight||rand(.92,1.19);
    const shell={x:sx,y:sy,startX:sx,startY:sy,tx,ty,size,kind,age:0,life,drift:rand(-.05,.05)*S,options};
    if(options.hit!=null&&film){
      shell.age=clamp(playhead()-options.hit+life,0,life);
      if(shell.age>=life-.001){
        explode(shell,max(0,playhead()-options.hit));
        return;
      }
      const q=shell.age/life;
      shell.x+= (tx-sx)*q*(1.65-.65*q)+shell.drift*sin(q*PI);
      shell.y+= (ty-sy)*q*(1.65-.65*q);
    }
    shells.push(shell);
    Soundtrack.launch(size*3.8);
    if(!options.start)light(trails,sx,sy,33*unit,'#ffb65c',.88);
  }
  function streak(ctx,x,y,tx,ty,color,width,alpha){
    ctx.globalAlpha=clamp(alpha);ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
  }
  // A rising fan viewed across the far shore. Its golden arcs fill the lower
  // field during the finale while the large shells are bursting overhead.
  function fan(x,height,count,turn=0,accent=false){
    const origin=x*W;
    const radius=height*H;
    const width=min(radius*.66,W*.15);
    flash(origin,base,radius*.56,accent?'#ff9ac2':'#ffaf49',.55);
    const rays=max(5,floor(count*N.quality));
    for(let i=0;i<rays;i++){
      const u=2*i/(rays-1)-1;
      const life=rand(1.16,1.72);
      const peak=rand(.78,1.04)*radius*(1-.28*u*u);
      const t=rand(.97,1.17);
      comets.push({x:origin+rand(-.9,.9),y:base-.5,vx:(u+turn)*width/t,vy:-2*peak/t,
        g:2*peak/(t*t),age:-.084*abs(u),life,r:rand(.61,1.27)*unit,color:tint(accent?'bloom':'willow')});
    }
    Soundtrack.launch(.52);
  }
  function fanning(dt){
    for(let i=comets.length-1;i>=0;i--){
      const p=comets[i];p.age+=dt;
      if(p.age<0)continue;
      if(p.age>=p.life){comets.splice(i,1);continue}
      const prevX=p.x,prevY=p.y;
      p.x+=p.vx*dt;p.y+=p.vy*dt+.5*p.g*dt*dt;
      p.vy+=p.g*dt;
      const a=1-ease((p.age/p.life-.39)/.61);
      streak(trails,prevX,prevY,p.x,p.y,p.color,p.r*2.8,a*.18);
      streak(trails,prevX,prevY,p.x,p.y,p.color,p.r*.98,a*.85);
      light(surface,p.x,p.y,p.r*9.5,p.color,a*.68);
      point(surface,p.x,p.y,p.r,'#fff2ce',a);
      if(random()<dt*22*N.quality){
        const k=random();
        spark(prevX*k+p.x*(1-k),prevY*k+p.y*(1-k),p.color,rand(-11,11),rand(-2,22),
          rand(.31,.82),p.r*.94,73*unit);
      }
    }
  }
  function explode(p,late=0){
    if(late>2.7)return;
    const first=stars.length;
    const run=()=>burst(p.tx,p.ty,p.size*S,p.kind,{...p.options,late});
    if(p.options.seed!=null)seeded(p.options.seed,run);else run();
    if(late>.06){
      // On re-entry reconstruct only the visible embers of a missed shell.
      for(let i=first;i<stars.length;i++)stars[i].catchup=late;
    }
  }
  function ascend(dt){
    for(let i=shells.length-1;i>=0;i--){
      const p=shells[i],previousAge=p.age;
      p.age=p.options.hit!=null&&film?max(0,playhead()-p.options.hit+p.life):p.age+dt;
      // A suspended tab can come back several cues further into the live show.
      // Never draw the flight across the time the viewer was away.
      if(abs(p.age-previousAge)>.14){
        if(p.age>=p.life){
          shells.splice(i,1);explode(p,p.age-p.life);continue;
        }
        const before=clamp((p.age-.016)/p.life),f=before*(1.65-.65*before);
        p.x=p.startX+(p.tx-p.startX)*f+p.drift*sin(before*PI)+sin(before*26)*unit;
        p.y=p.startY+(p.ty-p.startY)*f;
      }
      const q=clamp(p.age/p.life),travel=q*(1.65-.65*q);
      const endX=p.startX+(p.tx-p.startX)*travel+p.drift*sin(q*PI)+sin(q*26)*unit;
      const endY=p.startY+(p.ty-p.startY)*travel;
      const strength=(1-q*.53);
      streak(trails,p.x,p.y,endX,endY,'#ffae33',4.25*unit,strength*.52);
      streak(trails,p.x,p.y,endX,endY,'#fff3c9',1.57*unit,strength);
      for(let j=0;j<dt*195*N.quality;j++){
        const a=random();
        spark(p.x+(endX-p.x)*a,p.y+(endY-p.y)*a,tint('willow'),rand(-12,12)*unit,rand(10,54),rand(.25,1),rand(.5,1.56)*unit,54);
      }
      if(random()<dt*17)haze(p.x,p.y,rand(11,23)*unit,.24,'#ffda8b',1.45);
      p.x=endX;p.y=endY;
      const launchProp=p.options.start;
      if(launchProp?.model?.naturalWidth&&q<.67){
        const g=N.magic, k=launchProp.scale*pow(1-q/.72,2.3);
        g.save();g.globalAlpha=1-ease((q-.36)/.29);
        g.drawImage(launchProp.model,p.x-44.5*k,p.y-143*k,89*k,k*237);
        light(g,p.x,p.y+4*k,44*unit,'#ffb64d',.89);
        flare(g,p.x,p.y,22*unit,'#fff2b3');g.restore();
      }
      light(surface,p.x,p.y,50*unit,'#ff8d2d',.57);
      light(surface,p.x,p.y,16*unit,'#fff399',1);
      flare(surface,p.x,p.y,rand(11,21)*unit,'#fff2bc');
      if(q===1){
        shells.splice(i,1);explode(p,max(0,p.age-p.life));
      }
    }
  }
  // Stars are launched into a projected sphere. Linear drag and gravity are integrated
  // analytically over each frame so that a lower frame rate changes density, not height.
  function streamer(x,y,vx,vy,color,end,life,r,drag,gravity,kind,shift=0){
    const limit=max(550,1460*N.quality);
    if(stars.length>limit)stars.splice(0,28);
    stars.push({x,y,vx,vy,color,end,life,r,drag,gravity,kind,shift,age:0,
      seed:rand(0,TAU),frequency:rand(12,29),wind:rand(1.1,4),lastGlitter:0});
  }
  const heartArc=(()=>{
    const table=[[0,-.421875,0]];
    let total=0;
    for(let i=1;i<=512;i++){
      const a=i*TAU/512;
      const u=pow(sin(a),3),v=(-13*cos(a)+5*cos(2*a)+2*cos(3*a)+cos(4*a)-1.75)/16;
      const [px,py]=table[i-1];
      total+=Math.hypot(px-u,py-v);
      table.push([u,v,total]);
    }
    for(const pt of table)pt[2]/=total;
    return table;
  })();
  function burst(x,y,r,kind='willow',opts={}){
    const isHeart=kind==='heart'||kind==='goldheart';
    const cascade=kind==='fall',gold=kind==='willow'||cascade;
    const layer=kind==='double',ice=kind==='ice';
    const color=tint(kind);
    const intensity=clamp(r/S*3.4,.43,1.18);
    const size=unit*(intensity*.5+.5);
    if(!(opts.late>.15)){
      flash(x,y,r,color,intensity,kind,opts.shift);
      Soundtrack.boom(intensity*(opts.soft?.5:1));
      glitter(x,y,77*intensity,r*.7,kind,.91,65*unit);
    }else if(opts.late<2.7){
      // A late viewer still sees the reflection, without replaying the bang.
      lights.push({x,y,r,color,scale:intensity,age:opts.late,mirror:reflected[kind],drift:opts.shift||0});
    }
    if(isHeart){
      // Place two shells on opposing trajectories and keep the contour distinct during drift.
      const count=floor(N.quality*detail*244);
      let j=1;
      for(let i=0;i<count;i++){
        // Arc length spacing keeps the jewel at the tip as fine as the lobes.
        const d=(i+random()*.54)/count;
        while(heartArc[j][2]<d)j++;
        const [x1,y1,s1]=heartArc[j-1],[x2,y2,s2]=heartArc[j];
        const step=(d-s1)/(s2-s1);
        const k=i%6===0?rand(.83,.949):rand(.983,1.023);
        const u=(x1+(x2-x1)*step)*k,v=(y1+(y2-y1)*step)*k;
        streamer(x,y,r*u*3.1,r*v*3.1,tint(kind),i%4?tint(kind):'#fff2ca',
          rand(2.23,3.3),rand(.89,1.89)*size,3.04,r*.18,kind,opts.shift||0);
      }
      return;
    }
    const count=floor(clamp((cascade?145:248)*detail*intensity*N.quality,52,335));
    const rotation=random()*TAU;
    for(let i=0;i<count;i++){
      const phi=rotation+2.39996323*i+rand(-.04,.04);
      const z=1-2*(i+.5)/count;
      let projection=sqrt(1-z*z);
      const edge=!cascade&&i%6===0, core=!cascade&&i%5===0;
      const depth=1+z*.12;
      if(edge)projection=1;
      let radius=r*projection*(edge?rand(.96,1.035):rand(.82,1.09))*depth;
      let drag=gold?rand(1.1,1.36):rand(1.44,1.73);
      let gravity=r*(gold?rand(.44,.63):rand(.34,.5));
      let life=gold?rand(2.48,4.15):rand(1.62,2.78);
      let weight=rand(.64,1.47)*size*depth;
      let c=tint(kind),end=gold?'#ff9a30':tint(kind);
      if(core){radius*=rand(.41,.81);life*=.69;weight*=.81;c=ice?'#fff6dd':tint('willow')}
      if(kind==='bloom')end=tint('violet');
      if(kind==='violet')end=tint('bloom');
      if(ice&&i%8===0){weight*=1.52;life*=1.14;end='#fffddc'}
      let v0=radius*drag/(1-exp(-drag*1.34));
      let vx=cos(phi)*v0,vy=sin(phi)*v0;
      if(cascade){
        const angle=rand(-1.43,1.43);
        const speed=r*rand(1.17,1.79);
        vx=sin(angle)*speed;vy=-cos(angle)*speed*rand(.65,1.12);
        gravity=r*rand(.69,1);life=rand(3,4.26);drag=rand(1.28,1.63);
        weight*=1.12;
      }
      streamer(x,y,vx,vy,c,end,life,weight,drag,gravity,kind);
    }
    if((layer||opts.big)&&!(opts.late>.32)){
      after(.32,()=>{
        const n=floor(110*N.quality*detail);
        for(let i=0;i<n;i++){
          const a=i/n*TAU+rand(-.02,.02),v=r*rand(.68,1.03);
          streamer(x,y,v*cos(a),v*sin(a),layer?tint('ice'):tint('willow'),'#ffeabc',rand(1.2,2.15),rand(.9,1.4)*size,1.66,r*.38,'inner');
        }
        flash(x,y,r*.48,'#ffdeab',.69);
      });
    }
    if((kind==='bloom'||kind==='violet'||opts.big)&&!opts.soft&&!(opts.late>.6)){
      // Delayed crackle clusters break at the tips of the larger shells.
      const clusters=opts.big?13:7;
      const offset=random()*TAU;
      for(let j=0;j<clusters;j++){
        const a=offset+TAU*(j+random()*.4)/clusters,reach=rand(.68,.96)*r;
        const xx=x+cos(a)*reach,yy=y+sin(a)*reach+r*.17;
        after(rand(.86,1.3),()=>{
          if(yy<0||yy>base)return;
          const c=tint(kind);
          glitter(xx,yy,24,r*.21,kind,.94,48*unit);
          lights.push({x:xx,y:yy,r:r*.12,color:c,scale:.42,age:0});
        });
      }
    }
    if(ice){
      const f=rand(0,TAU);
      for(let j=0;j<12;j++){
        const a=j*TAU/12+f;
        for(let k=0;k<6*N.quality;k++){
          const angle=a+rand(-.025,.025),v=r*rand(1.47,2.14);
          streamer(x,y,cos(angle)*v,sin(angle)*v,'#fcffff','#67baff',rand(1.92,2.55),size*1.37,1.44,r*.35,'ice');
        }
      }
    }
  }
  // Reconstruct just the visible length of each burning trail after a frame
  // gap. Integrate backwards from the current velocity rather than drawing a
  // straight line from a shell's old position several seconds in the past.
  function redrawTrail(p,r,color,a,heart){
    if(heart&&p.age>1.41)return;
    const history=min(p.age,heart?.42:.71);
    const n=N.quality>.6?7:4;
    const terminal=p.gravity/p.drag;
    let x=p.x,y=p.y;
    for(let i=1;i<=n;i++){
      const delay=history*i/n,k=(exp(p.drag*delay)-1)/p.drag;
      const drift=p.shift*(ease((p.age-.2)/1.81)-ease((p.age-delay-.2)/1.81));
      const px=p.x-p.vx*k-drift,py=p.y-(p.vy-terminal)*k-terminal*delay;
      const alpha=a*exp(-delay*4.1)*(heart?.48:.93);
      streak(trails,px,py,x,y,color,r*1.14,alpha);
      if(i<5&&p.r>unit)streak(trails,px,py,x,y,color,r*3.6,alpha*.13);
      x=px;y=py;
    }
  }
  function moveStars(step){
    for(let i=stars.length-1;i>=0;i--){
      const dt=step+(stars[i].catchup||0);
      stars[i].catchup=0;
      const p=stars[i],age=p.age+=dt,u=age/p.life;
      if(u>=1||p.y>base+21){
        stars.splice(i,1);continue;
      }
      const priorX=p.x,priorY=p.y;
      const d=exp(-p.drag*dt),f=(1-d)/p.drag;
      const terminal=p.gravity/p.drag;
      const wind=p.wind*sin(p.seed+age*3.9);
      const shift=p.shift*(ease((age-.2)/1.81)-ease((age-dt-.2)/1.81));
      p.x+=p.vx*f+wind*dt+shift;
      p.y+=p.vy*f+terminal*(dt-f);
      p.vx*=d;p.vy=(p.vy-terminal)*d+terminal;
      const heart=p.kind==='heart'||p.kind==='goldheart';
      const gold=p.kind==='willow'||p.kind==='fall';
      const burn=pow(1-u,heart?.38:.63);
      const twinkle=sin(age*p.frequency+p.seed);
      const flicker=clamp(.8+.27*twinkle+.2*sin(p.seed+age*29),.24,1);
      // Temper the dense first frames without dimming the longer falling trails.
      const separation=.12+.88*ease(age/(heart?.29:.29));
      const a=burn*(age<.48?.96:flicker)*separation;
      const r=p.r*(.67+.33*burn);
      const color=age>.43+p.seed*.092?p.end:p.color;
      const shine=gold?1.12:1;
      if(dt>=.16)redrawTrail(p,r,color,a,heart);
      else if(dt>0&&(!heart||age<.91)){
        const opacity=heart?.46:age>.38?.85:.98;
        streak(trails,priorX,priorY,p.x,p.y,color,r*1.05,opacity*a);
        if(qualityRich()&&p.r>.95*unit&&age<1.29)
          streak(trails,priorX,priorY,p.x,p.y,color,r*3.9,a*.15);
      }
      if(a>.08){
        const hot=heart?1.15:1;
        light(surface,p.x,p.y,r*(heart?10:7.8),color,a*(heart?.55:.57)*shine*separation);
        point(surface,p.x,p.y,r*hot*(.92+twinkle*.15),color,a*1.28);
        if(twinkle>.14||age<.35)point(surface,p.x,p.y,r*.64,'#fffbe0',a*.86);
        if(twinkle>.974&&p.r>unit*1.08)flare(surface,p.x,p.y,r*7.6,color,a);
      }
      if(dt<.16&&age>.055&&random()<dt*(gold?17:heart?4:7)*N.quality*burn){
        const scatter=heart?9:15;
        const scale=rand(.06,.22);
        const jitter=rand(-1.5,1.5)*unit;
        const k=random();
        spark(p.x*k+priorX*(1-k)+jitter,p.y*k+priorY*(1-k)+jitter,color,
          p.vx*scale+rand(-scatter,scatter),p.vy*scale+rand(-scatter,scatter),
          rand(.24,gold?.92:.65),rand(.36,1.08)*unit,rand(27,63)*unit,1.45);
      }
    }
  }
  function qualityRich(){return N.quality>.62}
  function moveEmbers(dt){
    const many=embers.length>640;
    for(let i=embers.length-1;i>=0;i--){
      const p=embers[i];p.age+=dt;
      const q=p.age/p.life;
      if(q>1||p.y>base+10){embers[i]=embers[embers.length-1];embers.pop();continue}
      const x=p.x,y=p.y;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      const drag=exp(-p.drag*dt);p.vx*=drag;p.vy=p.vy*drag+dt*p.gravity;
      const a=clamp((1-q)*1.72)*(.68+.32*sin(p.age*p.frequency+p.seed))*(.25+.75*ease(p.age/.21));
      if(abs(p.vy)+abs(p.vx)>95)streak(trails,x,y,p.x,p.y,p.color,p.r*.81,a*.9);
      if((!many||i%3===0)&&p.r>.87*unit)light(surface,p.x,p.y,6*p.r,p.color,a*.54);
      surface.globalAlpha=a;surface.fillStyle=q<.35?'#fff9d8':p.color;
      const r=p.r*(1.14-.55*q);
      surface.fillRect(p.x-r*.8,p.y-r*.8,r*1.6,r*1.6);
    }
  }

  // A single cloud of motes is reassigned along the actual glyph contours.
  // A small vector heart avoids platform-dependent emoji or missing glyphs.
  function makeMask(word) {
    const cw=1200,ch=300;
    const ctx=canvas(cw,ch);
    ctx.fillStyle='#fff';ctx.strokeStyle='#fff';ctx.lineJoin='round';
    ctx.textBaseline='middle';ctx.textAlign='center';
    if(word==='2027 ♡'){
      ctx.font='500 275px Roman, Georgia, serif';
      ctx.lineWidth=2.3;
      const width=ctx.measureText('2027').width;
      const at=cw*.5-129;
      ctx.fillText('2027',at,142);ctx.strokeText('2027',at,142);
      ctx.save();ctx.translate(at+width/2+145,154);ctx.rotate(-.095);ctx.scale(91,91);
      ctx.beginPath();ctx.moveTo(0,.92);
      ctx.bezierCurveTo(-.18,.7,-1,.15,-1,-.37);
      ctx.bezierCurveTo(-1,-1.09,-.18,-1.1,0,-.45);
      ctx.bezierCurveTo(.18,-1.1,1,-1.09,1,-.37);
      ctx.bezierCurveTo(1,.15,.18,.7,0,.92);ctx.lineWidth=.105;ctx.stroke();ctx.restore();
    }else{
      ctx.font='400 245px Pen, Song, serif';
      ctx.lineWidth=2;
      [...word].forEach((c,i)=>{
        const x=cw/2+(i-(word.length-1)/2)*275;
        ctx.fillText(c,x,ch*.52);ctx.strokeText(c,x,ch*.52);
      });
    }
    const data=ctx.getImageData(0,0,cw,ch).data,pts=[];
    let x0=cw,y0=ch,x1=0,y1=0;
    for(let y=0;y<ch;y+=2)for(let x=0;x<cw;x+=2){
      if(data[4*(y*cw+x)+3]<97)continue;
      x0=min(x,x0);y0=min(y,y0);x1=max(x,x1);y1=max(y,y1);
      pts.push(x,y);
    }
    const glow=canvas(300,75);
    glow.drawImage(ctx.canvas,0,0,300,75);
    glow.globalCompositeOperation='source-in';
    glow.fillStyle=word==='新年快乐'?'#ffae8c':'#ffbd67';
    glow.fillRect(0,0,300,75);
    return {pts,glow:glow.canvas,x:(x0+x1)*.5,y:(y0+y1)*.5,width:max(1,x1-x0),height:max(1,y1-y0)};
  }
  let masks;
  const labels=['邰玉琼','新年快乐','2027 ♡'];
  function prepareWords(){
    if(!masks)masks=labels.map(makeMask);
  }
  function typeStars(){
    prepareWords();
    const density=clamp(N.quality,.62,1);
    const total=ceil(clamp(W*4.8,2200,4180)*density);
    const xyz=[];
    const targets=masks.map(({pts,x,y,width})=>{
      const list=[];
      const count=pts.length/2;
      for(let i=0;i<total;i++){
        const index=2*floor(count*(i+random())/total);
        list.push({x:(pts[index]-x+rand(-1.65,1.65))/width,y:(pts[index+1]-y+rand(-1.65,1.65))/width});
      }
      // Coarsely preserve left-to-right order while glints cross individual strokes.
      list.sort((a,b)=>a.x-b.x);
      for(let i=total-1;i>0;i--){
        const to=floor(rand(max(0,i-total*.36),i));
        [list[to],list[i]]=[list[i],list[to]];
      }
      return list;
    });
    for(let i=0;i<total;i++){
      const old=stars.length?pick(stars):null;
      const origin=old&&random()<.68?{x:(old.x-W*.5)/W,y:(old.y-H*.38)/H}:{x:rand(-.55,.55),y:rand(-.4,.43)};
      const a=rand(0,TAU);
      xyz.push({origin,dir:[cos(a),sin(a)],size:rand(.43,1.34),phase:rand(0,TAU),speed:rand(2,6),
        lag:rand(0,.46),color:pick(['#ffd892','#ffbc6c','#fff4c4','#fff8e5','#ffdeab']),swirl:rand(-.22,.22)});
    }
    let widths;
    const fit=()=>{widths=[min(W*.65,H*.65),min(W*.80,H*.84),min(W*.72,H*.73)]};
    fit();
    function draw(time){
      const k=time<4.57?0:time<9.13?1:2;
      const offset=[0,4.57,9.13][k];
      const span=time-offset;
      const fade=ease((time-12.57)/1.44);
      const brightness=(1-fade)*ease(time/.73);
      const scale=widths[k],prev=widths[k-1];
      const cx=W*.5,cy=H*.39;
      const size=clamp(scale/463,.67,1.68);
      const settled=ease((span-1.1)/.91);
      light(surface,cx,cy,scale*.96,'#ff9e56',brightness*.11,scale*.34);
      const mask=masks[k],pixel=scale/mask.width;
      const focus=settled*brightness*ease((4.55-span)/.75);
      const sweep=(span-1.98)*.6-.66;
      if(focus>.01){
        // A faint amber underglow keeps thin strokes legible at low density.
        surface.globalAlpha=focus*(.21+(1-density)*.4);
        surface.drawImage(mask.glow,cx-mask.x*pixel,cy-mask.y*pixel,1200*pixel,300*pixel);
      }
      for(let i=0;i<total;i++){
        const p=xyz[i],from=k===0?p.origin:targets[k-1][i],target=targets[k][i];
        const amount=ease((span-p.lag)/(k===0?1.99:1.49));
        const inv=1-amount;
        const bend=sin(PI*amount);
        const xx=from.x*(k===0?W:prev)*inv+target.x*scale*amount;
        const yy=from.y*(k===0?H:prev)*inv+target.y*scale*amount;
        const spin=p.swirl*scale*bend;
        const x=cx+xx+spin*p.dir[0]+sin(time*p.speed+p.phase)*size*.56+p.dir[0]*fade*scale*.29;
        const y=cy+yy+spin*p.dir[1]+cos(time*p.speed+p.phase)*size*.59+p.dir[1]*fade*scale*.34;
        const shine=sin(time*p.speed+p.phase);
        const glimmer=focus*max(0,1-abs(sweep-target.x)*9.5);
        const a=(.58+.4*shine)*brightness*(.81+.19*settled)+glimmer*.3;
        const r=p.size*size*(.93+.17*shine);
        const color=(k===1&&i%3===0)?'#ffadbc':p.color;
        if(i%3===0)light(surface,x,y,r*5.8,color,a*.45);
        surface.globalAlpha=clamp(a*1.16);surface.fillStyle=color;
        surface.fillRect(x-r,y-r,r*1.88,r*1.88);
        if(i%81===0&&shine>.24)flare(surface,x,y,size*(6+4*shine),'#ffc97a',a);
        if(i%32===0&&glimmer>.15)flare(surface,x,y,size*(6+12*glimmer),'#ffce80',glimmer);
        if(i%13===0&&focus>.15){
          const q=(p.phase/TAU+time*.32)%1;
          const opacity=focus*(1-q)*sin(PI*q)*.82;
          const px=x+q*q*size*13*p.dir[0],py=y+q*q*scale*.16;
          light(surface,px,py,r*4,color,opacity*.56);
          point(surface,px,py,r*.71,color,opacity);
        }
      }
    }
    return {fit,draw};
  }
  // Times below are arrival times in the sky, relative to the first bloom.
  const score=[
    [ 2.85,.252,.38,.21,'willow'], [4.48,.722,.285,.22,'fall'],
    [ 6.33,.49,.315,.257,'double'],
    [ 7.96,.252,.34,.225,'bloom'],[9.25,.726,.278,.245,'violet'],
    [10.58,.46,.334,.28,'ice'],[11.65,.76,.40,.174,'bloom'],
    [12.87,.262,.287,.222,'violet'],[13.75,.59,.335,.227,'bloom'],
    [15.21,.48,.292,.235,'double'],
    [20.76,.151,.411,.142,'ice'],[21.12,.846,.408,.156,'bloom'],
    [21.89,.53,.277,.27,'fall'],
    [22.56,.251,.322,.191,'willow'],[22.84,.78,.335,.19,'willow'],
    [23.58,.39,.255,.207,'double'],[23.85,.68,.258,.24,'fall'],
    [24.30,.16,.37,.14,'willow'],[24.52,.82,.396,.15,'willow'],
    [24.82,.51,.329,.287,'willow'],[25.29,.27,.3,.2,'fall'],
    [25.66,.708,.285,.211,'fall'],[26.08,.48,.308,.285,'willow']
  ];
  function twin(){
    const sep=min(.294*W,.407*H);
    const radius=min(.199*W,.234*H);
    for(const direction of [-1,1]){
      const center=.5*W+direction*sep;
      launch(center/W,.325,radius/S,direction===-1?'heart':'goldheart',{
        start:{x:W*.5+direction*min(.115*W,.22*H),y:base},flight:1.15,
        shift:direction*(radius*.93-sep),hit:17.42,seed:500+direction
      });
    }
  }
  function start({immediate=false,origin=null,finish,epoch=null}={}){
    reset();
    const initial=immediate?0:1.08;
    film={start:N.t+initial,finish,epoch,last:epoch==null?-initial:max(0,(Date.now()-epoch)/1000)};
    const cue=(at,perform,tail=.18)=>scheduled.push({at:epoch==null?film.start+at:at,perform,tail});
    const radius=min(W*.378,H*.336)/S;
    if(immediate)explode({tx:W*.5,ty:H*.335,size:radius,kind:'willow',options:{big:true,seed:1}},playhead());
    else launch(.5,.335,radius,'willow',{big:true,flight:initial,start:origin,seed:1,hit:0});
    for(const [index,[hit,x,y,size,kind]] of score.entries()){
      const flight=.93+((index*13+9)%24)*.01;
      cue(hit-flight,()=>seeded(100+index,()=>launch(x,y,size*(N.mobile?1.105:1),kind,{flight,hit,seed:200+index})),flight+2.7);
    }
    cue(16.27,()=>seeded(499,twin),3.85);
    cue(22.34,()=>{fan(.27,.171,11,-.11);fan(.73,.171,11,.11)});
    cue(23.75,()=>{fan(.39,.236,13,.16);fan(.61,.236,13,-.16)});
    cue(25.38,()=>{fan(.17,.19,10,.22);fan(.5,.275,15);fan(.83,.19,10,-.22)});
    cue(18.96,()=>glitter(W*.5,H*.356,128,S*.33,'heart',1.36,48));
    // Load the font before sampling it, away from the first and last bursts.
    if(document.fonts){
      Promise.all([document.fonts.load('400 60px Pen','邰玉琼新年快乐'),document.fonts.load('500 64px Roman','2027')])
        .then(prepareWords).catch(()=>{});
    }
  }
  function animation(dt){
    const elapsed=film?playhead():0;
    if(film?.epoch!=null){
      const gap=elapsed-film.last;
      film.last=elapsed;
      if(gap>.38){
        dt=clamp(gap,.001,4.5);
        trails.clearRect(0,0,W,H);
        for(const p of stars)p.catchup=(p.catchup||0)+dt;
        moveEmbers(dt);fanning(dt);drawSmoke(dt);illuminate(dt);
        dt=.001;
        trails.clearRect(0,0,W,H);
      }else dt=clamp(gap,0,.38);
    }
    const current=clock();
    for(let i=scheduled.length-1;i>=0;i--){
      if(current<scheduled[i].at)continue;
      const event=scheduled.splice(i,1)[0];
      if(current-event.at<=(event.tail??.35))event.perform();
    }
    if(film&&elapsed>=28.45&&!words)words=typeStars();
    if(film&&elapsed>=42.55){
      const finish=film.finish;
      reset();
      finish?.();
    }
    const active=!!(shells.length||comets.length||stars.length||embers.length||lights.length||smoke.length||words);
    if(active)settle=N.t+.95;
    if(!active&&N.t>settle){
      if(painting){surface.clearRect(0,0,W,H);trails.clearRect(0,0,W,H);painting=false;N.showReflection=false}
      return;
    }
    painting=true;
    N.showReflection=true;
    surface.clearRect(0,0,W,H);
    surface.save();surface.beginPath();surface.rect(0,0,W,base+.4);surface.clip();
    surface.globalCompositeOperation='lighter';
    trails.globalCompositeOperation='destination-out';
    // A periodic stronger decay drops sub-8-bit residue left by canvas blending.
    const sweep=N.t-purged>.73;
    trails.globalAlpha=sweep?.36:1-exp(-dt*(stars.length>700?4.6:3.52));
    if(sweep)purged=N.t;
    if(words&&elapsed>30.05)trails.clearRect(0,0,W,H);
    trails.fillStyle='#000';trails.fillRect(0,0,W,H);
    // Where multiple streaks converge, preserve the hue of their burning cores.
    trails.globalCompositeOperation='source-over';
    ascend(dt);fanning(dt);drawSmoke(dt);illuminate(dt);
    moveStars(dt);moveEmbers(dt);
    surface.globalAlpha=.93;surface.drawImage(trails.canvas,0,0,W,H);
    if(words)words.draw(elapsed-28.45);
    surface.restore();
  }
  function reset(){
    for(const arr of [stars,lights,smoke,embers,shells,scheduled,comets])arr.length=0;
    film=null;words=null;settle=0;painting=false;
    surface.clearRect(0,0,W,H);trails.clearRect(0,0,W,H);
    N.showReflection=false;lastManual=-10;
  }
  function manual(x,y){
    if(N.t-lastManual<.18)return false;
    lastManual=N.t;
    const secret=random()<.15;
    const type=secret?'heart':pick(['willow','fall','ice','bloom','violet','double']);
    launch(clamp(x/W,.036,.964),clamp(y/H,.065,.676),rand(.14,.24),type,{flight:rand(.63,.99)});
    return secret;
  }
  resize();N.drawFire=animation;N.drawGleams=drawGleams;
  return {
    start,reset,resize,launch,fuse,manual,after,burst,
    get elapsed(){return film?playhead():null},
    get live(){return film?.epoch!=null},
    get running(){return !!film},
    get activeCount(){return shells.length+stars.length+embers.length+comets.length},
  };
})(Night);
