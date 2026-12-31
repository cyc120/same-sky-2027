'use strict';
((N,F,audio)=>{
  const {$,clamp,ease,rand,flare,light,point,TAU,drawPath}=N;
  const {cos,sin,max,min,abs,random,floor,ceil,PI,exp}=Math;
  const startTime=Date.parse('2026-11-29T22:55:00+08:00');
  const newYear=Date.parse('2027-01-01T00:00:00+08:00');
  let extras=window.WinterGifts||null;
  const prologue=[
    '宝宝，见字如面。',
    '其实有点可惜，\n今年的最后一天，\n我没能站在你身边。',
    '没办法偷偷牵住你的手，\n没办法在倒数结束的时候抱紧你，\n也没办法趁着烟花升起，\n偷偷亲你一下。',
    '所以，我偷偷准备了一场烟花。',
    '这一次，\n我们隔着屏幕，一起看。'
  ];
  const ourTime=[
    '那天晚上十点五十五分，\n我的世界里，多了一个特别重要的人。',
    '从那以后，\n我开始期待每一次手机亮起，\n开始想念一个不在身边的人，\n也开始认真地期待我们的以后。',
    '这个数字还会一直增加。',
    '我希望它最后大到，\n我们已经懒得数了。'
  ];
  const subtitles=[
    [1,5.2,'此刻，你在看烟花。'],
    [6.2,12.46,'而我更想看的，\n是烟花映在你眼睛里的样子。'],
    [14.15,18.98,'如果我现在就在你身边……'],
    [19.4,24.22,'大概会趁你抬头的时候，\n偷偷亲你一下吧。']
  ];
  const shared=[
    [28.6,33.45,'此时此刻，在距离你很远的地方，'],
    [33.65,38.1,'蔡宇成也在看着这片天空。'],
    [38.2,42.45,'宝宝，我们一起跨年啦。']
  ];
  let sharedFilm=false;
  const whispers=[
    '今天也比昨天更喜欢你一点。',
    '好想把你藏进我的怀里。',
    '见面的时候，记得先抱我。',
    '今晚的月亮和我一样，都在想你。',
    '申请预支一个下次见面的亲亲。',
    '隔着屏幕的喜欢，也有真实的心跳。',
    '我的新年愿望里，有好多好多的你。',
    '有点想你。好吧，是超级想你。',
    '下一次见面，先抱五分钟，不许松手。',
    '如果想念有声音，你那里一定很吵。'
  ];
  const letter=`亲爱的邰玉琼：

新年快乐呀，我的宝宝。

2026年快要结束的时候，
生活偷偷送给了我一份很珍贵的礼物，
就是你。

虽然我们在一起的时间还没有那么长，
可我好像已经习惯了，
开心的时候想告诉你，
委屈的时候想找你，
睡觉之前想听听你的声音。

也会在某些很普通的瞬间，
突然特别特别想你。

比如看到好看的晚霞，
比如路过一家好吃的店，
比如冬天把手揣进口袋的时候，
会想，要是里面还有一只你的手就好了。

其实我偶尔也会有一点贪心。

隔着屏幕说了那么多次想你，
还是想把你抱进怀里。

听了那么多次晚安，
还是想有一天，
可以低头亲亲你的额头，
然后在你耳边说。

新的一年，
希望我的小朋友平安、健康、自由、快乐。

希望你偶尔的小脾气有人哄，
突然的小情绪有人懂，
那些没有说出口的委屈，
也有人愿意慢慢听。

当然啦，
这些事情，我都想亲自来做。

我也希望新的一年，
我们可以少说几次“好想你”，
多说几次“我到楼下了”。

可以一起吃很多顿饭，
走很多条路，
拍很多张照片，
也可以什么都不做，
就安安静静地抱在一起。

如果可以的话，
下一个跨年，
我想把手机放进口袋里。

一只手牵着你，
另一只手把你搂进怀里。

等到零点的时候，
再把今年欠你的那个吻补上。

嗯……
可能还要多亲几下，算是利息。

邰玉琼，

谢谢你出现在我的2026年。

2027年，
还要继续做我最偏爱的小朋友哦。

新年快乐。

我爱你。

——那个隔着很远很远，
也依然很想抱抱你的人
蔡宇成`;
  const root=document.body,all=(selector,parent=document)=>Array.from(parent.querySelectorAll(selector));
  let locked=false,phase='cover',change=null,verse=null,opening=null;
  let free=false,counting=false,midnightSeen=false,hasVisitedIntro=false;
  let bookmark=null;
  let lastTime=null,wallTimer,whisperTimer,previousWhisper=-1;
  let hold=null,progress=0,fuseAt=null,joinedAt=null,safeClick=0;
  let coords={},observer,focusAfter=false;
  const lines=$('lines');
  function makeLetter(){
    for(const text of letter.split('\n\n')){
      const p=document.createElement('p');
      if(text.endsWith('蔡宇成')){
        p.innerHTML='<svg class="postmark" aria-hidden="true"><use href="#postmark"/></svg>';
      }
      for(const line of text.split('\n')){
        const span=document.createElement('span');
        const pieces=line.split('邰玉琼');
        span.append(pieces[0]);
        if(pieces.length>1){
          const name=document.createElement('button');
          name.className='name';name.textContent='邰玉琼';
          span.append(name,pieces[1]);
        }
        if(line.includes('算是利息')&&extras){
          const kiss=document.createElement('button');
          kiss.dataset.gift='kiss';kiss.id='lip';
          kiss.setAttribute('aria-label','藏在利息旁边的吻');
          kiss.innerHTML='<svg><use href="#rouge"/></svg>';
          span.append(kiss);
        }
        p.append(span);
      }
      if(text.includes('揣进口袋')&&extras){
        const frost=document.createElement('button');
        frost.id='ice-note';frost.dataset.gift='mist';
        frost.innerHTML='<svg><use href="#snow"/></svg>窗上起雾了，擦一擦';
        p.append(frost);
      }
      lines.append(p);
    }
  }
  makeLetter();
  function reveal(){
    const spans=all('#lines span');
    for(const span of spans){span.className='';span.style.transitionDelay='0s'}
    $('letter').scrollTop=0;
    $('ticket-stub').classList.remove('tucked');
    if(!('IntersectionObserver' in window)){
      spans.forEach(s=>s.classList.add('shown'));return;
    }
    observer?.disconnect();
    observer=new IntersectionObserver(entries=>{
      let j=0;
      for(const {target,isIntersecting} of entries){
        if(!isIntersecting)continue;
        if(target.id==='ticket-stub'){
          target.classList.add('tucked');observer.unobserve(target);continue;
        }
        target.style.transitionDelay=min(.86,j++*.126)+'s';
        target.classList.add('shown');observer.unobserve(target);
      }
    },{root:$('letter'),rootMargin:'0px 0px -3% 0px',threshold:.05});
    spans.forEach(span=>observer.observe(span));
    observer.observe($('ticket-stub'));
  }
  function whisper(text,duration=3400){
    const box=$('whisper');
    clearTimeout(whisperTimer);
    box.textContent=text;box.classList.add('alive');
    whisperTimer=setTimeout(()=>box.classList.remove('alive'),duration);
  }
  function secret(){
    let index;
    do index=floor(random()*whispers.length);while(index===previousWhisper);
    previousWhisper=index;whisper(whispers[index]);
  }
  // Calendar changes and daylight saving never affect elapsed whole seconds.
  const clocks=all('.timer');
  const units=['天','时','分','秒'];
  for(const button of clocks){
    button.innerHTML=units.map(u=>'<span class="unit"><span></span><small>'+u+'</small></span>').join('');
    let taps=0,prev=0;
    button.addEventListener('click',()=>{
      const tick=performance.now();
      taps=tick-prev<=1300?taps+1:1;prev=tick;
      if(taps===5){
        whisper('怎么啦，在偷偷计算我们还有多久才能见面吗？\n其实我也在等。',5100);
        taps=0;
      }
    });
  }
  const fields=clocks.map(c=>all('.unit span',c));
  function setClock(now){
    const whole=max(0,floor((now-startTime)/1000));
    if(whole===lastTime)return;
    lastTime=whole;
    const numbers=[floor(whole/86400),floor(whole/3600)%24,floor(whole/60)%60,whole%60]
      .map((v,i)=>String(v).padStart(i===0?3:2,'0'));
    for(let j=0;j<clocks.length;j++){
      fields[j].forEach((span,i)=>{
        if(span.textContent===numbers[i])return;
        span.textContent=numbers[i];
        if(clocks[j].getClientRects().length&&!N.reduced){
          span.classList.remove('change');void span.offsetWidth;span.classList.add('change');
        }
      });
      clocks[j].setAttribute('aria-label','我们已经相爱了'+numbers.map((n,i)=>n+units[i]).join(''));
    }
  }
  function syncWall(){
    clearTimeout(wallTimer);
    const now=Date.now();
    setClock(now);
    const left=newYear-now;
    // If the first load crosses midnight, remember that it began in the final minute.
    const lastMinute=window.openedAt>=newYear-60000&&window.openedAt<newYear;
    if(!midnightSeen&&((left>0&&left<=60000)||(left<=0&&lastMinute))&&!counting){
      counting=true;
      if(phase!=='show')rememberPage();
      extras?.interrupt();
      $('curtain').hidden=true;
      immediate('countdown');
    }
    if(counting){
      if(left<=0){
        counting=false;midnightSeen=true;
        playShow({immediate:true,shared:true,epoch:-left<42550?newYear:null});
      }else{
        const num=String(ceil(left/1000)).padStart(2,'0');
        const seconds=$('seconds');
        if(seconds.textContent!==num){
          seconds.textContent=num;
          seconds.classList.remove('tick');void seconds.offsetWidth;seconds.classList.add('tick');
        }
      }
    }
    extras?.calendar(now);
    const nearest=1000-(now%1000);
    wallTimer=setTimeout(syncWall,max(1,nearest));
  }
  let pinkTimer;
  function bindNames(onlyLetter=false){
    for(const b of all('.name',onlyLetter?lines:document))b.addEventListener('click',event=>{
      const r=b.getBoundingClientRect();
      clearTimeout(pinkTimer);root.classList.add('love');
      pinkTimer=setTimeout(()=>root.classList.remove('love'),2000);
      N.hearts(event.detail?event.clientX:r.left+r.width/2,event.detail?event.clientY:r.top+r.height/2);
    });
  }
  bindNames();
  function block(value){
    locked=value;root.classList.toggle('busy',value);
  }
  function clearPhases(){
    extras?.dismiss(true);
    if(hold)release(true);
    change=verse=opening=fuseAt=joinedAt=null;progress=0;
    audio.stopFuse();free=false;
    $('whisper').classList.remove('alive');
    if(observer)observer.disconnect();
    for(const el of all('.hold'))el.style.removeProperty('--progress');
    for(const el of all('.scene')) {
      el.classList.remove('current','leaving','opening','pressing','together','lit','launching');
      el.hidden=true;
    }
    $('fuse').style.strokeDasharray='';
    $('fuse').style.strokeDashoffset='';
    $('cord').style.opacity='';
    $('subtitle').textContent='';$('sky-name').hidden=true;$('freedom').hidden=true;
    $('water-letter').hidden=true;
    document.querySelector('.held').hidden=true;
    $('rocket').style.transform='';
    F.reset();
  }
  function immediate(id,animate=false){
    clearPhases();
    phase=id;
    const target=$(id);
    root.dataset.scene=id;target.hidden=false;
    if(animate)void target.offsetWidth;
    target.classList.add('current');
    block(false);N.enter(id);
    if(id==='overture'||id==='time'){
      if(id==='overture')hasVisitedIntro=true;
      startVerses(id,id==='overture'?prologue:ourTime);
    }
    if(id==='letter'){
      reveal();
      if(focusAfter)$('letter').focus({preventScroll:true});
    }
    if(id==='time'||id==='ending')setClock(Date.now());
    if(id==='ending'||id==='hug')measure();
    if(id==='cover')N.resize();
    extras?.enter(id);
  }
  function transition(id,run){
    if(locked||counting)return;
    block(true);
    $(phase).classList.add('leaving');$(phase).classList.remove('current');
    change={at:N.t+(N.reduced?.18:.76),id,run};
  }
  function startVerses(id,text){
    const section=$(id);
    const area=section.querySelector('.passage');
    const box=section.querySelector('.verses');
    const next=section.querySelector('.advance');
    area.replaceChildren();
    text.forEach((_,index)=>{
      const dot=document.createElement('button');dot.setAttribute('aria-label','第'+(index+1)+'段');
      dot.addEventListener('click',()=>renderVerse(index,true));area.append(dot);
    });
    const step=document.createElement('button');
    step.className='step';step.setAttribute('aria-label','下一段');
    step.innerHTML='<svg aria-hidden="true"><use href="#next"/></svg>';
    step.addEventListener('click',nextVerse);area.append(step);
    verse={text,area,box,next,index:0};
    renderVerse(0,false);
  }
  function nextVerse(){
    if(!verse||locked)return;
    if(verse.index<verse.text.length-1)renderVerse(verse.index+1,true);
    else if(verse.next.hidden){verse.next.hidden=false}
  }
  function renderVerse(index,manual){
    if(!verse||locked)return;
    const {text,area,box,next}=verse;
    const end=index===text.length-1;
    const rows=text[index].split('\n');
    const delay=!manual&&index===0&&phase==='time'?1.25:.05;
    verse.index=index;next.hidden=true;
    area.classList.toggle('final',end);
    box.style.opacity='1';box.replaceChildren();box.classList.toggle('single',rows.length===1);
    area.querySelectorAll('button:not(.step)').forEach((dot,i)=>{
      dot.classList.toggle('active',i===index);dot.setAttribute('aria-current',i===index?'step':'false');
    });
    for(const [i,line] of rows.entries()){
      const p=document.createElement('p');
      p.textContent=line;p.style.animationDelay=delay+i*(manual?.35:.93)+'s';box.append(p);
    }
    const showDelay=delay+(rows.length-1)*(manual?.35:.93);
    verse.when=N.t+showDelay+(end?(manual?.74:1.65):max(4.35,text[index].length*.132));
    verse.end=end;
  }
  function openLetter(){
    if(locked||phase!=='cover'||extras?.active)return;
    block(true);opening=N.t;$('whisper').classList.remove('alive');N.dimOrbit();
    $('cover').classList.add('opening');
    const box=document.querySelector('.envelope').getBoundingClientRect();
    N.scatter(N.W/2,box.y+box.height/2,89,.67);
  }
  document.querySelector('.envelope').addEventListener('click',openLetter);
  $('open').addEventListener('click',openLetter);
  document.querySelector('#overture .advance').addEventListener('click',()=>transition('time'));
  document.querySelector('#time .advance').addEventListener('click',()=>transition('match'));
  // Opening the midnight premiere from the map, or crossing 23:59 while
  // reading, should never force her to start the letter over.
  function rememberPage(){
    const label={overture:'回到刚才那段话',time:'回到相爱的时间',letter:'接着上次往下读',ending:'回到湖边'}[phase];
    bookmark=label?{id:phase,label,index:verse?.index,offset:$('letter').scrollTop}:null;
  }
  $('read').addEventListener('click',()=>transition('letter',()=>{bookmark=null}));
  $('rewind').addEventListener('click',()=>{
    const place=bookmark;
    transition(place?.id||'cover',()=>{
      bookmark=null;
      if(place?.id==='letter')$('letter').scrollTop=place.offset;
      if(verse&&place?.index!=null)renderVerse(place.index,true);
    });
  });
  $('after-letter').addEventListener('click',()=>transition('hug'));
  $('again-show').addEventListener('click',()=>{rememberPage();transition('show',()=>beginFilm({}))});
  $('again-letter').addEventListener('click',()=>transition('letter'));
  function beginFilm(options){
    free=false;
    sharedFilm=!!options.shared;
    F.start({...options,finish:()=>{
      free=true;
      $('freedom').hidden=false;
      $('water-letter').hidden=!extras;
      $('rewind').textContent=bookmark?.label||'从拆信开始';
      $('rewind').hidden=!bookmark&&hasVisitedIntro;
      $('subtitle').textContent='';$('sky-name').hidden=true;
      if(sharedFilm)extras?.filmDone();
    }});
  }
  function playShow(options){
    immediate('show');beginFilm(options);
  }
  function filmText(){
    const sec=F.elapsed;
    if(sec===null)return;
    let caption='',opacity=0;
    for(const [from,to,txt] of (sharedFilm&&sec>28?shared:subtitles))if(sec>=from&&sec<=to){
      caption=txt;opacity=ease((sec-from)/.93)*ease((to-sec)/.91);
    }
    const line=$('subtitle');
    if(line.textContent!==caption)line.textContent=caption;
    line.style.opacity=opacity;
    line.style.transform='translateY('+(1-opacity)*7+'px)';
    $('sky-name').hidden=!(sec>29.64&&sec<33.41);
  }
  function measure(){
    if(phase==='match'){
      const r=$('prop').getBoundingClientRect();
      coords={x:r.left,y:r.top,scale:r.width/320,len:$('fuse').getTotalLength()};
    }else if(phase==='time'){
      const r=document.querySelector('.clock-sky').getBoundingClientRect();
      coords={y:r.top+r.height*.55,w:r.width};
    }else if(phase==='countdown'){
      const dial=$('seconds'),r=dial.getBoundingClientRect();
      coords={x:r.left+r.width/2,y:r.top+r.height/2,radius:dial.offsetWidth*.42};
    }
  }
  N.layout=()=>{F.resize();measure()};
  function press(id,pointer){
    if(hold||locked||counting||fuseAt!==null||joinedAt!==null)return;
    if(!(id==='ignite'&&phase==='match'||id==='embrace'&&phase==='hug'))return;
    measure();
    hold={id,pointer,at:performance.now(),duration:id==='ignite'?1500:3000};
    $(phase).classList.add('pressing');
    if(id==='ignite')audio.fuse();
  }
  function release(cancel=false){
    if(!hold)return;
    const done=!cancel&&performance.now()-hold.at>=hold.duration;
    if(done){complete();return}
    $(phase).classList.remove('pressing');
    $(hold.id).style.setProperty('--progress','0%');
    if(hold.id==='ignite')audio.stopFuse();
    hold=null;
  }
  function complete(){
    if(!hold)return;
    const {id}=hold;hold=null;
    $(id).style.setProperty('--progress','100%');
    progress=1;safeClick=performance.now()+450;
    $(phase).classList.remove('pressing');
    if(id==='ignite'){
      $('match').classList.add('lit');fuseAt=N.t;
      $('cord').style.opacity='0';
    }else{
      joinedAt=N.t;
      $('hug').classList.add('together');
      N.scatter(N.W/2,N.H*.48,350,1.42,true);
      N.scatter(N.W/2,N.H*.48,165,.82);
      F.burst(N.W*.5,N.H*.43,N.S*.206,'bloom',{soft:true});
      F.after(.14,()=>F.launch(.25,.276,.185,'willow',{flight:.93,soft:true}));
      F.after(.71,()=>F.launch(.785,.284,.16,'bloom',{flight:1.09,soft:true}));
      F.after(1.82,()=>F.launch(.565,.214,.155,'goldheart',{flight:1.15,soft:true}));
      document.querySelector('.held').hidden=false;
    }
  }
  function touchStart(e,id){
    if(extras?.active||!['match','hug'].includes(phase)||e.target.closest?.('#audio,.name,#starmap,#extra'))return;
    if(e.button!=null&&e.button!==0||e.isPrimary===false||hold)return;
    const key=phase==='match'?'ignite':'embrace';
    press(key,id);
    if(e.pointerId!=null&&hold){
      try{e.target.setPointerCapture(e.pointerId)}catch{}
    }
  }
  if(window.PointerEvent){
    document.addEventListener('pointerdown',e=>touchStart(e,e.pointerId));
    document.addEventListener('pointerup',e=>{if(hold?.pointer===e.pointerId)release()});
    document.addEventListener('pointercancel',e=>{if(hold?.pointer===e.pointerId)release(true)});
    document.addEventListener('lostpointercapture',e=>{if(hold?.pointer===e.pointerId)release(true)});
  }else{
    document.addEventListener('touchstart',e=>{if(e.touches.length===1)touchStart(e,'touch')},{passive:true});
    document.addEventListener('touchend',()=>{if(hold?.pointer==='touch')release()});
    document.addEventListener('touchcancel',()=>release(true));
    document.addEventListener('mousedown',e=>touchStart(e,'mouse'));
    document.addEventListener('mouseup',()=>{if(hold?.pointer==='mouse')release()});
  }
  document.addEventListener('contextmenu',e=>{if(!extras?.active&&(phase==='match'||phase==='hug'))e.preventDefault()});
  document.addEventListener('keydown',e=>{
    focusAfter=true;
    if(e.repeat||extras?.active)return;
    if([' ','Enter'].includes(e.key)&&e.target.closest('.hold')){
      e.preventDefault();press(e.target.closest('.hold').id,'key');
    }else if(verse&&!locked){
      if(e.key==='ArrowRight')nextVerse();
      if(e.key==='ArrowLeft')renderVerse(max(0,verse.index-1),true);
    }
  });
  document.addEventListener('pointerdown',()=>focusAfter=false);
  document.addEventListener('keyup',e=>{if(hold?.pointer==='key'&&[' ','Enter'].includes(e.key))release()});
  window.addEventListener('blur',()=>release(true));
  document.addEventListener('click',e=>{
    if(locked||extras?.active||e.target.closest?.('button,#letter,#extra')||performance.now()<safeClick)return;
    const {clientX:x,clientY:y}=e;
    const star=N.starAt(x,y);
    if(phase==='show'){
      if(free){
        const special=F.manual(x,y);
        if(star||special)secret();
      }
    }else if(star||(['cover','ending'].includes(phase)&&y<N.H*.61)){
      N.scatter(x,y,25,.37,true);secret();
    }else if(verse)nextVerse();
  });
  function drawMatch(t,dt){
    const {x,y,scale,len}=coords;
    if(!scale)return;
    const lampX=x+224*scale,lampY=y+143*scale;
    if(fuseAt===null){
      if(hold)F.fuse(lampX,lampY,.32+.69*progress,dt);
      else{
        const m=N.magic;
        light(m,lampX,lampY,22*scale,'#ffa649',.43);
        flare(m,lampX,lampY,(12+sin(t*2.31)*2.4)*scale,'#ffc458',.88);
      }
      return;
    }
    const q=clamp((t-fuseAt)/1.52);
    const wick=$('fuse'),l=len*q;
    const p=wick.getPointAtLength(l);
    wick.style.strokeDasharray='0 '+l+' '+len+' '+len;
    F.fuse(x+p.x*scale,y+p.y*scale,.84+.22*sin(q*PI),dt);
    if(q===1){
      audio.stopFuse();
      const ox=x+140*scale,oy=y+146*scale;
      $('match').classList.add('launching');
      N.scatter(ox,oy,165,.92);
      playShow({origin:{x:ox,y:oy,model:$('rocket'),scale}});
    }
  }

  const spiral=Array.from({length:180},()=>[random(),random(),rand(.5,1.6),rand(0,TAU)]);
  function stellar(x,y,r,pink=false,alpha=1){
    const c=N.magic,color=pink?'#ffadbb':'#ffe2a3';
    light(c,x,y,r*3.2,color,.26*alpha);
    light(c,x,y,r*1.5,color,.56*alpha);
    flare(c,x,y,r*1.3,color,alpha);
    flare(c,x,y,r*.91,'#fffcdf',alpha);
    point(c,x,y,r*.09,'#fffef0',alpha);
  }
  function connect(x1,y1,x2,y2,bow,p,a){
    if(p<=0||a<=0)return;
    const c=N.magic;
    const at=u=>[x1+(x2-x1)*u,y1+(y2-y1)*u+bow*4*u*(1-u)];
    const pts=Array.from({length:68},(_,i)=>at(i*p/67));
    drawPath(c,pts,a*.13,6,'#ffb360');
    drawPath(c,pts,a*.26,2.4,'#ffbb80');
    drawPath(c,pts,a*.78,.83,'#ffe7b6');
    for(let i=0;i<101;i++){
      const [u,v,r,d]=spiral[i];
      if(u>p)continue;
      const [x,y]=at(u),b=y+(v-.5)*20*sin(d+N.t*.75);
      point(c,x,b,r*.7,'#ffe9ae',a*(.51+.37*sin(d+N.t*2.34)));
    }
    if(p<1){const [x,y]=at(p);stellar(x,y,14,false,a)}
  }
  function constellation(t){
    const c=N.magic;
    c.save();c.globalCompositeOperation='lighter';
    const {w,y}=coords;
    if(!w){c.restore();return}
    const gap=w*(.39+.04*exp(-N.age*.98)),dy=clamp(N.H*.026,5,36);
    const a=ease(N.age/1.25);
    const r=clamp(N.S*.042,18,40);
    const x1=N.W/2-gap,x2=N.W/2+gap;
    connect(x1,y-dy*.6,x2,y+dy*.3,dy,ease((N.age-.61)/2.72),a*.88);
    stellar(x1,y-dy*.6,r*(1+.1*sin(2*t)),false,a);
    stellar(x2,y+dy*.3,r*(1+.1*sin(2*t+1.2)),true,a);
    if(N.age>3.32){
      const x=x1+(x2-x1)*((N.age-3.32)*.172%1);
      const u=(x-x1)/(x2-x1);
      const b=y-dy*.6+dy*.9*u+4*dy*u*(1-u);
      flare(c,x,b,r*.51,'#fff0cd',sin(PI*u));
    }
    c.restore();
  }
  function lastMinute(t){
    const {x,y,radius:r}=coords,c=N.magic;
    if(!r)return;
    const left=clamp((newYear-Date.now())/1000,0,60);
    const start=-PI/2,angle=start+TAU*(1-(N.reduced?ceil(left):left)/60);
    const beat=N.reduced?.4:1-ease((ceil(left)-left)/.83);
    if(N.reduced)t=0;
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    light(c,0,0,r*1.34,'#ffab7c',.088+.035*beat);
    function ring(radius,a,w,from=start,to=start+TAU){
      c.strokeStyle='#ffda98';c.lineWidth=w;c.globalAlpha=a;
      c.beginPath();c.arc(0,0,radius,from,to);c.stroke();
    }
    ring(r*1.135,.21,.79);ring(r*1.04,.26,.8);ring(r*.88,.22,.76);
    ring(r*.92,.22,3.4,angle,start+TAU);ring(r*.92,.93,1.12,angle,start+TAU);
    for(let j=0;j<60;j++){
      const u=start+TAU*j/60,big=j%5===0,k=big?1.1:1.019;
      const a=j<60-left?.24:.93,dx=cos(u)*r,dy=sin(u)*r;
      drawPath(c,[[dx*.965,dy*.965],[dx*k,dy*k]],a*(big?.88:.59),big?1.15:.8,'#ffe3ac');
      if(big)flare(c,dx*1.09,dy*1.09,r*(j%15?.05:.102),'#ffbd75',a*.97);
    }
    for(const [s,v,w,d] of spiral){
      const u=s*TAU+t*.041,b=r*(1.12+(v-.5)*.28);
      point(c,b*cos(u),b*sin(u),w*.73,'#ffdb94',.43+.29*sin(t*1.72+d));
    }
    const hx=cos(angle)*.92*r,hy=sin(angle)*.92*r;
    light(c,hx,hy,r*.32,'#ffb668',.4);
    flare(c,hx,hy,r*(.147+beat*.049),'#ffd097',1);
    c.restore();
  }
  let jewel;
  function cutCrystal(){
    // Compose the bevel, rose glass, reflected crescent and the fine metal rim
    // at high resolution once. All movement is then a rigid heartbeat.
    const c=N.canvas(400),path=new Path2D();
    path.moveTo(200,366);
    path.bezierCurveTo(174,334,32,242,32,135);
    path.bezierCurveTo(32,39,144,7,200,107);
    path.bezierCurveTo(256,7,368,39,368,135);
    path.bezierCurveTo(368,242,226,334,200,366);
    const grad=(g,stops)=>{for(const [s,col] of stops)g.addColorStop(s,col);return g};
    const rim=grad(c.createLinearGradient(62,46,307,330),[
      [0,'#ffedb7'],[.2,'#c77742'],[.39,'#fff6ce'],[.57,'#da945a'],[.73,'#ffdc8e'],[.88,'#fff2c3'],[1,'#bd6c44']]);
    c.save();c.clip(path);
    c.fillStyle=grad(c.createLinearGradient(112,30,241,360),[
      [0,'#ffd9ae'],[.25,'#ff9591'],[.63,'#b43659'],[.92,'#fc825d'],[1,'#ffe1a9']]);c.fill(path);
    c.globalCompositeOperation='lighter';
    light(c,170,249,168,'#ff9479',.62,155);
    light(c,117,101,94,'#ffdaac',.64,63);
    light(c,262,294,116,'#ffce7e',.73,62);
    light(c,295,91,69,'#ffcea5',.51,66);
    c.globalCompositeOperation='source-over';
    const reflection=new Path2D('M54 143C44 60 148 18 201 126C244 43 334 45 345 120C310 74 268 178 166 165C96 153 86 99 54 143Z');
    c.fillStyle=grad(c.createLinearGradient(160,55,183,183),[[0,'#fffcecde'],[.47,'#ffd5ce54'],[1,'#fbe8ff05']]);
    c.globalAlpha=1;c.fill(reflection);
    c.lineJoin='round';
    c.lineWidth=19;c.strokeStyle='#940f3748';c.stroke(path);
    c.lineWidth=9;c.strokeStyle='#ffeec7e3';c.stroke(path);
    const highlight=new Path2D('M62 156Q49 92 113 77M272 80Q359 58 341 177M92 219Q120 276 181 308M237 295Q285 258 292 235');
    c.lineCap='round';c.lineWidth=7;c.strokeStyle='#fff0bfbd';c.stroke(highlight);
    for(let i=0;i<107;i++){
      const [s,v,w]=spiral[i];
      point(c,50+s*320,83+v*246,w*1.74,'#fff6d9',.23+v*.39);
    }
    c.restore();
    c.lineJoin='round';c.lineWidth=8;c.strokeStyle=rim;c.stroke(path);
    c.save();c.translate(200,190);c.scale(.943,.939);c.translate(-200,-190);
    c.lineWidth=2;c.strokeStyle='#ffeccdbd';c.stroke(path);c.restore();
    return c.canvas;
  }
  function glowingHeart(t,cx,cy,r,a){
    if(a<=0)return;
    if(typeof Path2D!=='function'){N.heart(N.magic,cx,cy,r,a);return}
    if(!jewel)jewel=cutCrystal();
    if(N.reduced)t=1.75;
    const c=N.magic;
    light(c,cx,cy,r*4.6,'#ffad7f',.26*a);
    light(c,cx,cy,r*1.96,'#ff7e82',.54*a);
    c.save();c.translate(cx,cy);c.rotate(-.212);
    for(const front of [false,true]){
      c.globalCompositeOperation='lighter';
      const angle=front?0:PI;
      for(let i=0;i<2;i++){
        c.globalAlpha=a*(i?.22:.54);
        c.strokeStyle=i?'#ffb879':'#ffe9aa';c.lineWidth=i?.47:.7;
        c.beginPath();c.ellipse(0,0,r*(2.42-i*.16),r*(.62+i*.12),i*.083,angle,angle+PI);c.stroke();
      }
      for(let j=0;j<122;j++){
        const [s,v,w,d]=spiral[j],u=s*TAU+t*(.18+v*.11);
        if((sin(u)>0)!==front)continue;
        const x=r*(2.34+(v-.5)*.55)*cos(u),y=r*(.66*sin(u)+(v-.5)*.84);
        const op=a*(.43+.33*sin(t*1.66+d))*(abs(cos(u))+.15);
        if(j%16===0)flare(c,x,y,w*6.2,'#ffc582',op);
        else point(c,x,y,w*.69,'#ffdf9c',op);
      }
      if(!front){
        c.save();c.rotate(.212);
        c.globalCompositeOperation='source-over';c.globalAlpha=a;
        c.drawImage(jewel,-r*1.19,-r*1.19,r*2.38,r*2.38);c.restore();
      }
    }
    c.restore();
    flare(c,cx-r*.69,cy-r*.64,r*(.54+.13*sin(t*1.83)),'#ffefd3',a);
    flare(c,cx+r*.48,cy+r*.44,r*.36,'#ffbf87',a*(.65+.33*cos(2*t)));
  }
  function drawHug(t,ending){
    const c=N.magic;
    const join=joinedAt!==null;
    c.save();c.globalCompositeOperation='lighter';
    const cx=N.W/2,cy=N.H*(ending?.167:.48);
    const r=clamp(N.S*.078,22,52);
    const beat=N.reduced?1:1+.044*sin(5*t)+.033*sin(10*t-.2);
    if(ending||join){
      const a=ending?ease(N.age/1.19):ease((t-joinedAt)/.83);
      glowingHeart(t,cx,cy,beat*r*(ending?.85:1.16),a);
      if(!ending&&t-joinedAt>=8.18)transition('ending');
    }else{
      const p=ease(progress);
      const gap=min(N.W*.363,N.H*.535)*(1-p);
      const deltaY=N.H*.054*(1-p);
      const radius=r*(1+.65*p)*beat;
      const a=ease(N.age/1.06);
      const y1=cy-deltaY,y2=cy+deltaY;
      connect(cx-gap,y1,cx+gap,y2,deltaY*.7,1,a*(.33+p*.67));
      for(let j=0;j<spiral.length;j++){
        const [s,v,w,d]=spiral[j];
        const u=s*TAU+t*.065;
        const length=v*min(N.W,N.H)*.87*(1-p*.32);
        const op=a*p*(.42+.4*sin(t*1.7+d));
        if(op>.03)flare(c,cx+cos(u)*length,cy+sin(u)*length,w*7,'#ffd5a4',op);
      }
      light(c,cx,cy,N.S*.85,'#ffbfac',p*.29,N.S*.62);
      stellar(cx-gap,y1,radius,false,a);stellar(cx+gap,y2,radius,true,a);
    }
    c.restore();
  }
  N.onFrame=(t,dt)=>{
    if(change&&t>=change.at){
      const {id,run}=change;
      immediate(id,true);run?.();
    }
    if(counting&&Date.now()>=newYear)syncWall();
    extras?.idle();
    if(extras?.active){
      if(verse&&Number.isFinite(verse.when))verse.when+=dt;
      extras.frame(t,dt);
      return;
    }
    if(opening!==null&&t-opening>(N.reduced?1:3.17))immediate('overture',true);
    if(verse&&!verse.end&&t>verse.when-.49&&!locked){
      verse.box.style.opacity=ease((verse.when-t)/.49);
    }
    if(verse&&t>=verse.when&&!locked){
      if(verse.end){verse.when=Infinity;verse.next.hidden=false}
      else renderVerse(verse.index+1,false);
    }
    if(hold){
      progress=clamp((performance.now()-hold.at)/hold.duration);
      $(hold.id).style.setProperty('--progress',(100*progress)+'%');
      if(progress>=1)complete();
    }else if(progress>0&&fuseAt===null&&joinedAt===null){progress=max(0,progress-dt*2.26)}
    switch(phase){
      case 'time':constellation(t);break;
      case 'countdown':lastMinute(t);break;
      case 'match':drawMatch(t,dt);break;
      case 'show':filmText();break;
      case 'hug':drawHug(t,false);break;
      case 'ending':drawHug(t,true);break;
    }
  };
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)release(true);
    else syncWall();
  });
  window.addEventListener('pageshow',syncWall);
  window.addEventListener('focus',syncWall);
  const hooks={
    newYear,whisper,
    canOpen:()=>!locked&&!counting&&!hold&&fuseAt===null&&joinedAt===null&&
      !document.hidden&&(phase!=='show'||free),
    show:()=>{
      if(phase!=='show')rememberPage();
      const offset=Date.now()-newYear;
      const live=offset>=0&&offset<42550;
      if(live)midnightSeen=true;
      playShow({immediate:true,shared:true,epoch:live?newYear:null});
    }
  };
  function mountGifts(){
    if(!window.WinterGifts)return false;
    if(!extras){
      extras=window.WinterGifts;
      const scroll=$('letter').scrollTop;
      lines.replaceChildren();makeLetter();bindNames(true);
      if(phase==='letter'){reveal();$('letter').scrollTop=scroll}
    }
    extras.init(hooks);
    root.classList.add('gifts-ready');
    extras.enter(phase);extras.calendar(Date.now());
    return true;
  }
  if(!mountGifts()){
    const source=document.querySelector('script[src*="gifts.js"]');
    if(source){
      let attempts=0;
      const retry=()=>{
        const script=document.createElement('script');
        script.src=source.src+(source.src.includes('?')?'&':'?')+'attempt='+(++attempts);
        script.onload=mountGifts;
        script.onerror=()=>{if(attempts<2)setTimeout(retry,1700)};
        document.head.appendChild(script);
      };
      // The primary film is deliberately ahead of the optional atlas in
      // document order. Wait for the deferred script before retrying a failure.
      const attach=()=>{if(!mountGifts())setTimeout(retry,450)};
      if(document.readyState==='complete')attach();
      else document.addEventListener('DOMContentLoaded',attach,{once:true});
    }
  }
  syncWall();
})(Night,Fireworks,Soundtrack);
