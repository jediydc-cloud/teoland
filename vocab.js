'use strict'
// One local progress entry per spelling. A scene and a word quiz share the same review schedule.
const lex=COURSE.lexicon,byWord=new Map(lex.map(x=>[x.word,x]))
const atlas=COURSE.scenes
const vocab=s.vocab??={level:0,scene:0,kind:0,topics:{},cards:{},places:{},stars:{},page:'find'}
const statOf=w=>vocab.cards[byWord.get(w).id]
const soundIcon='<svg aria-hidden="true"><use href="#vol"/></svg>'
const wordPart=w=>({id:byWord.get(w).id,voice:4,text:w})
const speakWord=(w,line)=>sound.play([wordPart(w),...(line?[{id:line.id,text:line.en,voice:11}]:[])],s,(part,n)=>{
 if(!part&&n===-1)toast('기기 영어 음성을 확인해 주세요.')
})
function shuffled(a){
 const b=a.slice()
 for(let n=b.length-1;n>0;n--){const i=Math.floor(Math.random()*(n+1));[b[i],b[n]]=[b[n],b[i]]}
 return b
}
const wordDue=w=>statOf(w)&&statOf(w).due<=day()
function markWord(w,assisted,kind=-1,correct=!assisted,scene){
 const old=statOf(w)||{n:0,seen:0,miss:0}
 const pending=new Set(old.pending||[])
 if(assisted&&kind>=0)pending.add(kind)
 if(!assisted)pending.delete(kind)
 const n=assisted||pending.size?0:old.due>day()&&old.n?old.n:Math.min(6,old.n+1)
 const date=new Date()
 date.setDate(date.getDate()+[0,1,3,7,14,30,60][n])
 vocab.cards[byWord.get(w).id]={n,seen:old.seen+1,miss:old.miss+Number(!correct),aided:(old.aided||0)+Number(correct&&assisted),pending:[...pending],due:day(date)}
 linkWord(w,assisted,scene,!correct)
 storeIt()
}
const stage=()=>$('#vocab')
const wbody=()=>$('#vbody')
const number=n=>n.toLocaleString('en-US')
let dictionary={q:'',list:'all',filter:'',lv:-1,take:36}
function openWords(){
 closePanel()
 if(state!=='home')home()
 tick();sound.reset();state='vocab';lastTick=Date.now()
 $('#home').hidden=$('#paths').hidden=true
 stage().hidden=false
 $('#help').textContent='1~4 선택　·　Space 발음　·　H 힌트　·　Enter 다음　·　Esc 지도'
 window.scrollTo(0,0)
 wordScreen(vocab.page)
}
$('#words').onclick=openWords
function wordScreen(page){
 sound.stop();vocab.page=page;storeIt()
 stage().innerHTML='<div class="vnav"><button id="exitWords">‹ 테오랜드</button><h2>단어 탐험</h2><div class="tab">'+
 [['find','그림 찾기'],['study','단어 연습'],['book','내 단어장']].map(([id,label])=>'<button data-tab="'+id+'" aria-pressed="'+(page===id)+'">'+label+'</button>').join('')+
 '</div><span id="wordProgress"></span></div><div id="vbody"></div>'
 $('#exitWords').onclick=home
 $$('[data-tab]').forEach(b=>b.onclick=()=>wordScreen(b.dataset.tab))
 if(page==='find')showScene()
 else if(page==='study')wordRound()
 else wordList()
 updateWordCount()
}
function updateWordCount(){
 const bar=$('#wordProgress')
 if(bar)bar.innerHTML='만난 단어 <b>'+number(Object.keys(vocab.cards).length)+' / '+number(lex.length)+'</b>'
}
function wordStar(w){
 return '<button class="wStar" aria-label="단어 즐겨찾기" aria-pressed="'+!!vocab.stars[w]+'" data-star="'+esc(w)+'">'+(vocab.stars[w]?'★':'☆')+'</button>'
}
function bindStars(root){
 for(const b of root.querySelectorAll('[data-star]'))b.onclick=()=>{
  const w=b.dataset.star
  if(vocab.stars[w])delete vocab.stars[w];else vocab.stars[w]=1
  storeIt();b.textContent=vocab.stars[w]?'★':'☆';b.setAttribute('aria-pressed',!!vocab.stars[w])
  if(vocab.page==='book'&&dictionary.list==='star')renderList()
 }
}
const illustrated=(i)=>'atlas tile'+(i%4)+' page'+Math.floor(i/4)
const regions87=['첫 여행','맛있는 거리','여행자의 하루','테오의 일상']
function sceneNav(){
 const n=Math.floor(vocab.scene/4)
 return '<nav class="picturePages" aria-label="그림 모음">'+regions87.map((name,j)=>'<button data-scenes="'+j+'" aria-pressed="'+(j===n)+'">'+name+'</button>').join('')+'</nav><div class="sceneNav">'+atlas.map((a,i)=>Math.floor(i/4)!==n?'':'<button data-scene="'+i+'" aria-pressed="'+(i===vocab.scene)+'"><i class="'+illustrated(i)+'"></i><span>'+esc(a.name)+'<small>'+(vocab.places[i]?.pos||0)+' / '+a.targets.length+'</small></span></button>').join('')+'</div>'
}
function bindScenes(){
 $$('[data-scenes]').forEach(b=>b.onclick=()=>{const start=+b.dataset.scenes*4;vocab.scene=[0,1,2,3].map(j=>j+start).find(x=>vocab.places[x]?.pos!==atlas[x].targets.length)??start;showScene()})
 $$('[data-scene]').forEach(b=>b.onclick=()=>{vocab.scene=+b.dataset.scene;showScene()})
}
function showScene(){
 sound.stop()
 const i=vocab.scene,scene=atlas[i],targets=scene.targets
 const d=vocab.places[i]??={order:shuffled(targets.map(t=>t.word)),pos:0,trouble:[],help:0,assisted:[],missedWords:[]}
 if(d.replay&&d.index===d.replay.length){d.trouble=d.again;delete d.replay;delete d.again}
 const w=d.replay?d.replay[d.index]:d.order[d.pos],t=targets.find(y=>y.word===w)
 storeIt()
 if(!t)return wordFinish(d.trouble,'그림 속 '+targets.length+'개를 다 찾았어요',true)
 let found=false
 const area=targets.map(obj=>{
  const [x,y,r,h]=obj.rect
  return '<button class="spot" data-object="'+obj.word+'" aria-label="'+obj.word+'" style="left:'+x/7.68+'%;top:'+y/5.12+'%;width:'+r/7.68+'%;height:'+h/5.12+'%"></button>'
 }).join('')
 wbody().innerHTML='<section class="paper finder"><div class="canvas"><div id="puzzle" class="'+illustrated(i)+'">'+area+'</div></div><aside class="wordSide">'+
 '<div class="wlabel"><b>'+esc(scene.name)+'</b><span>'+(d.replay?'다시 찾기 '+(d.index+1)+' / '+d.replay.length:(d.pos+1)+' / '+targets.length)+'</span></div><div class="track"><span style="width:'+(100*(d.replay?d.index/d.replay.length:d.pos/targets.length))+'%"></span></div>'+
 '<div class="whead"><button id="hearWord" lang="en">'+w+soundIcon+'</button>'+wordStar(w)+'</div><div id="wMeaning" hidden>'+esc(t.gloss||byWord.get(w).ko)+'</div>'+
 '<div class="helper"><img src="assets/teo.webp" alt="테오"><p id="searchMsg" role="status">단어를 듣고 그림에서 찾아보세요.</p></div>'+
 '<button id="clue">뜻 힌트</button><button id="wordNext" class="gold" hidden>다음 단어 →</button></aside></section>'+sceneNav()
 bindScenes();bindStars(wbody())
 const target=$('[data-object="'+w+'"]')
 function clue(){
  $('#wMeaning').hidden=!d.help
  if(d.help>=2){target.classList.add('glow');$('#clue').disabled=true;$('#clue').textContent='빛나는 물건을 눌러 보세요'}
  else if(d.help)$('#clue').textContent='위치 힌트'
 }
 clue()
 $('#clue').onclick=()=>{d.help++;clue();storeIt();speakWord(w)}
 $('#hearWord').onclick=()=>speakWord(w,found?t:null)
 function hit(btn){
  if(found||!btn)return
  const key=btn.dataset.object
  if(key!==w){
   d.missed=true;storeIt()
   $('#searchMsg').textContent='여기는 '+key+' · '+(targets.find(v=>v.word===key).gloss||byWord.get(key).ko)+'입니다. 다시 찾아보세요.'
   btn.classList.add('miss');setTimeout(()=>btn.classList.remove('miss'),560)
   speakWord(key);return
  }
  found=true;target.classList.remove('glow');target.classList.add('hit')
  const assisted=!!(d.missed||d.help)
  if(!d.scored){
   if(assisted){
    if(d.replay)d.again.push(w)
    else{
     d.trouble.push(w)
     if(d.missed)(d.missedWords??=[]).push(w);else (d.assisted??=[]).push(w)
    }
   }
   d.scored=true;markWord(w,assisted,-1,!d.missed,i)
  }
  $('#clue').hidden=true;$('#wMeaning').hidden=$('#wordNext').hidden=false
  $('#searchMsg').innerHTML='<b lang="en">'+esc(t.en)+'</b>'+esc(t.ko)
  $('#wordNext').textContent=(d.replay?d.index===d.replay.length-1:d.pos===targets.length-1)?'탐험 마치기 ✓':'다음 단어 →'
  $('.finder .track span').style.width=100*(d.replay?(d.index+1)/d.replay.length:(d.pos+1)/targets.length)+'%'
  updateWordCount();speakWord(w,t)
 }
 $$('.spot').forEach(b=>b.onclick=()=>hit(b))
 $('#puzzle').onclick=e=>{
  if(found||e.target!==e.currentTarget)return
  const rect=e.currentTarget.getBoundingClientRect()
  const x=(e.clientX-rect.x)*768/rect.width,y=(e.clientY-rect.y)*512/rect.height
  const near=targets.map(({word,rect:[a,b,c,h]})=>[word,Math.hypot(Math.max(a-x,0,x-a-c),Math.max(b-y,0,y-b-h))]).sort((a,b)=>a[1]-b[1])[0]
  if(near[1]<18)hit($('[data-object="'+near[0]+'"]'))
  else $('#searchMsg').textContent='조금 더 살펴보세요. 필요하면 위치 힌트를 써 보세요.'
 }
 $('#wordNext').onclick=()=>{if(d.replay)d.index++;else d.pos++;d.help=0;delete d.missed;delete d.scored;showScene()}
 if(d.scored)hit(target)
 else speakWord(w)
}
// Automatic transitions belong to one rendered question. Replacing the screen
// or opening a modal cannot accidentally advance a different exercise.
let wordTimer
function advanceWhenCorrect(d){
 clearTimeout(wordTimer)
 if(!d.result?.correct||vocab.auto===false)return
 const next=$('#wordNext'),i=d.i
 const advance=()=>{
  if(!next.isConnected||state!=='vocab'||d!==vocab.round||d.i!==i||vocab.auto===false)return
  if(document.hidden||$('#panel').open){wordTimer=setTimeout(advance,400);return}
  next.click()
 }
 wordTimer=setTimeout(advance,d.result.clean&&!d.result.other?440:850)
}
function autoLabel(){
 return '<label class="autoWords"><input type="checkbox" id="autoWords" '+(vocab.auto===false?'':'checked')+'>정답 자동 넘김</label>'
}
function bindAuto(){
 $('#autoWords').onchange=e=>{
  vocab.auto=e.target.checked;storeIt();clearTimeout(wordTimer)
  if(vocab.round?.result)advanceWhenCorrect(vocab.round)
 }
}
const pools=['영어 → 뜻','뜻 → 영어','듣고 찾기','직접 쓰기']
function setupRound(){
 const group=lex.filter(x=>x.level===vocab.level)
 const tags=[...new Set(group.map(x=>x.tag))]
 const f=vocab.topics[vocab.level]||''
 wbody().innerHTML='<section class="paper wordSetup"><div class="studyBanner"><img src="assets/teo.webp" alt="테오"><div><small>한 번에 최대 10개 · 내 속도로</small><h2>오늘은 어떤 단어를 익힐까요?</h2><p>막힌 단어는 처음 풀었던 방식으로 다시 연습해요.</p></div></div>'+
 '<div class="tab levels">'+ranks.map((l,i)=>'<button data-wlv="'+i+'" aria-pressed="'+(vocab.level===i)+'">'+l+' <small>'+number(lex.filter(x=>x.level===i).length)+'개</small></button>').join('')+'</div>'+
 '<label>배울 주제<select id="wtopic"><option value="">전체 주제</option>'+tags.map(tag=>'<option '+(f===tag?'selected':'')+'>'+esc(tag)+'</option>').join('')+'</select></label>'+
 '<div class="tab kinds">'+pools.map((k,i)=>'<button data-kind="'+i+'" aria-pressed="'+(vocab.kind===i)+'">'+k+'</button>').join('')+'</div>'+
 autoLabel()+'<button class="gold wide" id="startWords">단어 연습 시작 →</button></section>'
 bindAuto()
 $$('[data-wlv]').forEach(b=>b.onclick=()=>{vocab.level=+b.dataset.wlv;storeIt();setupRound()})
 $$('[data-kind]').forEach(b=>b.onclick=()=>{vocab.kind=+b.dataset.kind;storeIt();setupRound()})
 $('#wtopic').onchange=e=>{vocab.topics[vocab.level]=e.target.value;storeIt()}
 $('#startWords').onclick=()=>{
  const list=shuffled(group.filter(v=>!$('#wtopic').value||v.tag===$('#wtopic').value))
  const due=list.filter(v=>wordDue(v.word)).sort((a,b)=>statOf(a.word).due.localeCompare(statOf(b.word).due))
  const newOnes=list.filter(v=>!statOf(v.word))
  const queue=[...new Set([...due.slice(0,4),...newOnes,...due,...list])].slice(0,10).map(x=>x.word)
  startRound(queue,vocab.kind,'study',true)
 }
}
function startRound(words,kind,from='study',restore=false){
 if(!words.length)return
 const modes=Object.fromEntries(words.map(w=>[w,restore?(statOf(w)?.pending?.[0]??kind):kind]))
 vocab.round={todo:[...words],modes,i:0,kind,from,initial:words.length,missed:[],assisted:[],trouble:[],hint:0}
 wordScreen('study')
}
function wordRound(keepVoice=false){
 clearTimeout(wordTimer)
 if(!keepVoice)sound.stop()
 const d=vocab.round
 if(!d)return setupRound()
 const w=d.todo[d.i],retry=d.i>=d.initial
 storeIt()
 if(!w)return wordFinish(d.trouble,'혼자 맞힌 단어 '+(d.initial-d.missed.length-d.assisted.length)+' / '+d.initial+'개')
 const item=byWord.get(w),kind=d.modes?.[w]??d.kind,forward=kind===0||kind===2
 const answer=forward?item.ko:w
 const pool=shuffled(lex.filter(x=>x.level===item.level&&x.ko!==item.ko&&!written(w,x.word))).sort((a,b)=>Number(b.tag===item.tag)-Number(a.tag===item.tag))
 const options=d.options??=shuffled([answer,...[...new Set(pool.map(x=>forward?x.ko:x.word))].slice(0,3)])
 wbody().innerHTML='<section class="paper studyRound"><div class="wlabel"><button id="changeWords">‹ 연습 설정</button><span>'+(d.buffer?.includes(d.i)?'기억 확인':retry?'다시 도전':esc(item.tag))+'　·　'+(d.i+1)+' / '+d.todo.length+'</span></div>'+
 '<div class="track"><span style="width:'+d.i/d.todo.length*100+'%"></span></div>'+
 '<div class="roundFlags"><small>'+ranks[item.level]+' · '+pools[kind]+'</small>'+autoLabel()+'</div><button id="hearWord">'+(kind===2?'듣고 뜻을 찾아보세요':esc(forward?w:item.ko))+soundIcon+'</button>'+
 '<div id="wCue" role="status"></div>'+
 (kind===3?'<form id="typeIt"><input id="spelling" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="영어 단어 입력" aria-label="영어 철자"><button>확인</button></form>':'<div class="wChoices">'+options.map((x,i)=>'<button data-opt="'+i+'"><small>'+(i+1)+'</small>'+esc(x)+'</button>').join('')+'</div>')+
 '<div id="responseWord" role="status"></div><div class="wlabel">'+wordStar(w)+'<button id="clue">힌트</button><button id="wordNext" hidden class="gold">다음 단어 →</button></div></section>'
 bindStars(wbody())
 bindAuto()
 $('#changeWords').onclick=()=>{delete vocab.round;storeIt();wordScreen(d.from)}
 $('#hearWord').onclick=()=>{if(!forward&&!d.result){d.hint=1;$('#wCue').textContent='발음 힌트로 연습 중이에요.';storeIt()}speakWord(w)}
 const hint=()=>{$('#wCue').textContent=kind===2?w:forward?item.ko.slice(0,1)+'…':w[0]+' ·'.repeat(w.length-1);$('#clue').textContent='정답 보기'}
 if(d.hint)hint()
 $('#clue').onclick=()=>{if(d.hint)submit('');else{d.hint=1;storeIt();hint()}}
 const getButtons=()=>$$('[data-opt]')
 getButtons().forEach(btn=>btn.onclick=()=>submit(options[+btn.dataset.opt]))
 if(kind===3){
  $('#typeIt').onsubmit=e=>{e.preventDefault();if(d.result)$('#wordNext').click();else if($('#spelling').value.trim())submit($('#spelling').value.trim())}
  if(!d.result&&innerWidth>850)$('#spelling').focus({preventScroll:true})
 }
 function display(){
  const {guess,clean}=d.result
  $('#clue').hidden=true;$('#wordNext').hidden=false
  $('#wordNext').textContent=d.i===d.todo.length-1?'결과 보기 ✓':'다음 단어 →'
  for(const b of getButtons()){
   b.disabled=true
   const opt=options[+b.dataset.opt]
   if(opt===answer)b.classList.add('correct')
   else if(opt===guess)b.classList.add('mistake')
  }
  if(kind===3){$('#spelling').value=guess;$('#spelling').disabled=true;$('#typeIt button').disabled=true}
  const msg=d.result.other?'다른 표현도 맞아요. 목표 단어의 발음도 들어 보세요.':clean?'도움 없이 떠올렸어요.':d.result.correct?'힌트로 맞혔어요.':guess?'아쉬워요. 다시 한번 연습해요.':'정답을 확인했어요.'
  $('#responseWord').innerHTML='<strong>'+esc(w)+' · '+esc(item.ko)+'</strong>'+(d.result.other?'　✓ '+esc(guess):'')+'<br>'+msg+(!clean?(retry?' 같은 방식으로 오늘 복습에 남겨요.':' 같은 방식으로 한 번 더 나와요.'):'')
  $('.studyRound .track span').style.width=100*(d.i+1)/d.todo.length+'%'
  updateWordCount()
  if(!forward||vocab.auto===false||!d.result.correct)speakWord(w)
  advanceWhenCorrect(d)
 }
 function submit(guess){
  if(d.result)return
  const correct=kind===3?written(w,guess):guess===answer
  const other=correct&&kind===3&&spelling(guess)!==spelling(w)
  const clean=!d.hint&&correct
  if(!clean&&!d.buffer?.includes(d.i)){
   if(!retry){
    if(correct)d.assisted.push(w);else d.missed.push(w)
    // Space a lone final error with a previously recalled item.
    if(d.i===d.initial-1&&d.todo.length===d.initial&&d.initial>1){
     d.buffer=[d.todo.length];d.todo.push(d.todo[0])
    }
    d.todo.push(w)
   }else d.trouble.push(w)
  }
  d.result={guess,clean,correct,other}
  if(!clean&&d.buffer?.includes(d.i))d.trouble.push(w)
  markWord(w,!clean,kind,correct);display()
 }
 $('#wordNext').onclick=e=>{
  if(!d.result||!e.currentTarget.isConnected)return
  clearTimeout(wordTimer)
  const stay=!!d.result.correct&&!forward&&vocab.auto!==false
  delete d.result;delete d.options;d.i++;d.hint=0;wordRound(stay)
 }
 if(d.result)display()
 else if(forward)speakWord(w)
}
function wordFinish(trouble,title,scene=false){
 const round=vocab.round
 const counts=scene?vocab.places[vocab.scene]:round
 const learned=scene?counts.order:round.todo.slice(0,round.initial)
 const practice=[...new Set([...trouble,...(counts.missedWords||counts.missed||[]),...(counts.assisted||[]),...learned])]
 const first=practice.slice(0,3)
 const again=scene?'다른 그림 찾기':'다음 연습 고르기'
 const details='힌트로 성공 '+(counts.assisted||[]).length+'개　·　다시 연습 '+(counts.missedWords||counts.missed||[]).length+'개'
 wbody().innerHTML='<section class="paper wordSetup doneWords"><img src="assets/teo.webp" alt="테오"><h2>'+esc(title)+'</h2><b>'+details+'</b><p>'+(trouble.length?'한 번 더 떠올려 볼 단어예요.':'잘했어요! 다음 복습일은 단어장에 남겼어요.')+'</p><div class="chips">'+trouble.map(w=>'<button data-listen="'+w+'">'+w+' · '+esc(byWord.get(w).ko)+'</button>').join('')+'</div>'+
 (scene?'<button id="replayScene">이 그림 다시 찾기</button>':'')+
 (trouble.length?'<button class="gold" id="revisit">막힌 단어 '+trouble.length+'개 다시 연습</button>':'')+
 '<button id="wordChat" class="gold wide"><span>배운 단어로 대화하기 · '+practice.length+'개<small lang="en">'+first.map(esc).join(' · ')+(practice.length>3?' …':'')+'</small></span><b>›</b></button>'+
 '<button id="wordsToday" class="wide">오늘의 15분 · 이 단어로 말하기 ›</button><button id="otherWords">'+again+' →</button></section>'+(scene?sceneNav():'')
 $$('[data-listen]').forEach(b=>b.onclick=()=>speakWord(b.dataset.listen))
 $('#wordChat').onclick=()=>speakLinks(practice.map(wordId),closePanel)
 $('#wordsToday').onclick=()=>{home();dailyPanel()}
 if(trouble.length)$('#revisit').onclick=()=>{
  if(scene){
   counts.replay=shuffled(trouble);counts.index=0;counts.again=[];counts.help=0
   showScene()
  }else startRound(trouble.slice(),round.kind,round.from,true)
 }
 if(scene)$('#replayScene').onclick=()=>{delete vocab.places[vocab.scene];showScene()}
 $('#otherWords').onclick=()=>{
  if(scene){vocab.scene=(vocab.scene+1)%atlas.length;showScene()}
  else{delete vocab.round;wordScreen('study')}
 }
 bindScenes()
}
function wordList(){
 const opts=[['all','전체'],['due','오늘 복습'],['star','★ 표시'],['miss','헷갈린 단어'],['hint','힌트로 성공']]
 wbody().innerHTML='<section class="paper lexBook"><div class="wfilters"><input type="search" id="wquery" placeholder="영어 또는 뜻 검색" aria-label="단어 검색"><select id="wlv" aria-label="난이도"><option value="-1">모든 난이도</option>'+ranks.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select><select id="wfilter" aria-label="복습 필터">'+opts.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select></div><div class="wlabel"><span id="totalWords"></span><button class="gold" id="studyList">목록 연습 →</button></div><div id="wlist"></div><button id="wmore">더 보기</button></section>'
 for(const [id,key] of [['wquery','q'],['wlv','lv'],['wfilter','list']]){
  const el=$('#'+id);el.value=dictionary[key];el.oninput=()=>{dictionary[key]=el.value;dictionary.take=36;renderList()}
 }
 renderList()
}
function renderList(){
 const {q,lv,list,take}=dictionary
 const match=lex.filter(x=>(+lv<0||x.level===+lv)&&[x.word,x.ko].some(y=>y.toLowerCase().replaceAll(' ','').includes(q.trim().toLowerCase().replaceAll(' ','')))&&(list==='all'||list==='due'&&wordDue(x.word)||list==='star'&&vocab.stars[x.word]||list==='miss'&&statOf(x.word)?.miss||list==='hint'&&statOf(x.word)?.aided))
 if(list==='due')match.sort((a,b)=>statOf(a.word).due.localeCompare(statOf(b.word).due))
 $('#totalWords').textContent=number(match.length)+'개'
 $('#studyList').disabled=!match.length
 $('#studyList').onclick=()=>startRound(shuffled(match).slice(0,10).map(x=>x.word),1,'book',true)
 $('#wlist').innerHTML=match.slice(0,take).map(({word,ko,tag,level})=>{
  const r=statOf(word)
  return '<div><button data-readword="'+word+'"><strong>'+esc(word)+soundIcon+'</strong>'+esc(ko)+'<small>'+ranks[level]+' · '+esc(tag)+(r?' · '+(wordDue(word)?'오늘 복습':r.due.slice(5)+' 복습'):'')+'</small></button><button class="sayOne" data-chat="'+word+'" aria-label="'+word+' 말하기">말하기</button>'+wordStar(word)+'</div>'
 }).join('')||'<p>해당하는 단어가 없어요.</p>'
 $$('[data-readword]').forEach(b=>b.onclick=()=>speakWord(b.dataset.readword))
 $$('[data-chat]').forEach(b=>b.onclick=()=>speakLinks([wordId(b.dataset.chat)],closePanel))
 bindStars($('#wlist'));$('#wmore').hidden=take>=match.length
 $('#wmore').onclick=()=>{dictionary.take+=36;renderList()}
}
function wordKeys(e){
 const code=e.code
 if(code==='Escape'){e.preventDefault();home();return}
 if(e.target.matches('input,select')||e.target.matches('button:focus-visible')&&document.body.dataset.tabs)return
 const key=code==='Space'?'#hearWord':code==='KeyH'?'#clue':code==='Enter'||code==='NumpadEnter'?'#wordNext':/^Digit[1-4]$/.test(code)?'[data-opt="'+(+code.slice(-1)-1)+'"]':null
 if(key&&$(key)&&!$(key).hidden){e.preventDefault();$(key).click()}
}
