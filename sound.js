'use strict';
// Decode local MP3s only after a gesture, so the same site works from file: and https:.
const Soundtrack=(()=>{
  const control=document.getElementById('audio');
  const AC=window.AudioContext||window.webkitAudioContext;
  const tracks={}, ready=new Set();
  let ctx,master,accessed=false,wanted=false,decoding=false,fallback,wick,quietTimer;
  let lastBurst=-10,lastRise=-10;
  const volumes={piano:.52,lake:.13,rise:.25,fuse:.19,burst:.24};
  // Stream the piano over HTTPS. The single-file edition still decodes
  // all five sounds offline. No Web Audio context exists until a gesture.
  let piano=null,routed=false,pending=false;
  function musicReady(){
    if(accessed&&piano?.readyState>=2)ready.add('piano');
  }
  function preparePiano(){
    if(window.winterRecordings?.piano)return;
    if(!piano){
      piano=new Audio();
      piano.loop=true;piano.preload='auto';piano.volume=volumes.piano;
      piano.addEventListener('loadeddata',musicReady);
      piano.addEventListener('canplay',musicReady);
      piano.src='assets/piano.mp3';
    }
    if(ctx&&!routed&&location.protocol!=='file:'){
      try{
        const level=ctx.createGain();
        level.gain.value=volumes.piano;
        ctx.createMediaElementSource(piano).connect(level);level.connect(master);
        piano.volume=1;
      }catch{}
      routed=true;
    }
    musicReady();
  }
  function fetchEffects(attempt=0){
    if(window.winterRecordings||pending)return;
    pending=true;
    const script=document.createElement('script');
    script.src='assets/sounds.js?v=1231'+(attempt?'&attempt='+attempt:'');
    script.async=true;
    script.onload=()=>{pending=false;decode()};
    script.onerror=()=>{
      pending=false;
      if(attempt<2)setTimeout(()=>fetchEffects(attempt+1),1200*(attempt+1));
    };
    document.head.appendChild(script);
  }

  function reflect(){
    control.setAttribute('aria-pressed',String(wanted));
    control.classList.toggle('silent',accessed&&!wanted);
    control.title=wanted?'关闭声音':'开启声音';
    control.setAttribute('aria-label',control.title);
  }
  function play(key,level=1,speed=1,loop=false,when=0,delay=0){
    if(!ctx||!tracks[key]||(!loop&&(!wanted||document.hidden)))return;
    const now=ctx.currentTime+delay;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=tracks[key];source.loop=loop;source.playbackRate.value=speed;
    gain.gain.value=volumes[key]*level;
    source.connect(gain);gain.connect(master);
    source.start(now,when);
    source.onended=()=>{source.disconnect();gain.disconnect()};
    return {source,gain};
  }
  function fallbackMusic(){
    if(!window.winterRecordings||!wanted||document.hidden)return;
    if(!fallback){
      fallback=new Audio('data:audio/mpeg;base64,'+window.winterRecordings.piano);
      fallback.volume=volumes.piano;fallback.loop=true;
    }
    fallback.play().catch(()=>{wanted=false;reflect()});
  }
  function decode(){
    if(!accessed||!window.winterRecordings||decoding)return;
    if(!ctx){fallbackMusic();return}
    decoding=true;
    for(const [key,data] of Object.entries(window.winterRecordings)){
      const packed=atob(data),bytes=new Uint8Array(packed.length);
      for(let i=0;i<packed.length;i++)bytes[i]=packed.charCodeAt(i);
      const fail=()=>{if(key==='piano')fallbackMusic()};
      // Callback form also works in older embedded WebKit views.
      try{ctx.decodeAudioData(bytes.buffer,buffer=>{
        tracks[key]=buffer; ready.add(key);
        if(key==='piano'||key==='lake')play(key,1,1,true);
      },fail)}catch{fail()}
    }
  }
  function start(){
    if(!accessed){
      accessed=true;
      if(AC)try{
        ctx=new AC();master=ctx.createGain();master.gain.value=0;
        const compressor=ctx.createDynamicsCompressor();
        compressor.threshold.value=-13;compressor.ratio.value=3;compressor.knee.value=8;
        master.connect(compressor);compressor.connect(ctx.destination);
        const unlock=ctx.createBufferSource();
        unlock.buffer=ctx.createBuffer(1,1,ctx.sampleRate);unlock.connect(master);unlock.start();
      }catch{ctx=null}
    }
    wanted=true;preparePiano();fetchEffects();reflect();decode();apply();
  }
  function apply(){
    clearTimeout(quietTimer);
    const active=wanted&&!document.hidden;
    if(ctx){
      if(active&&ctx.state!=='running')ctx.resume().catch(()=>{});
      const gain=master.gain;
      gain.cancelScheduledValues(ctx.currentTime);
      gain.setTargetAtTime(active?.82:0,ctx.currentTime,active?.25:.038);
      if(!active)quietTimer=setTimeout(()=>{if(!wanted||document.hidden)ctx.suspend().catch(()=>{})},220);
    }
    if(fallback)active?fallbackMusic():fallback.pause();
    if(piano){
      if(active&&piano.paused)piano.play().catch(()=>{});
      if(!active&&!piano.paused)piano.pause();
    }
  }
  function gesture(e){
    if(e.target.closest?.('#audio'))return;
    if(!accessed)start();
    else if(wanted&&(piano?.paused||ctx&&ctx.state!=='running'))apply();
  }
  // On iOS an audio context can require the touchend event even after pointerdown.
  for(const evt of ['pointerdown','touchend','click','keydown'])document.addEventListener(evt,gesture,{capture:true,passive:true});
  control.addEventListener('click',()=>{
    if(!wanted)start();
    else {wanted=false;apply();reflect()}
  });
  addEventListener('load',()=>{preparePiano();fetchEffects();decode()},{once:true});
  document.addEventListener('visibilitychange',apply);
  addEventListener('pageshow',apply);
  function stopFuse(){
    if(!wick)return;
    const w=wick;wick=null;
    w.gain.gain.setTargetAtTime(0,ctx.currentTime,.052);
    w.source.stop(ctx.currentTime+.25);
  }
  // Two short, soft low-frequency thumps, mixed through the existing mute switch.
  function heartbeat(volume=.8){
    if(!ctx||!wanted||document.hidden||ctx.state!=='running')return;
    for(const [delay,hz,life,level] of [[0,118,.19,.35],[.176,142,.125,.235]]){
      const at=ctx.currentTime+delay;
      const pulse=ctx.createOscillator(),env=ctx.createGain();
      pulse.type='sine';
      pulse.frequency.setValueAtTime(hz,at);
      pulse.frequency.exponentialRampToValueAtTime(hz*.56,at+life);
      env.gain.setValueAtTime(.0001,at);
      env.gain.exponentialRampToValueAtTime(level*volume,at+.014);
      env.gain.exponentialRampToValueAtTime(.0001,at+life);
      pulse.connect(env);env.connect(master);
      pulse.onended=()=>{pulse.disconnect();env.disconnect()};
      pulse.start(at);pulse.stop(at+life+.01);
    }
  }
  return {
    get ready(){return ready.size},
    get enabled(){return wanted},
    get state(){return ctx?.state||'unloaded'},
    fuse(){stopFuse();wick=play('fuse',1,.95)},
    stopFuse,heartbeat,
    launch(scale=1){
      if(!ctx)return;
      const now=ctx.currentTime;
      if(now-lastRise>.19)play('rise',Math.min(1,scale),1.1+Math.random()*.33);
      lastRise=now;
    },
    boom(scale=1){
      if(!ctx)return;
      const now=ctx.currentTime;
      if(now-lastBurst>.085){
        play('burst',Math.min(1.05,scale)*(now-lastBurst<.36?.42:1),.77+Math.random()*.37,false,0,.035+Math.random()*.1);
        lastBurst=now;
      }
    }
  };
})();
