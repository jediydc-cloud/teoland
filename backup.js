'use strict'
// A manual transfer, never a merge. Only this course's model is serialized.
const undoKey=key+'.beforeImport',maxRecordBytes=6*1024*1024
const recordFail='테오랜드 영어 학습 기록이 아니거나 일부 기록을 읽을 수 없어요.'
const validState=x=>{
 const check=ok=>{if(!ok)throw Error(recordFail)}
 const obj=a=>a!==null&&typeof a==='object'&&!Array.isArray(a)
 const num=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 const list=(v,test)=>Array.isArray(v)&&v.every(test)
 const dict=(v,test)=>obj(v)&&Object.entries(v).every(([k,a])=>test(a,k))
 const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)
 function visit(v,depth=0){
  check(depth<14)
  if(v==null||typeof v!=='object'){
   if(typeof v==='number')check(Number.isFinite(v))
   if(typeof v==='string')check(v.length<5000)
   return
  }
  for(const [k,value] of Object.entries(v)){
   check(!['__proto__','constructor','prototype'].includes(k)&&!/["'<>&]/.test(k))
   visit(value,depth+1)
  }
 }
 visit(x)
 check(obj(x)&&x.edition===87&&num(x.p,places.length-1)&&num(x.t,places[x.p].lessons.length-1))
 check(num(x.mode,2)&&[-1,0,1,2,3].includes(x.focus)&&[1,2,3].includes(x.repeat)&&[.75,.9,1,1.1].includes(x.speed))
 check(typeof x.device==='string'&&['local','pack'].includes(x.sound))
 check(!x.route||(Array.isArray(x.route)&&x.route.length===2&&num(x.route[0],places.length-1)&&num(x.route[1],places[x.route[0]].lessons.length-1)))
 const lesson=id=>lessonMap.has(id)
 const pairID=id=>{if(typeof id!=='string')return false;const [l,n]=splitID(id);return lesson(l)&&num(n,lessonMap.get(l).pairs.length-1)&&l+'-'+n===id}
 const bookID=id=>{if(typeof id!=='string')return false;const [b,n]=splitID(id);return shelfMap.has(b)&&num(n,shelfMap.get(b).lines.length-1)&&b+'-'+n===id}
 const word=w=>byWord.has(w),link=id=>typeof id==='string'&&id.startsWith('talkword-')&&word(id.slice(9))
 const item=id=>pairID(id)||bookID(id)||link(id)||mixes.has(id)
 const entry=v=>obj(v)&&date(v.due)&&Number.isFinite(v.efactor)&&num(v.interval)&&num(v.repetition)
 check(dict(x.notes,(v,id)=>pairID(id)&&entry(v))&&dict(x.bookNotes,(v,id)=>item(id)&&entry(v)))
 check(dict(x.choices,(v,id)=>pairID(id)&&num(v,1))&&dict(x.weak,(v,id)=>item(id)&&num(v)))
 check(dict(x.stamps,(v,id)=>lesson(id)&&num(v))&&dict(x.positions,(v,id)=>lesson(id)&&num(v,lessonMap.get(id).pairs.length-1)))
 check(dict(x.days,(v,id)=>date(id)&&Number.isFinite(v)&&v>=0)&&list(x.recent,lesson))
 check(dict(x.visits,(v,i)=>!!places[i]?.lessons&&num(v,places[i].lessons.length-1))&&dict(x.seen,(v,i)=>!!places[i]?.lessons&&list(v,n=>num(n,places[i].lessons.length-1))))
 check(dict(x.books,(n,id)=>shelfMap.has(id)&&num(n))&&dict(x.reading,(v,id)=>{
  const book=shelfMap.get(id);return book&&obj(v)&&num(v.index,book.lines.length-1)&&list(v.done,n=>num(n,book.lines.length-1))
 }))
 check(dict(x.lastShelf??{},(b,id)=>shelfMap.has(b)&&((id==='studio')===(shelfMap.get(b).shelf==='studio'))))
 for(const k of ['scripts','scriptHints'])check(dict(x[k]??{},(v,id)=>bookID(id)&&typeof v==='string'&&v.length<=160))
 check(dict(x.log,(d,dayKey)=>date(dayKey)&&obj(d)&&lesson(d.offer)&&(!d.talk||lesson(d.talk))&&
  list(d.done,v=>typeof v==='boolean')&&d.done.length===5&&list(d.progress,v=>num(v,100))&&d.progress.length===5&&
  num(d.independent??0)&&list(d.warm,item)&&d.warm.length>0&&(!d.done[1]||(d.words?.length&&d.recall?.length))&&
  ['originalWarm','words','practiceWords','remix','recall','retry','soloWins'].every(k=>list(d[k]??[],item))&&list(d.links??[],link)))
 const v=x.vocab
 check(obj(v)&&num(v.level,3)&&num(v.scene,atlas.length-1)&&num(v.kind,3)&&obj(v.topics))
 const cardIds=new Set(lex.map(x=>x.id))
 check(dict(v.cards,(c,id)=>cardIds.has(id)&&obj(c)&&date(c.due)&&num(c.n)&&num(c.seen)&&num(c.miss)&&list(c.pending??[],n=>num(n,3))))
 check(dict(v.stars,(_,w)=>word(w))&&list(v.recent??[],r=>obj(r)&&date(r.day)&&word(r.w)))
 check(dict(v.recommend??{},w=>word(w))&&dict(v.spoken??{},(r,w)=>word(w)&&obj(r)&&num(r.slot)&&date(r.day)))
 check(dict(v.places,(r,i)=>{
  const targets=atlas[i]?.targets
  if(!targets||!obj(r))return false
  const exists=w=>targets.some(t=>t.word===w)
  return list(r.order,exists)&&r.order.length===targets.length&&num(r.pos,r.order.length)&&list(r.trouble,exists)&&
   (!r.replay||(list(r.replay,exists)&&num(r.index,r.replay.length)&&list(r.again,exists)))
 }))
 const r=v.round
 if(r)check(obj(r)&&list(r.todo,word)&&num(r.i,r.todo.length)&&dict(r.modes,(n,w)=>word(w)&&num(n,3))&&list(r.options??[],x=>typeof x==='string')&&
  ['missed','assisted','trouble'].every(k=>list(r[k],word))&&(!r.result||typeof r.result.guess==='string'))
 return x
}
async function fingerprint(text){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
 return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
}
function recordSummary(x){
 const count=k=>Object.keys(k||{}).length
 return '회화 '+count(x.stamps)+'개 완료 · 단어 '+count(x.vocab.cards)+'개 · 원고 '+count(x.scripts)+'줄'
}
function backupMenu(){
 let undo
 try{undo=sessionStorage.getItem(undoKey)}catch{}
 openPanel('학습 기록 백업','<div class="vault"><small>이 브라우저의 기록</small><strong id="recordSummary"></strong>'+
 '<p>파일을 저장한 뒤 다른 기기에서 불러오세요. 자동으로 동기화되지는 않아요.</p>'+
 '<button class="gold" id="backupSave">백업 파일 저장</button><button id="backupSelect">백업 파일 불러오기</button>'+
 '<input type="file" id="backupInput" accept=".json,application/json" hidden>'+
 '<small>학습 진도와 복습, 단어장, 직접 쓴 원고와 설정이 들어 있어요. 녹음은 제외합니다. 암호화되지 않은 파일이므로 개인적으로 보관하세요.</small>'+
 (undo?'<button id="undoImport">복원 직전으로 되돌리기</button><small>이 탭을 닫기 전까지 사용할 수 있어요.</small>':'')+
 '<div id="backupNote" role="status"></div><div id="backupPreview" hidden><b></b><p></p><p>현재 기록 전체를 교체해요. 두 기록은 합쳐지지 않아요.</p><div><button id="cancelImport">취소</button><button class="gold" id="confirmImport">이 기록으로 복원</button></div></div></div>')
 $('#recordSummary').textContent=recordSummary(s)
 const note=$('#backupNote'),file=$('#backupInput'),preview=$('#backupPreview')
 const message=t=>{note.textContent=t;note.scrollIntoView({block:'nearest'})}
 $('#backupSave').onclick=async()=>{
  try{
   tick()
   const data=validState(JSON.parse(JSON.stringify(s)))
   const record={app:'TeoLand',format:1,course:COURSE.id,created:new Date().toISOString(),data}
   const sha256=await fingerprint(JSON.stringify(record))
   const blob=new Blob([JSON.stringify({...record,sha256})],{type:'application/json'})
   if(blob.size>maxRecordBytes)throw Error('기록이 너무 큽니다. 현재 기기 기록은 그대로 유지됩니다.')
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download='TeoLand-'+day()+'-'+record.created.slice(11,19).replaceAll(':','')+'.json'
   document.body.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   message('다운로드 목록에서 파일을 확인하세요. 휴대폰에서는 파일 앱에 저장해 주세요.')
  }catch(e){message(e.message===recordFail?'기록을 내보낼 수 없어요. 원래 기록은 그대로입니다.':'저장에 실패했어요. 최신 브라우저에서 다시 시도하세요.')}
 }
 $('#backupSelect').onclick=()=>{preview.hidden=true;note.textContent='';file.value='';file.click()}
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return
  try{
   if(f.size>maxRecordBytes)throw Error()
   const {sha256,...payload}=JSON.parse(await f.text())
   if(payload.app!=='TeoLand'||payload.course!==COURSE.id||payload.format!==1||!Number.isFinite(Date.parse(payload.created))||
     await fingerprint(JSON.stringify(payload))!==sha256)throw Error()
   if(file.files[0]!==f||!file.isConnected)return
   offer(validState(payload.data),new Date(payload.created).toLocaleString('ko-KR')+' 백업')
  }catch{preview.hidden=true;message('올바른 테오랜드 영어 백업 파일을 선택하세요. 손상되거나 다른 과정의 파일은 복원할 수 없어요.')}
 }
 if(undo)$('#undoImport').onclick=()=>{try{offer(validState(JSON.parse(undo)),'직전 복원 전 기록')}catch{message(recordFail)}}
 function offer(data,title){
  preview.hidden=false;note.textContent=''
  preview.querySelector('b').textContent=title
  preview.querySelector('p').textContent=recordSummary(data)
  $('#cancelImport').onclick=()=>{preview.hidden=true;$('#backupSelect').focus()}
  $('#confirmImport').onclick=()=>{
   try{
    const old=JSON.stringify(s)
    // Reserve a rollback copy before the atomic localStorage write. Do not let
    // visibilitychange / pagehide persist the old in-memory state during reload.
    sessionStorage.setItem(undoKey,old)
    pauseStorage=true
    localStorage.setItem(key,JSON.stringify(data))
   }catch{
    pauseStorage=false
    try{if(undo)sessionStorage.setItem(undoKey,undo);else sessionStorage.removeItem(undoKey)}catch{}
    message('저장 공간이나 권한을 확인하세요. 기존 기록은 교체하지 않았어요.');return
   }
   location.reload()
  }
  preview.scrollIntoView({block:'nearest'});$('#cancelImport').focus({preventScroll:true})
 }
}
window.addEventListener('storage',e=>{
 if(e.key!==key||e.newValue===null||pauseStorage)return
 pauseStorage=true
 openPanel('다른 탭에서 기록이 바뀌었어요','<p>기록이 덮어써지지 않도록 이 탭의 저장을 멈췄어요. 한 탭에서 학습해 주세요.</p><button id="refreshProgress" class="gold">최신 기록 열기</button>')
 $('#refreshProgress').onclick=()=>location.reload()
})
