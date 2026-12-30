'use strict'
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const places=COURSE.town, all=places.flatMap(p=>p.lessons), key='teoland.practice.v1.'+COURSE.id
const asset='courses/'+COURSE.id+'/'
const defaults={log:{},weak:{},reading:{},books:{},bookNotes:{},p:1,t:COURSE.town[1].lessons.findIndex(l=>l.starter),mode:0,speed:.9,sound:'pack',device:'',notes:{},stamps:{},positions:{},days:{},recent:[],repeat:1,translations:true,visits:{},seen:{},choices:{},hideWords:false,route:null,focus:0,edition:87}
let saveError=false, store
try {store=JSON.parse(localStorage.getItem(key)||'null')}catch{saveError=true}
const s=Object.assign({},defaults,store||{})
if(store&&store.edition!==87){
 s.focus=store.focus>=0?store.focus+1:-1
 if(s.vocab&&Number.isInteger(s.vocab.level)){s.vocab.level++;s.vocab.topics={};delete s.vocab.round}
 s.edition=87
}
if(COURSE.localOnly)s.sound='local'
if(!places[s.p]?.lessons[s.t]){s.p=10;s.t=25}
let p=s.p,t=s.t,k=0,state='home',revealed=false,hinted=false,trans=true,listenOnly=false,recall=false
let lastAction=Date.now()
for(const event of ['pointerdown','keydown','touchstart']) addEventListener(event,()=>lastAction=Date.now(),{passive:true})
let toastTimer,flight,lastTick=Date.now(),focusBefore,drill=false,session=0,returning=null
const place=()=>places[p], topic=()=>place().lessons[t], pair=()=>topic().pairs[k], uuid=()=>topic().id+'-'+k
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]))
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
let pauseStorage=false
function storeIt(){if(pauseStorage)return false;try{localStorage.setItem(key,JSON.stringify(s));return true}catch{saveError=true;toast('저장이 차단됐어요. 브라우저의 사이트 저장 권한을 확인하세요.')}}
function toast(text){let z=$('#toast');z.textContent=text;z.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>z.hidden=true,3300)}
function clock(ms){const sec=Math.floor((ms||0)/1000);return [Math.floor(sec/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':')}
function due(){return Object.entries(s.notes).filter(([id,c])=>c.due<=day()).map(a=>a[0])}
function stats(){
 $('#time').textContent=clock(s.days[day()]);$('#count').textContent=Object.keys(s.stamps).length+' / '+all.length
 $('#due').textContent=due().length+readingDue().length||'';dailyStats()
}
function tick(){
 const now=Date.now(),delta=Math.min(5000,Math.max(0,now-lastTick));lastTick=now
 if(!document.hidden&&($('#panel').open?!!$('#dailyPractice'):state!=='home')&&(now-lastAction<120000||continuous||sound.busy())){
  const today=day();s.days[today]=(s.days[today]||0)+delta;session+=delta
  if(Math.floor(session/12000)!==Math.floor((session-delta)/12000))storeIt()
 }
 stats()
}
const ranks=['왕초급','초급','중급','고급']
const face=(el,i)=>{
 if(i>=15&&i<places.length){
  const n=i-15
  el.style.backgroundImage='url(assets/faces90.webp)'
  el.style.backgroundSize='406% 406%'
  el.style.backgroundPosition=(1+(n%4)*98/3)+'% '+(1+Math.floor(n/4)*98/3)+'%'
  return
 }
 const sheet=i<6?'people.webp':i<10?'neighbors.webp':i===10?'dana.webp':'partners.webp',c=i<6?3:2,b=i<6?i:i<10?i-6:i-11
 el.style.backgroundImage='url(assets/'+sheet+')'
 el.style.backgroundSize=i===10?'cover':(100*c+3)+'% 203%'
 el.style.backgroundPosition=i===10?'center':(b%c*99/(c-1)+.5)+'% '+(b>=c?99.5:.5)+'%'
}
const visited=i=>s.seen[i]||[]
function recentTopic(index,level=s.focus){
 const pool=places[index].lessons
 if(level===0&&pool.filter(l=>l.starter).length===1)return pool.findIndex(l=>l.starter)
 const previous=s.visits[index]
 const available=pool.map((l,i)=>i).filter(i=>i!==previous&&!(index===p&&i===t))
 let deck=available.filter(i=>!visited(index).includes(i))
 if(!deck.length){s.seen[index]=[];deck=available}
 if(level>=0&&!deck.some(i=>pool[i].level===level)){
  const again=available.filter(i=>pool[i].level===level)
  if(again.length){s.seen[index]=visited(index).filter(i=>pool[i].level!==level);deck=again}
 }
 const fresh=deck.filter(i=>!s.stamps[pool[i].id]&&s.positions[pool[i].id]==null)
 const filtered=deck.filter(i=>pool[i].level===level)
 const newAtLevel=fresh.filter(i=>pool[i].level===level)
 const choices=newAtLevel.length?newAtLevel:filtered.length?filtered:fresh.length?fresh:deck
 // Prefer a fresh opening and a different sequence of questions, even when the topic titles differ.
 const latest=visited(index).slice(-3).map(i=>pool[i]).filter(Boolean)
 if(!latest.length||choices.length<2)return choices[Math.floor(Math.random()*choices.length)]??0
 const used=new Set(latest.flatMap(l=>l.pairs.map(r=>r[0])))
 const ranked=choices.map(i=>({i,overlap:pool[i].pairs.reduce((n,row)=>n+Number(used.has(row[0])),0)})).sort((a,b)=>a.overlap-b.overlap)
 const top=ranked.filter(r=>r.overlap<=ranked[0].overlap+1)
 return top[Math.floor(Math.random()*top.length)].i
}
function route(level){
 const summary=['한 번에 한마디씩, 6번 주고받아요. 처음에는 카페에서 시작해 보세요.','짧게 요청하고 취향을 답하는 곳부터 시작해요.','여행 중 생긴 일을 설명하고 필요한 정보를 물어보세요.','현장의 문제를 설명하고 일정과 조건을 협의해 보세요.']
 const entries=places.map((v,i)=>[v,i]).filter(([v])=>level===0||v.level===level).sort((a,b)=>Number(b[1]===1)-Number(a[1]===1))
 openPanel(ranks[level]+' 추천 장소','<p>'+summary[level]+'</p>'+entries.map(([v,i])=>{
  const subset=v.lessons.filter(l=>l.level===level)
  return '<button class="item route" data-go="'+i+'"><span>'+v.name+'<small>'+esc(subset[0]?.title)+'</small></span><b>'+ranks[level]+' '+subset.length+'개 ›</b></button>'
 }).join(''))
 $$('#body .route').forEach(el=>el.onclick=()=>{const i=+el.dataset.go;closePanel();setFocus(level);travel(i,recentTopic(i,level));if(innerWidth<=850)$('#card').scrollIntoView({block:'nearest'})})
}
$$('.legend').forEach((el,i)=>el.onclick=()=>route(i))
function travel(i,j,animate=true){
 if(state!=='home')return
 sound.stop();const dest=places[i]
 if(j===undefined)j=(i===11&&s.visits[i]==null&&s.focus===1)?0:recentTopic(i)
 s.seen[i]=[...new Set([...visited(i),j])]
 p=s.p=i;t=s.t=j;s.visits[p]=t;s.recent=[...s.recent.filter(x=>x!==topic().id),topic().id].slice(-16)
 showStop(mapStops.get(i),animate)
 face($('.cover .face'),p);$('#place').textContent=dest.name+'　/　'+dest.lessons.length+'개 상황'
 $('#name').textContent=dest.npc;$('#role').textContent=dest.role+' · 회화 파트너'
 $('#random').textContent=s.focus===0&&place().lessons.filter(l=>l.starter).length===1?'다른 장소 ↻':'다른 주제 ↻'
 $('#title').textContent=topic().title;$('#scene').textContent=topic().scene
 $('#rank').textContent=ranks[topic().level];$('#rank').className='rank band'+topic().level
 $('#topicIndex').textContent=(s.stamps[topic().id]?'✓ 완료':'오늘의 장면')+' · '+topic().pairs.length+'문답'
 $('#openQ').textContent=topic().pairs[0][0];$('#openK').textContent=topic().pairs[0][1]
 $('#openK').hidden=!s.translations
 mode(s.mode);stats();storeIt()
}
function mode(index){
 s.mode=index
 $$('#level button').forEach((e,i)=>e.setAttribute('aria-pressed',i===s.mode))
 $('#guide').textContent=['두 사람의 발음을 듣고 나면 다른 답변도 연습해 보세요.','질문을 듣고 뜻을 보며 답을 떠올려 보세요.','자막 없이 먼저 듣고, 내 말로 답해 보세요.'][s.mode]
 let next=s.positions[topic().id]||0
 $('#start span').textContent=next?place().npc+' · 이어하기 · '+(next+1)+'번째 문답':place().npc+' · 회화 시작'
 storeIt()
}
function init(){
 document.title='테오랜드 0.9.0 · 테오와 떠나는 '+COURSE.language+' 여행'
 $('#edition').textContent='테오와 떠나는 '+COURSE.language+' 여행'
 buildMap()
 lastTick=Date.now()
 setInterval(tick,1000)
 $$('#level button').forEach((el,i)=>el.onclick=()=>mode(i))
 travel(p,s.stamps[topic().id]&&s.positions[topic().id]==null?recentTopic(p):t,false)
 if(saveError)toast('이 브라우저에서는 기록 저장이 어려워요.')
}
function openPanel(title,html){
 cancelSequence()
 if(state==='solo'&&$('#allRead')){if(sound.busy())sound.reset();soloRecording('cancel');$('#allRead').textContent='전체 듣기';$('#allRead').onclick=()=>soloPlay('all')}
 if(sound.busy())stopRecording()
 sound.stop();const dialog=$('#panel')
 $('#heading').textContent=title;$('#body').innerHTML=html
 if(!dialog.open){focusBefore=document.activeElement;dialog.showModal()}
 dialog.scrollTop=0
}
function closePanel(){if($('#panel').open)$('#panel').close()}
$('#close').onclick=closePanel
$('#panel').onclose=()=>{if(!$('#panel').open&&($('#allTerms')||$('#dailyPractice')))sound.stop();if(focusBefore?.isConnected&&focusBefore.offsetWidth)focusBefore.focus({preventScroll:true});lastTick=Date.now()}
function catalog(){
 const current=place().lessons
 openPanel(place().name+' · '+current.length+'개 주제','<input id="findTopic" type="search" aria-label="모든 지역 주제 검색" placeholder="모든 지역 검색 · 셔틀랙, 가격 협상, airport"><div id="bands" class="tab">'+['전체',...ranks].map((name,i)=>'<button data-level="'+(i-1)+'" aria-pressed="'+(i===0)+'" '+(i&&!current.some(l=>l.level===i-1)?'disabled':'')+'>'+name+'</button>').join('')+'</div><div id="list"></div>')
 let band=-1
 const matchKey=text=>text.toLowerCase().replace(/[ ·]/g,'')
 const search=$('#findTopic')
 search.oninput=()=>filter(band)
 search.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return
  if(e.key==='ArrowDown'||e.key==='Enter'){
   e.preventDefault();e.stopPropagation()
   const first=$('#list button')
   if(e.key==='Enter'&&$('#list').childElementCount===2)first?.click()
   else first?.focus()
  }
 }
 function filter(level){
  band=level
  const query=matchKey(search.value.trim())
  $('#heading').textContent=query?'모든 지역 · 주제 검색':place().name+' · '+current.length+'개 주제'
  $$('#bands button').forEach(el=>{el.setAttribute('aria-pressed',+el.dataset.level===level);el.disabled=!query&&+el.dataset.level>=0&&!current.some(l=>l.level===+el.dataset.level)})
  if(query){
   const hits=[]
   places.forEach((v,i)=>v.lessons.forEach((l,j)=>{
    if(level>=0&&l.level!==level)return
    const header=districts[mapStops.get(i).region].name+' · '+v.name
    const key=matchKey(header+' '+v.role+' '+v.npc+' '+l.title)
    if(key.includes(query)||matchKey(l.pairs[0][0]+' '+l.scene).includes(query))
     hits.push({i,j,l,header,priority:matchKey(l.title).includes(query)?0:key.includes(query)?1:2})
   }))
   hits.sort((a,b)=>a.priority-b.priority||a.l.level-b.l.level)
   $('#list').innerHTML='<p id="foundCount">'+(hits.length?number(hits.length)+'개 주제'+(hits.length>100?' · 먼저 100개를 표시해요. 더 구체적으로 검색해 보세요.':''):'일치하는 주제가 없어요. 장소나 설비 이름을 짧게 입력해 보세요.')+'</p>'+hits.slice(0,100).map(({i,j,l,header})=>'<button class="item" data-place="'+i+'" data-j="'+j+'"><span><small>'+esc(header)+' · '+ranks[l.level]+'</small>'+esc(l.title)+'</span><b>'+(s.stamps[l.id]?'✓ 연습함':s.positions[l.id]?'이어하기':'선택')+' ›</b></button>').join('')
   $$('#list button').forEach(el=>el.onclick=()=>{const i=+el.dataset.place,j=+el.dataset.j;closePanel();setFocus(places[i].lessons[j].level);travel(i,j);if(innerWidth<=850)$('#card').scrollIntoView({block:'nearest'})})
   $('#panel').scrollTop=0
   return
  }
  $('#list').innerHTML=current.map((l,i)=>level>=0&&level!==l.level?'':'<button class="item '+(i===t?'gold':'')+'" data-j="'+i+'"><span><small class="rank band'+l.level+'">'+ranks[l.level]+'</small>'+esc(l.title)+'</span><b>'+(s.positions[l.id]?'이어하기 '+(s.positions[l.id]+1):s.stamps[l.id]?'✓ 연습함':l.pairs.length+'문답')+'</b></button>').join('')
  $$('#list button').forEach(el=>el.onclick=()=>{closePanel();const j=+el.dataset.j;if(s.focus===0||current[j].starter)setFocus(current[j].level);travel(p,j)})
  $('#panel').scrollTop=0
 }
 $$('#bands button').forEach(el=>el.onclick=()=>filter(+el.dataset.level))
 filter(-1)
}
$('#catalog').onclick=catalog
$('#random').onclick=()=>s.focus===0&&place().lessons.filter(l=>l.starter).length===1?route(0):travel(p,recentTopic(p))
function part(side,i=k){
 const q=side==='q',id=topic().id+'-'+i,alt=!q&&s.choices[id]===1
 if(q&&followUp(i))return {id:id+'f',text:followUp(i)[0],voice:p,side}
 return {id:id+(q?'q':alt?'b':'a'),text:topic().pairs[i][q?0:alt?6:2],voice:q?p:11,side}
}
function status(text){$('#status').textContent=text}
function play(items,feedback=''){
 cancelSequence()
 if(sound.busy())return
 return sound.play(items,s,(item,n)=>{
  $$('.playing').forEach(x=>x.classList.remove('playing'))
  if(item){
   if(state==='lesson'){$('#line-'+item.side)?.classList.add('playing');status(item.term?'표현 듣는 중…':item.own?'내 녹음 재생 중':(item.side==='q'?place().npc:'테오')+' 발음 듣는 중…')}
   else if(!item.term)$('#preview').classList.add('playing')
  }else if(n===-1){
   const text=s.sound==='local'?'기기에서 해당 언어 음성을 찾지 못했어요. 설정에서 준비된 음성을 선택해 주세요.':'이 표현은 기기 영어 음성이 필요해요. 학습 설정에서 내장 음성을 확인하세요.'
   if(state==='lesson')status(text);else toast(text)
  }else if(state==='lesson')status(feedback||'먼저 소리 내어 말해 보세요. 녹음은 선택 사항입니다.')
 })
}
const repeated=x=>Array.from({length:s.repeat},()=>x)
$('#preview').onclick=()=>play([part('q',0)])
function start(idx=0,review=false){
 closePanel();sound.reset();lastTick=Date.now();state='lesson';drill=review;session=0
 $('#vocab').hidden=true;$('#home').hidden=true;$('#paths').hidden=true;$('#solo').hidden=true;$('#lesson').hidden=false
 face($('.portrait .face'),p);$('#location').textContent=place().name+' · '+place().role
 $('#tutor').textContent=place().npc;$('#story').textContent=topic().title;$('#storyText').textContent=topic().scene
 $('#help').textContent='B 다른 답변　·　F1 힌트　·　S 따라 말하기　·　M 녹음　·　Enter 다음'
 newPair(idx);window.scrollTo(0,0)
}
function home(){
 if(state==='home')return
 $('#vocab').hidden=true
 cancelSequence();tick();sound.reset();closePanel();state='home';showRecord('cancel')
 if(returning){[p,t]=returning;returning=null}
 $('#home').hidden=false;$('#paths').hidden=false;$('#solo').hidden=true;$('#lesson').hidden=true
 if(roomSelected())selectRoom(activeStop(),false)
 else travel(p,(!drill&&s.stamps[topic().id]&&s.positions[topic().id]==null)?recentTopic(p):t,false)
 drill=false;window.scrollTo(0,0)
}
$('#back').onclick=home;$('#logo').onclick=()=>state==='home'&&roomSelected()?travel(p,t,false):home()
$('#start').onclick=()=>{prepareReplies(topic());start(s.positions[topic().id]||0)}
function newPair(idx){
 window.scrollTo(0,0)
 $('#recTools').hidden=true;$('#tools').setAttribute('aria-expanded','false');$('#tools').textContent='연습 도구 ⌄'; exchangeChoice=null
 cancelSequence()
 sound.reset();k=idx;hinted=false;recall=drill;revealed=!drill&&s.mode===0
 trans=!drill&&s.mode!==2&&s.translations;listenOnly=!drill&&s.mode===2
 if(!drill){s.positions[topic().id]=k;if(k>0)s.route=[p,t];storeIt()}
 showRecord('cancel');paint()
 const q=part('q')
 play(revealed?[q,...repeated(part('a'))]:[q],revealed?'이제 테오의 대사를 따라 해 보세요.':'답이 생각나지 않으면 첫마디 힌트를 눌러 보세요.')
}
function line(side,actor,phrase,meaning){
 let body=esc(phrase)
 const chunk=(side==='a'&&vocab.recommend?.[uuid()])||pair()[4].split(/…|[.]{3}/)[0].replace(/[.?! ]+$/,'').trim()
 const pos=phrase.toLowerCase().indexOf(chunk.toLowerCase())
 if(revealed&&chunk&&pos>=0){
  body=esc(phrase.slice(0,pos))+'<mark>'+esc(phrase.slice(pos,pos+chunk.length))+'</mark>'+esc(phrase.slice(pos+chunk.length))
 }
 return '<button class="line" id="line-'+side+'"><small>'+actor+'<svg><use href="#vol"/></svg></small><strong lang="'+COURSE.id+'">'+body+'</strong>'+(meaning?'<span>'+esc(meaning)+'</span>':'')+'</button>'
}
function paint(){
 if(shadowActive)sound.stop()
 art()
 const r=pair(),alt=!!s.choices[uuid()], [q,qk]=followUp(k)||r, [,,,,cue,tip]=r, a=r[alt?6:2],ak=r[alt?7:3]
 const other=r[alt?2:6]
 $('#prev').disabled=drill||k===0
 $('#variant').hidden=!revealed
 $('#variant').innerHTML=revealed?'<b>다른 답변 '+(alt?'A':'B')+' ↔</b><span lang="en">'+esc(other)+(trans?'<small lang="ko">'+esc(r[alt?3:7])+'</small>':'')+'</span><svg><use href="#vol"/></svg>':''
 const hints=ladder(a),prefix=hints[Number(hinted)-1]||hints[0]
 $('#continuous').hidden=drill
 $('#phase').textContent=drill?'기억 꺼내기':(k+1)+' / '+topic().pairs.length+' 문답'+(vocab.recommend?.[uuid()]?' · 내 단어':'')
 $('#lesson .track span').style.width=((k+1)/topic().pairs.length*100)+'%'
 $('#speed').textContent=s.speed.toFixed(2).replace(/0$/,'')+'×'
 $('#exchange').innerHTML=line('q',place().npc,listenOnly?'먼저 들어 보세요':q,trans?qk:'')+
 line('a','테오　·　내 대답 '+(alt?'B':'A'),revealed?a:hinted?prefix.replace(/[.?!…]+$/,'')+'…':recall?'기억해서 말해 보기':'어떻게 답할까요?',trans||recall?ak:'')
 $('#line-q').onclick=()=>play([part('q')])
 $('#line-a').onclick=()=>{cancelSequence();exchangeChoice=null;revealed=true;listenOnly=false;paint();play(repeated(part('a')))}
 $('#tip').textContent=!revealed?(hinted?(hinted<hints.length?'다음 힌트에서 문장 뼈대를 볼 수 있어요.':'남은 부분을 내 말로 채워 보세요.'):'예문과 달라도 괜찮아요. 내 말로 먼저 답한 뒤 비교하세요.'):alt?'함께 익혀요　·　'+r[11].replace('=',' → '):cue+'　·　'+tip
 updateLesson()
 $('#meaning').textContent=trans?'해석 숨기기':'해석 보기'
 $('#reveal').textContent=revealed?'답 가리기':hinted?(hinted<hints.length?'한 번 더 힌트':'예문 듣기'):'첫마디 힌트'
 $('#star').textContent=s.notes[uuid()]?'★ 수첩':'☆ 저장';$('#star').classList.toggle('saved',!!s.notes[uuid()])
 $('#next').textContent=!revealed?'예문 확인 →':drill?'복습 평가 →':k+1===topic().pairs.length?'연습 마침 →':'다음 문답 →'
}
$('#prev').onclick=()=>{if(!drill&&k)newPair(k-1)}
$('#variant').onclick=()=>{
 if(sound.busy()||!revealed)return
 stopRecording()
 exchangeChoice=null;if(vocab.recommend)delete vocab.recommend[uuid()];s.choices[uuid()]=s.choices[uuid()]?0:1;storeIt();paint();play(repeated(part('a')),'이번에는 바꾼 표현으로 소리 내어 말해 보세요.')
}
$('#again').onclick=()=>play(revealed?[part('q'),...repeated(part('a'))]:[part('q')])
$('#speed').onclick=()=>{let v=[.75,.9,1,1.1];s.speed=v[(v.indexOf(s.speed)+1)%v.length];storeIt();paint();$('#again').click()}
$('#meaning').onclick=()=>{sound.stop();cancelSequence();trans=!trans;listenOnly=false;paint()}
$('#reveal').onclick=()=>{
 if(revealed){sound.stop();cancelSequence();exchangeChoice=null;revealed=false;hinted=false;recall=true;status('먼저 말해 보고 예문과 비교해 보세요.')}
 else if(Number(hinted)<ladder(part('a').text).length){
  if(!hinted)flagHint(uuid())
  hinted=Number(hinted)+1;listenOnly=false
  status(hinted===1?'첫마디를 보며 떠올려 보세요.':'문장 끝을 이어 말해 보세요.')
 }
 else{$('#line-a').click();return}
 paint()
}
let continuous=false
function cancelSequence(){
 if(!continuous)return
 continuous=false;sound.stop();$('#continuous').textContent='연속 듣기';status('멈췄어요. 지금 문장부터 연습할 수 있어요.')
}
$('#continuous').onclick=()=>{
 if(continuous){cancelSequence();return}
 stopRecording();continuous=true;$('#continuous').textContent='듣기 중단'
 const list=topic().pairs.flatMap((_,i)=>['q','a'].map(side=>({...part(side,i),index:i})))
 sound.play(list,s,(entry,n)=>{
  if(!entry){cancelSequence();status(n<0?'재생할 수 없어요. 학습 설정에서 음성을 확인하세요.':'대화를 다 들었어요. 다시 듣거나 직접 말해 보세요.');return}
  k=entry.index;revealed=true;hinted=false;listenOnly=false;trans=s.translations;paint()
  $('#line-'+entry.side).classList.add('playing')
  status((entry.side==='q'?place().npc:'테오')+'의 문장 · 전체 대화 듣는 중')
 })
}
function stopRecording(){cancelSequence();sound.reset();showRecord('cancel')}
function showRecord(result){
 const busy=result==='recording'||result==='pending'
 $('#record span').textContent=result==='recording'?'녹음 끝내기':result==='pending'?'요청 취소':sound.has()?'다시 녹음':'따라 녹음'
 $('#record').classList.toggle('hot',busy);$('#compare').disabled=!sound.has()||busy
 $$('#next,#again,#reveal,#speed,#meaning,#continuous,#variant,#hideTerms,#tools,#wordMenu,#miniTerms,#shadow,#recentLines,.line,.visual,.swap,.previous button').forEach(el=>el.disabled=busy)
 $('#prev').disabled=busy||drill||!k
 if(!busy&&state==='lesson')$('#miniTerms').disabled=$('#wordMenu').disabled=!revealed
 const message={pending:'마이크를 허용하면 녹음이 시작됩니다.',recording:'내 목소리 녹음 중 · 끝나면 같은 버튼을 누르세요. 최대 18초',missing:'이 환경에서 녹음을 지원하지 않아요. HTTPS 또는 로컬 주소를 사용해 주세요.',denied:'마이크 권한이 없어요. 듣기와 말하기는 계속할 수 있어요.',failed:'녹음 장치를 확인해 주세요. 소리 내어 따라 해도 좋아요.',short:'너무 짧아요. 한 문장을 말하고 녹음을 끝내세요.',cancel:'',done:'예문과 내 목소리를 차례로 들어 보세요.'}
 status(message[result]||'')
 if(result==='done')compare()
}
function compare(){
 if(!sound.has())return
 revealed=true;listenOnly=false;paint()
 play([exchangeChoice||part('a'),{own:true,side:'a'}],'강하게 들리는 단어와 말의 리듬을 비교해 보세요.')
}
$('#record').onclick=()=>{cancelSequence();openRecorder();sound.record(showRecord)};$('#compare').onclick=compare
$('#next').onclick=()=>{
 if(!revealed){$('#line-a').click();return}
 if(drill){grade();return}
 if(k+1<topic().pairs.length)newPair(k+1)
 else finish()
}
function keep(id=uuid()){
 if(!s.notes[id])s.notes[id]={efactor:2.5,interval:0,repetition:0,due:day()}
 storeIt();stats();paint()
}
$('#star').onclick=()=>{if(s.notes[uuid()]){book();return}keep();status('복습 수첩에 저장했어요. 답을 가리고 다시 연습할 수 있어요.')}
function finish(){
 if(s.positions[topic().id]==null&&!drill){showSummary();return}
 tick();sound.reset();showRecord('cancel')
 const id=topic().id; delete s.positions[id];if(s.route?.join('-')===id)s.route=null;s.stamps[id]=(s.stamps[id]||0)+1
 finishTalk(id)
 showSummary()
}
function showSummary(){
 openPanel('한 장면을 마쳤어요','<div class="finish"><img src="assets/teo.webp" alt="">'+esc(topic().title)+'<br><b>'+topic().pairs.length+'문답 · '+clock(session)+'</b></div><p>'+(topic().starter?'짧은 대답 12개를 두 가지씩 연습할 수 있어요.':'20개 답변과 단어 20개, 표현 20개가 있는 장면이에요.')+' 힌트를 쓴 문답과 오늘 복습할 표현을 수첩에 담았어요.</p><button id="dayNext">오늘의 15분 · 다음 연습으로</button><button id="skim">이번 주제 단어·표현 다시 보기</button><button class="gold" id="self">첫 문장 떠올리기</button><button id="more">'+(s.focus===0&&place().lessons.filter(l=>l.starter).length===1?'왕초급 다른 장소':place().name+'의 다른 대화')+'</button><button id="return">마을로 돌아가기</button>')
 $('#dayNext').onclick=()=>{home();dailyPanel()}
 $('#skim').onclick=()=>skim()
 $('#self').onclick=()=>{keep(topic().id+'-0');start(0,true)};$('#more').onclick=()=>{home();if(s.focus===0&&place().lessons.filter(l=>l.starter).length===1)route(0);else $('#start').click()};$('#return').onclick=home
}
function reviewLine(id){
 const [a,b,c]=id.split('-').map(Number)
 if(!returning)returning=[p,t]
 p=a;t=b;start(c,true)
}
function grade(){
 stopRecording()
 openPanel('얼마나 기억났나요?','<p>'+esc(part('a').text)+'<br>'+esc(pair()[s.choices[uuid()]?7:3])+'</p><button data-grade="1">다시 연습할래요</button><button data-grade="3">힌트로 말했어요</button><button class="gold" data-grade="5">혼자 말했어요</button>')
 $$('#body [data-grade]').forEach(el=>el.onclick=()=>{
  const id=uuid(),grade=Number(el.dataset.grade),old=s.notes[id]
  if(!old)return home()
  schedule(id,grade)
  storeIt();const next=due().find(item=>item!==id)
  if(next)reviewLine(next);else{home();toast(grade===1?'오늘 다시 연습할 수 있게 남겼어요.':'다음 복습일 · '+s.notes[id].due)}
 })
}
function book(){
 const ids=Object.keys(s.notes).sort((a,b)=>s.notes[a].due.localeCompare(s.notes[b].due))
 const solo=ids.filter(id=>s.notes[id].independent).length
 openPanel('복습 수첩　·　오늘 '+(due().length+readingDue().length)+'개',shelfNotes()+(Object.keys(s.stamps).length?'<button id="pastTerms">마친 주제의 단어·표현 복습</button>':'')+'<p><b>혼자 말했어요 '+solo+'개</b>　·　저장한 문답 '+ids.length+'개<br>최근 복습에서 직접 평가한 기록입니다. 아래 뜻을 보고 영어로 먼저 말해 보세요.</p>'+
 (ids.length?ids.map(id=>{
 const [i,j,m]=id.split('-').map(Number),note=s.notes[id],item=places[i].lessons[j].pairs[m]
 return '<button class="item" data-note="'+id+'"><span>'+esc(item[s.choices[id]?7:3])+'<small>'+places[i].name+' · '+places[i].npc+(note.independent?' · 혼자 말함':'')+'</small></span><b>'+(note.due<=day()?'오늘 연습':note.due.slice(5))+'</b></button>'
 }).join(''):'<p>아직 저장한 표현이 없어요. 연습 중 ☆ 저장을 눌러 보세요.</p>'))
 bindShelfNotes()
 if($('#pastTerms'))$('#pastTerms').onclick=()=>{
  openPanel('마친 주제 복습',Object.keys(s.stamps).reverse().map(id=>{
   const [i,j]=id.split('-').map(Number),l=places[i]?.lessons[j]
   return !l?'':'<button class="item" data-skim="'+id+'"><span>'+esc(l.title)+'</span><b>'+esc(places[i].name)+'</b></button>'
  }).join(''))
  $$('#body [data-skim]').forEach(el=>el.onclick=()=>{const [i,j]=el.dataset.skim.split('-').map(Number);skim(places[i].lessons[j])})
 }
 $$('#body [data-note]').forEach(el=>el.onclick=()=>reviewLine(el.dataset.note))
}
$('#review').onclick=book
