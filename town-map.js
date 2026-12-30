'use strict'
// The conversation indices are saved as part of each lesson ID. Study rooms use
// named stops so a move between districts never renumbers lessons or progress.
const districts=[
 {name:'바닷가 마을',image:'seaside89.webp',entry:1},
 {name:'국제항',image:'port89.webp',entry:11},
 ...['신도시','대학가','산업단지','해외여행지'].map((name,i)=>({name,image:'maps90.webp',entry:15+4*i}))
]
const mapStops=new Map()
function stopAt(key,region,x,y,tx,ty,arrows,room){
 const entry={key,region,x,y,tx,ty,arrows,room}
 if(room)Object.assign(entry,room)
 else Object.assign(entry,{name:places[key].name,level:places[key].level})
 mapStops.set(key,entry)
}
// Map label, doorway, and the four exits in left / up / right / down order.
stopAt(4,0,18,18.7,23,32.5,[4,4,8,6])
stopAt(8,0,46,22,58,31,[4,5,5,3])
stopAt(5,0,80,16,71,27.8,[8,5,5,2])
stopAt(6,0,15,38.7,29,48,[6,4,3,'reading'])
stopAt(3,0,42,33.5,31,41.8,[6,8,2,'square'])
stopAt(2,0,81,43,79,60,['square',5,11,7])
stopAt(9,0,46,59.6,57,57,['reading','square',2,1])
stopAt(1,0,50,71.8,56,85,['studio',9,7,1])
stopAt(7,0,81,73,70,79,[1,2,14,7])
stopAt('reading',0,18,55,25,68,['reading',6,9,'studio'],
 {name:'도서관',icon:'book',action:'reading',art:'art read'})
stopAt('studio',0,16.8,73,26,86.5,['studio','reading',1,'studio'],
 {name:'테오의 집',icon:'house',action:'studio',art:'art'})
stopAt('square',0,45,46.5,60,54,[6,3,2,9],
 {name:'퀘스트',icon:'flag',action:'daily',art:'plaza'})

stopAt(11,1,22,23,31,36.5,[2,0,0,'words'])
stopAt(0,1,53,16.5,51,30,[11,0,12,'fountain'])
stopAt(12,1,78.5,25,67,37.8,[0,12,12,10])
stopAt(10,1,83,43.6,75,57.5,['fountain',12,15,13])
stopAt(14,1,23,67,30,81,[7,'words',13,14])
stopAt(13,1,74,67.5,65,81.5,[14,10,17,13])
stopAt('words',1,16.5,41.5,23,55.5,['words',11,'fountain',14],
 {name:'단어 탐험',icon:'compass',action:'words',art:'atlas'})
stopAt('fountain',1,49,46.5,51,60.5,['words',0,10,13],
 {name:'퀘스트',icon:'flag',action:'daily',art:'plaza'})
for(let i=2;i<districts.length;i++){
 const a=districts[i].entry,mid='square'+i
 const prior=i===2?10:a-3,lower=i===2?13:a-1
 const next=i===districts.length-1?4:a+4
 stopAt(a,i,22,26,31,40,[prior,a,a+1,mid])
 stopAt(a+1,i,78,26,69,40,[a,a+1,next,mid])
 stopAt(a+2,i,22,67,33,81,[lower,mid,a+3,a+2])
 stopAt(a+3,i,78,67,67,81,[a+2,mid,next+2,a+3])
 stopAt(mid,i,50,46,50,62,[a+2,a,a+1,a+3],
   {name:'퀘스트',icon:'flag',action:'daily',art:'plaza'})
}
function regionArt(el,n){
 el.style.backgroundImage=n==null?'':'url("assets/'+districts[n].image+'")'
 el.style.backgroundSize=n>=2?'201% 201%':''
 el.style.backgroundPosition=n>=2?(n%2?99.8:0.2)+'% '+(n>3?99.8:0.2)+'%':''
}
let mapPoint=null
const activeStop=()=>mapStops.get(mapPoint??p)
const roomSelected=()=>!!activeStop()?.room
const lastStop=Array(districts.length).fill(null)

function buildMap(){
 $('#regions').innerHTML=districts.map((r,i)=>'<button data-region="'+i+'">'+r.name+'</button>').join('')
 $$('#regions button').forEach((el,i)=>el.onclick=()=>changeDistrict(i))
 for(const v of mapStops.values()){
  const el=document.createElement('button')
  v.button=el
  el.style.left=v.x+'%';el.style.top=v.y+'%'
  if(v.room){
   el.className='pin destination '+v.action
   el.dataset.stop=v.key
   el.innerHTML='<svg aria-hidden="true"><use href="#'+v.icon+'"/></svg>'+v.name+(v.action==='daily'?'<small></small>':'')
   el.title={daily:'오늘의 15분',words:'그림 찾기 · 단어 연습',studio:'자기소개 · 내 원고',reading:'고전과 창작집 낭독'}[v.action]
   el.onclick=()=>{selectRoom(v);enterDestination()}
  }else{
   el.className='pin band'+v.level
   el.dataset.i=v.key;el.textContent=v.name
   el.setAttribute('aria-label',v.name+' · '+ranks[v.level]+' 추천')
   el.onclick=()=>{travel(v.key);if(innerWidth<=850)$('#card').scrollIntoView({block:'nearest'})}
  }
  $('#pins').append(el)
 }
 $('#resume').onclick=()=>{travel(...s.route);$('#start').click()}
 $('#visitRoom').onclick=enterDestination
 $('#returnToTalk').onclick=()=>travel(p,t,false)
}
function changeDistrict(i){
 if(activeStop().region===i||state!=='home')return
 const last=lastStop[i]
 if(last?.room)selectRoom(last,false)
 else travel(last?.key??districts[i].entry,last?.topicIndex,false)
}
function moveOnMap(dir){
 const current=activeStop(),v=mapStops.get(current.arrows[dir])
 if(!v||v===current)return
 if(v.room)selectRoom(v)
 else travel(v.key)
}
function mapShortcuts(){
 const v=activeStop()
 $('#help').textContent=v.room?'방향키 이동　·　Enter 입장　·　G 지도 전환　·　Esc 회화로':'V 단어 탐험　·　방향키 이동　·　G 지도 전환　·　R 다른 주제　·　Enter 시작'
}
function mapQuest(n){
 for(const el of $$('#pins .daily')){
  const progress=n===5?'✓':n+'/5'
  if(el.lastElementChild.textContent!==progress){
   el.lastElementChild.textContent=progress
   el.classList.toggle('stamped',n===5)
   el.setAttribute('aria-label','오늘의 퀘스트 '+(n===5?'완료':n+'단계 완료, 전체 5단계'))
  }
 }
 const status=$('#roomQuestStatus')
 if(status)status.textContent=n===5?'오늘의 5단계 완주':n+' / 5　·　'+actions[s.log[day()]?.done.indexOf(false)??0]
}
function showStop(dest,animate=true){
 const old=activeStop(),here=$('#hero')
 mapPoint=dest.key
 lastStop[dest.region]=dest.room?dest:{key:dest.key,topicIndex:t}
 if(flight)flight.cancel()
 if(animate&&dest!==old&&old.region===dest.region&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const via=dest.region===0?[52,52]:[50,54]
  const distance=Math.hypot(old.tx-dest.tx,old.ty-dest.ty)
  const route=dest.region===0&&!old.room&&!dest.room?places[old.key].paths?.[dest.key]?.slice(0,-1):null
  const path=[[old.tx,old.ty],...(route||(distance>46?[via]:[])),[dest.tx,dest.ty]]
  flight=here.animate(path.map(([x,y])=>({left:x+'%',top:y+'%'})),{duration:Math.min(760,180+distance*8),easing:'ease-in-out'})
 }
 here.style.left=dest.tx+'%';here.style.top=dest.ty+'%'
 const n=dest.region,map=$('#map')
 regionArt(map,n)
 map.dataset.district=n
 map.setAttribute('aria-label',districts[n].name+' 지도')
 $$('#regions button').forEach((el,i)=>el.setAttribute('aria-pressed',n===i))
 for(const v of mapStops.values()){
  v.button.hidden=v.region!==n
  v.button.setAttribute('aria-pressed',dest===v)
 }
 const last=s.route
 $('#resume').hidden=!last||!places[last[0]]?.lessons[last[1]]||!s.positions[last.join('-')]||(!dest.room&&last[0]===p&&last[1]===t)
 if(!$('#resume').hidden){
  const button=$('#resume')
  button.title=places[last[0]].name+' · '+places[last[0]].lessons[last[1]].title+' 이어하기'
  button.setAttribute('aria-label',button.title)
  button.textContent='이어하기'
 }
 $('#card').hidden=!!dest.room
 $('#station').hidden=!dest.room
 $$('.legend').forEach((el,j)=>el.setAttribute('aria-pressed',s.focus===j))
 mapShortcuts()
}
function selectRoom(v,animate=true){
 sound.stop()
 showStop(v,animate)
 const name=v.action
 const studio=name==='studio',daily=name==='daily',words=name==='words'
 const book=studio||name==='reading'?roomBook(name):null
 const idx=book?s.reading[book.id]?.index||0:0
 const cover=$('#stationScene')
 cover.className=v.art
 regionArt(cover,daily?v.region:null)
 $('#stationName').textContent=daily?'오늘의 15분':v.name
 $('#stationArea').textContent=districts[v.region].name+'　/　'+(daily?'분수 광장':studio?'개인방송실':words?'탐험관':'낭독')
 const info=$('#stationInfo')
 if(book){
  const model=studio&&ownScript.get(book.id+'-'+idx)||book.lines[idx][0]
  info.innerHTML='<b>'+esc(book.title)+'</b><p>'+esc(studio?'한 문장씩 따라 하고 내 이야기로 바꿔 보세요.':'글을 골라 듣고 한 문장씩 소리 내어 읽어 보세요.')+'</p><div><small>'+(idx?'이어서 읽기 · '+(idx+1)+'번째 문장':'첫 문장')+'</small><strong lang="en">'+esc(model)+'</strong></div>'
 }else if(words){
  info.innerHTML='<b>그림 속 단어부터 회화까지</b><p>물건을 찾고, 배운 단어로 직접 말해 보세요.</p><div><small>만난 단어</small><strong>'+number(Object.keys(vocab.cards).length)+' / '+number(lex.length)+'개</strong></div>'
 }else{
  info.innerHTML='<b>오늘의 퀘스트</b><p>어느 지역에서든 오늘의 학습을 이어갈 수 있어요.</p><div><small>오늘의 진도</small><strong id="roomQuestStatus"></strong></div>'
 }
 $('#visitRoom').textContent=(daily?'퀘스트 열기':words?'단어 탐험 시작':idx?'이어서 연습하기':studio?'자기소개 연습하기':'낭독 시작하기')+'　›'
 const more=$('#stationMore')
 more.textContent=daily?'복습 수첩':words?'내 단어장':studio?'원고 목록':'책장'
 more.onclick=()=>{
  if(book)openShelf(book.shelf)
  else if(words){openWords();wordScreen('book')}
  else bookReview()
 }
 $('#returnToTalk').textContent=place().name+' 회화로'
 stats()
}
function bookReview(){$('#review').click()}
function enterDestination(){
 const v=activeStop()
 if(state==='home'&&v?.room)$('#'+v.action).click()
}
