'use strict';
// All playback and comparison is local. No browser cloud transcription.
const sound=(()=>{
 const synth=window.speechSynthesis
 let seq=0, active=null, pending=null, rec=null, stream=null, clip='', limit, opening=false, listening=false, liveUtterance
 const voices=()=>synth?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().split(/[-_]/)[0]===COURSE.lang.split('-')[0])||[]
 voices()
 function stop(){
  if(typeof resetShadow==='function')resetShadow()
  seq++
  if(active){active.pause();active.removeAttribute('src');active=null}
  if(liveUtterance){synth.cancel();liveUtterance=null}
  if(pending){pending(false);pending=null}
  document.querySelectorAll('.playing').forEach(x=>x.classList.remove('playing'))
 }
 function reset(){
  stop();opening=false;listening=false;clearTimeout(limit)
  if(rec&&rec.state!=='inactive'){rec.onstop=null;rec.stop()}
  rec=null;stream?.getTracks().forEach(x=>x.stop());stream=null
  if(clip){URL.revokeObjectURL(clip);clip=''}
 }
const full=new Map(),recent=new Map()
 async function source(id){
  const ref=window.teoIndex?.[id],slice=window.teoRanges?.[ref]
  if(ref==null||ref<0||!slice)return null
  if(recent.has(ref))return recent.get(ref)
  const [n,offset,size]=slice
  try{
   let part=full.get(n)
   if(!part){
    const res=await fetch('courses/en/audio/'+n+'.bin',{headers:{Range:'bytes='+offset+'-'+(offset+size-1)}})
    if(!res.ok)return null
    const bytes=await res.blob()
    if(res.status===206){
     if(bytes.size!==size)return null
     part=bytes
    }else{
     full.set(n,bytes);if(full.size>3)full.delete(full.keys().next().value)
     part=bytes.slice(offset,offset+size)
    }
   }else part=part.slice(offset,offset+size)
   if(part.size!==size)return null
   const url=URL.createObjectURL(new Blob([part],{type:'audio/mpeg'}))
   recent.set(ref,url)
   if(recent.size>48){
    const first=recent.keys().next().value;URL.revokeObjectURL(recent.get(first));recent.delete(first)
   }
   return url
  }catch{return null}
 }

 function file(src,rate,token){
  return new Promise(resolve=>{
    const a=active=new Audio()
    const finish=result=>{if(active===a){pending=null;active=null}resolve(result)}
    pending=finish
    a.onended=()=>finish(true);a.onerror=()=>finish(false)
    a.src=src;a.playbackRate=rate;a.preservesPitch=true
    a.play().catch(()=>finish(false))
  })
 }
 function local(line,rate,n,selected){
  const list=voices()
  if(!list.length)return Promise.resolve(false)
  return new Promise(resolve=>{
   const u=liveUtterance=new SpeechSynthesisUtterance(line)
   const finish=ok=>{if(liveUtterance===u){liveUtterance=null;pending=null}resolve(ok)}
   const female=n>=15&&n<places.length?(n-15)%2===0:[0,2,4,6,9,10,14,16,17].includes(n)
   const preferred=list.find(v=>(female?/zira|samantha|susan/i:n===11?/david|alex/i:/mark|daniel/i).test(v.name))
   u.voice=list.find(v=>v.name===selected)||preferred||list[n%list.length];u.lang=u.voice.lang;u.rate=rate*.94
   u.onend=()=>finish(true);u.onerror=()=>finish(false);pending=finish;synth.speak(u)
  })
 }
 async function ready(){
  if(voices().length||!synth)return
  await new Promise(resolve=>{
   function done(){clearTimeout(timer);synth.removeEventListener('voiceschanged',done);resolve()}
   const timer=setTimeout(done,900)
   synth.addEventListener('voiceschanged',done)
  })
 }
 async function play(parts,prefs,mark){
  if(opening||listening)return
  stop();const token=seq
  for(let i=0;i<parts.length;i++){
   const part=parts[i]
   if(token!==seq)return
   mark(part,i)
   const startTime=performance.now()
   const rate=part.own?1:prefs.speed
   let ok=false
   if(part.own){if(clip)ok=await file(clip,1,token)}
   else if(!part.local&&prefs.sound!=='local'&&!COURSE.localOnly){
    const src=await source(part.id)
    if(token!==seq)return
    if(src)ok=await file(src,rate,token)
   }
   if(!ok&&token===seq){
    await ready()
    if(token!==seq)return
    ok=await local(part.text,rate,part.voice,prefs.device)
   }
   if(token!==seq)return
   if(!ok){mark(null,-1);return}
   if(i<parts.length-1){
    const delay=prefs.shadow?Math.min(14000,Math.max(2500,(performance.now()-startTime)*1.25+650)):420
    if(prefs.shadow)prefs.shadow(delay)
    await new Promise(r=>setTimeout(r,delay))
   }
  }
  if(token===seq)mark(null,1)
 }
 async function record(cb,seconds=18){
  if(listening){if(rec?.state==='recording')rec.stop();return}
  if(opening){reset();cb('cancel');return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){cb('missing');return}
  reset();const token=seq;opening=true;cb('pending')
  try{
   const tracks=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
   if(seq!==token){tracks.getTracks().forEach(t=>t.stop());return}
   stream=tracks
   const chunks=[],r=rec=new MediaRecorder(stream)
   r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   r.onerror=()=>{if(token===seq){reset();cb('failed')}}
   r.onstop=()=>{
    if(token!==seq)return
    clearTimeout(limit);tracks.getTracks().forEach(t=>t.stop());listening=false;stream=null;rec=null
    if(!chunks.length||Date.now()-begin<390){cb('short');return}
    clip=URL.createObjectURL(new Blob(chunks,{type:r.mimeType||chunks[0].type}));cb('done')
   }
   const begin=Date.now()
   r.start();opening=false;listening=true;cb('recording')
   limit=setTimeout(()=>{if(r.state==='recording')r.stop()},seconds*1000)
  }catch(e){
   if(token===seq){reset();cb(e.name==='NotAllowedError'?'denied':'failed')}
  }
 }
 return {reset,stop,play,record,voices,has:()=>!!clip,busy:()=>listening||opening}
})()
