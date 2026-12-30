'use strict'
// Responses stay in the conversation. Substitutions are short, separate speaking drills.
let exchangeChoice=null,shadowActive=false
function setPracticeMenu(open){
 $('#recTools').hidden=!open
 $('#tools').setAttribute('aria-expanded',open)
 $('#tools').textContent=open?'도구 닫기 ⌃':'연습 도구 ⌄'
}
function openRecorder(){setPracticeMenu(true)}
$('#tools').onclick=()=>setPracticeMenu($('#recTools').hidden)
function vocabularyPanel(){
 if(!revealed||sound.busy())return
 openPanel('단어와 표현','<div id="allTerms"><div class="tiles"></div></div><button id="wordReturn">문답으로 돌아가기</button>')
 for(let i=0;i<4;i++)$('#allTerms .tiles').append(tile(pair(),i,uuid(),s.hideWords))
 $('#wordReturn').onclick=closePanel
}
$('#miniTerms').onclick=$('#wordMenu').onclick=vocabularyPanel
function stem(text){
 const words=text.replace(/[.,!?]+$/,'').split(/\s+/)
 const frames=/^(?:yes,?\s+)?(?:it (?:smells|tastes|looks|sounds|feels) like|it reminds me of|i(?:'d| would) like(?: to)?|can (?:i|you)(?: have| get| see| borrow)?|could (?:i|you)(?: have| get| help)?|do you have|how (?:many|much)(?: \w+)?|i(?:'m| am) (?:looking for|interested in)|i thought you|i(?:'ll| will) (?:have|take)|i need|i work in|my name is|that should last|there(?:'s| is) no place like|do you suppose|where (?:does|is|can)|it tastes|i (?:love|like|lost|have|want|brought)|i can (?:smell|taste)|i'm here to|we need|would you|let me|do you think)\b/i
 const match=text.match(frames)
 if(match&&match[0].split(/\s+/).length<words.length)return match[0]
 return words.slice(0,Math.max(1,Math.min(5,words.length-1,Math.ceil(words.length*.6)))).join(' ')
}
function ladder(text){
 const parts=text.trim().split(/\s+/),first=starter(text)
 const more=parts.length<=2?first:stem(text)
 return [...new Set([first,more].map(w=>w.replace(/[.,?!…]+$/,'')))].sort((a,b)=>a.length-b.length)
}
function starter(text){const words=text.trim().split(/\s+/);return words.length<2?Array.from(text)[0]:words.slice(0,words.length<5?1:2).join(' ')}
function buildHistory(){
 const items=[]
 if(!drill)for(let i=Math.max(0,k-3);i<k;i++){
  const row=topic().pairs[i],q=followUp(i)||row,a=s.choices[topic().id+'-'+i]?6:2
  items.push('<button class="before" data-history="'+i+'"><em>'+String(i+1).padStart(2,'0')+'</em><b>'+esc(place().npc)+'</b><strong lang="en">'+esc(q[0])+'</strong>'+(trans?'<span>'+esc(q[1])+'</span>':'')+'<b>테오</b><strong lang="en">'+esc(row[a])+'</strong>'+(trans?'<span>'+esc(row[a+1])+'</span>':'')+'</button>')
 }
 return items.join('')
}
function bindHistory(container){
 for(const btn of container.querySelectorAll('[data-history]'))btn.onclick=()=>{
  const i=+btn.dataset.history
  cancelSequence()
  sound.play(['q','a'].map(side=>part(side,i)),s,(v,n)=>{
   $$('.playing').forEach(x=>x.classList.remove('playing'))
   if(v){btn.classList.add('playing');status((i+1)+'번째 문답을 다시 들어요.')}
   else status(n<0?'기기에 영어 음성이 필요해요.':'지금 문답을 이어가세요.')
  })
 }
}
$('#recentLines').onclick=()=>{
 openPanel('앞선 대화','<div id="allTerms" class="previous">'+buildHistory()+'</div>')
 bindHistory($('#body'))
}
function renderConversationHistory(){
 const prev=buildHistory()
 $('#recentLines').hidden=!prev
 $('#recentLines').textContent='앞선 대화 '+Math.min(3,k)+'문답 ⌄'
 const aside=$('#memory')
 aside.innerHTML=prev?'<h3>앞선 대화 <small>최근 '+Math.min(3,k)+'문답 · 눌러서 듣기</small></h3>'+prev:
 '<h3>'+(drill?'기억 꺼내기':'오늘의 말하기')+'</h3><div class="guideSteps"><img src="assets/teo.webp" alt=""><strong>'+esc(topic().title)+'</strong><p>'+esc(topic().scene)+'</p><ol><li>질문을 한 번 들어 보세요.</li><li>생각나는 말로 먼저 답하세요.</li><li>예문과 비교하고 한 번 더 말해요.</li></ol><small>'+(drill?'복습 간격은 직접 고른 평가에 따라 달라져요.':'다음부터 이곳에 앞의 문답이 쌓여요.')+'</small></div>'
 bindHistory(aside)
}
function resetShadow(){
 shadowActive=false
 $('#shadow span').textContent='따라 말하기'
 $('#shadow').classList.remove('active')
}
$('#shadow').onclick=()=>{
 if(sound.busy())return
 if(shadowActive){sound.stop();status('잠시 멈췄어요.');return}
 if(!revealed){$('#reveal').click();return}
 cancelSequence()
 const model=exchangeChoice||part('a')
 const prefs={...s,shadow:ms=>status('내 차례예요. '+Math.round(ms/1000)+'초 동안 말해 보세요.')}
 sound.play([model,model,model],prefs,(e,n)=>{
  if(!e){resetShadow();status(n<0?'영어 음성을 찾지 못했어요.':'이제 답을 가리고 혼자 말해 보세요.');return}
  shadowActive=true;$('#shadow span').textContent='■ 멈추기';$('#shadow').classList.add('active')
  status((n+1)+' / 3　·　예문을 듣고 쉬는 동안 따라 해요.')
 })
}
function updateLesson(){
 renderConversationHistory()
 resetShadow()
 $('#shadow span').textContent=!revealed?(hinted?'예문 듣기':'첫마디 힌트'):'따라 말하기'
 $('#shadow').hidden=!revealed
 $('#lesson .keys').classList.toggle('locked',!revealed)
 if(!revealed)return
 const model=part('a'),meaning=pair()[s.choices[uuid()]?7:3]
 const pattern=rephrase(model.text)
 if(pattern){
  const pick=exchangeChoice||model
  const detail=exchangeChoice?.ko||meaning
  $('#tip').innerHTML='<b lang="en">'+esc(pick.text)+'</b><small>'+(trans?esc(detail)+'　':'')+'단어를 바꿔 말해 보세요.</small><span class="chips">'+(exchangeChoice?'<button class="swap" data-swap="-1">원래 표현</button>':'')+pattern.map((obj,i)=>'<button class="swap" data-swap="'+i+'" aria-pressed="'+(exchangeChoice?.text===obj.text)+'">'+esc(obj.label)+(trans?' · '+esc(obj.word):'')+'</button>').join('')+'</span>'
  $$('#tip .swap').forEach(btn=>btn.onclick=()=>{
   const item=pattern[+btn.dataset.swap]
   exchangeChoice=item||null
   updateLesson()
   play([item||model],'바꾼 문장을 말하거나 다른 단어를 골라 보세요.')
  })
 }else{
  const clue=aligned(model.text,pair())
  $('#tip').textContent=clue?.length?clue[0]+'　·　'+clue[1]:s.choices[uuid()]?'같은 상황에서 쓸 수 있는 다른 답이에요. A와 B를 번갈아 말해 보세요.':pair()[5]
 }
}
function normalized(s){return s.replace(/[’‘]/g,"'").replace(/[.,!?…“”]/g,'').replace(/\s+/g,' ').trim().toLowerCase()}
function includesPhrase(sentence,part){
 return !!normalized(part)&&(' '+normalized(sentence)+' ').includes(' '+normalized(part)+' ')
}
function aligned(text,row){
 const terms=[row[10],row[11],row[8],row[9]].map(x=>x.split('='))
 const good=terms.filter(([w])=>includesPhrase(text,w)&&normalized(w)!==normalized(text))
 const cue=row[4].split(/…|[.]{3}/)[0].trim()
 if(text===row[2]&&includesPhrase(text,cue)&&cue.includes(' ')&&normalized(cue)!==normalized(text)&&!/^이 상황에서 함께/.test(row[5]))return [cue,row[5]]
 return good[0]||null
}
const practiceGroups=[...COURSE.practice.slice(-15),...COURSE.practice.slice(0,-15)]
function rephrase(text){
 for(const group of practiceGroups){
  if(!group.some(x=>normalized(x.text)===normalized(text)))continue
  return group.filter(x=>normalized(x.text)!==normalized(text)).slice(0,3)
 }
 return null
}
