'use strict'
const lessonMap=new Map(all.map(l=>[l.id,l]))
const shelfMap=new Map(Object.values(COURSE.shelves).flat().map(b=>[b.id,b]))
const readingDue=()=>Object.keys(s.bookNotes).filter(id=>s.bookNotes[id].due<=day())
const followUp=i=>i>0&&s.choices[topic().id+'-'+(i-1)]?topic().follow?.[i]:null
const freshCard=()=>({efactor:2.5,interval:0,repetition:0,due:day()})
function splitID(id){const pos=id.lastIndexOf('-');return [id.slice(0,pos),+id.slice(pos+1)]}
const mixes=new Map(COURSE.practice.flat().map(x=>[x.id,x]))
const isBook=id=>wordLink(id)||mixes.has(id)||shelfMap.has(splitID(id)[0])
const deckFor=id=>isBook(id)?s.bookNotes:s.notes
function flagHint(id){
 const note=deckFor(id)[id]??=freshCard()
 note.due=day();note.independent=false;note.revisit=day()
 s.weak[id]=Math.min(10,(s.weak[id]||0)+1)
 storeIt();stats()
}
function schedule(id,grade){
 const deck=deckFor(id),old=deck[id]||freshCard()
 if(wordLink(id))rememberSpoken(id,grade)
 if(grade===5&&old.due>day()&&old.independent)return
 const note=supermemo(old,grade),d=new Date()
 // A hint followed by a successful retry on the same day must not skip tomorrow.
 if(grade===3||grade===5&&old.revisit===day()){note.interval=1;note.repetition=1}
 if(grade!==1)d.setDate(d.getDate()+note.interval)
 s.weak[id]=grade===5?Math.max(0,(s.weak[id]||0)-2):Math.min(10,(s.weak[id]||0)+(grade===1?3:1))
 deck[id]={...note,due:day(d),independent:grade===5,revisit:grade<5?day():undefined}
}
function byNeed(a,b){
 const x=deckFor(a)[a],y=deckFor(b)[b]
 return (s.weak[b]||0)-(s.weak[a]||0)||(x?.due||'z').localeCompare(y?.due||'z')
}
function card(id){
 if(wordLink(id))return wordLine(id)
 const [base,j]=splitID(id),b=shelfMap.get(base)
 if(mixes.has(id)){
  const entry=mixes.get(id)
  return {...entry,source:'단어 바꿔 말하기',tip:entry.label+' · '+entry.word}
 }
 if(b){
  if(ownScript.has(id))return {id,local:true,text:ownScript.get(id),ko:s.scriptHints[id]||'직접 쓴 '+(j+1)+'번째 문장을 떠올려 보세요.',source:b.title+' · 내 원고',tip:'원고를 보지 않고 내 이야기로 한 번 더 말해 보세요.',voice:11}
  const [en,ko,cue,tip]=b.lines[j]
  return {id,text:en,ko,source:b.title,tip:cue+' · '+tip,voice:b.voice}
 }
 const l=lessonMap.get(base),r=l.pairs[j],alt=s.choices[id]===1
 const q=j&&s.choices[base+'-'+(j-1)]?l.follow?.[j]:null
 const text=r[alt?6:2],help=aligned(text,r)
 return {id:id+(alt?'b':'a'),text,ko:r[alt?7:3],source:l.title,question:q?.[0]||r[0],tip:help?help.join(' · '):'예문을 한 번 더 듣고 내 말로 이어 보세요.',voice:11}
}
function shelfNotes(){
 const ids=Object.keys(s.bookNotes).sort(byNeed)
 return !ids.length?'':'<button id="readNotes">단어·방송·독서·응용 문장 '+ids.length+'개　·　오늘 '+readingDue().length+'개</button>'
}
function bindShelfNotes(){
 if(!$('#readNotes'))return
 $('#readNotes').onclick=()=>{
  const ids=Object.keys(s.bookNotes).sort(byNeed)
  openPanel('방송·독서·응용 문장',ids.map((id,i)=>'<button class="item" data-page="'+i+'"><span>'+esc(card(id).ko)+'<small>'+esc(card(id).source)+'</small></span><b>'+(s.bookNotes[id].due<=day()?'오늘 연습':s.bookNotes[id].due.slice(5))+'</b></button>').join(''))
  $$('#body [data-page]').forEach(el=>el.onclick=()=>practiceOne(ids[+el.dataset.page]))
 }
}
function practiceOne(id){
 promptCard('한 문장 복습',id,0,g=>{schedule(id,g);storeIt();stats();book()})
}
function datesAgo(n){let d=new Date();d.setDate(d.getDate()-n);return day(d)}
const actions=['기억 깨우기','새 대화','표현과 응용','혼자 말하기','내 목소리로 한 편']
const minutes=[2,4,4,2,3]
const complete=d=>d?.done.filter(Boolean).length||0
function dailyStats(){
 const d=s.log[day()],n=complete(d)
 mapQuest(n)
 $('#steps').textContent=n===5?'✓ 완주':n+'/5'
 $('#dailyTip').textContent=n===5?'여권 도장 획득 · 자유 연습':'일일 퀘스트 · '+actions[d?d.done.indexOf(false):0]+' ›'
 $('#daily i i').style.width=(n*20)+'%'
}
function plan(){
 if(s.log[day()])return s.log[day()]
 const level=s.focus<0?1:s.focus
 const recent=Object.values(s.log).slice(-3).map(d=>d.talk||d.offer)
 const ids=all.filter(l=>l.level===level&&!recent.includes(l.id)&&!s.stamps[l.id]&&s.positions[l.id]==null)
 const notRecent=ids.filter(l=>!recent.some(id=>id.split('-')[0]===l.id.split('-')[0]))
 const unplayed=all.filter(l=>l.level===level&&!recent.includes(l.id))
 const candidates=notRecent.length?notRecent:ids.length?ids:unplayed.length?unplayed:all.filter(l=>l.level===level)
 const recentWords=(vocab.recent||[]).filter(v=>v.day===day()).sort((a,b)=>Number(b.needs)-Number(a.needs)).slice(0,8)
 const connected=connectLesson(candidates,recentWords.filter(x=>byWord.get(x.w).level<=level).map(x=>x.w))
 const first=level===0?places[1].lessons.find(l=>l.starter).id:level===1?'1-1':null
 const offer=connected?.id||(recent.length===0&&first&&!s.stamps[first]?first:candidates[Math.floor(Math.random()*candidates.length)].id)
 const warmSize=level===0?3:5
 const warm=[...due(),...readingDue()].filter(id=>(!wordLink(id)||byWord.get(id.slice(9)).level<=level)&&(level!==0||card(id).text.split(/\s+/).length<=5)).sort(byNeed).slice(0,warmSize)
 const fallback=warm.length===0
 for(const pos of level===0?[0,1,2,3,4,5]:[0,1,2,4,6,7,9,8,5,3]){
  if(warm.length>=warmSize)break
  const id=offer+'-'+pos
  if(!warm.includes(id))warm.push(id)
 }
 const d=s.log[day()]={done:Array(5).fill(false),offer,warm,originalWarm:warm.slice(),fallback,progress:[0,0,0,0,0],independent:0}
 updateLinks(d);return d
}
function checked(step){
 const d=plan()
 d.done[step]=true
 if(complete(d)===5&&!d.stamp){d.stamp=true;toast('오늘의 여권 도장을 받았어요!')}
 storeIt();stats()
}
function finishTalk(id){
 const d=plan()
 const lesson=lessonMap.get(id),size=lesson.pairs.length
 const offset=((s.stamps[id]-1)*2)%size
 const picks=lessonMap.get(id).pairs.map((_,i)=>id+'-'+((offset+i)%size)).sort((a,b)=>((s.weak[b]||0)-(s.weak[a]||0))||Number(!!s.notes[a])-Number(!!s.notes[b]))
 for(const note of picks.slice(0,2))s.notes[note]??=freshCard()
 if(!d.talk){
  d.talk=id
  const chosen=[...picks.filter(x=>s.weak[x]),...[0,2,4,6,8,1,3,5,7,9].map(j=>id+'-'+j)]
  d.words=lesson.starter?picks.slice(0,6):[...new Set(chosen)].slice(0,8)
  const level=lesson.level
  const targets=[...new Set([...(d.practiceWords||[]),...linkedWords()])].filter(x=>byWord.get(x.slice(9)).level<=level).slice(0,2)
  d.practiceWords=targets
  // Give a successful learner a different context in the application round.
  for(const word of targets){
   const w=word.slice(9),rec=vocab.spoken?.[w]
   if(rec?.day===day()&&rec.advance&&wordVariants(w).length>1){
    rec.slot=(rec.slot+1)%wordVariants(w).length
    rec.advance=false
   }
  }
  const swaps=variations(id)
  d.remix=[...targets,...swaps].slice(0,swaps.length)
  const base=lesson.starter?d.words:[d.words[1],d.words[3],d.words[0],d.words[4],d.words[6],d.words[2]]
  const more=base.filter(x=>!targets.some(id=>includesPhrase(card(x).text,id.slice(9))))
  d.recall=[...new Set([...targets,...more,...base])].slice(0,lesson.starter?4:6)
 }
 checked(1)
}
function variations(id){
 const topic=lessonMap.get(id),base=+id.split('-')[0]
 const selected=new Set(topic.pairs.flatMap(r=>[r[2],r[6]]).map(normalized))
 const chosen=[],groups=new Set()
 const collect=l=>{
  for(const [i,row] of l.pairs.entries()){
   const alt=s.choices[l.id+'-'+i]===1
   for(const sentence of [row[alt?6:2],row[alt?2:6]]){
    const variants=rephrase(sentence)
    if(!variants)continue
    const key=splitID(variants[0].id)[0]
    if(groups.has(key))continue
    groups.add(key)
    const choices=shuffled(variants.filter(x=>!selected.has(normalized(x.text))))
    if(choices.length)chosen.push(choices)
   }
  }
 }
 collect(topic)
 const extras=shuffled(places[base].lessons.filter(l=>l.level<=topic.level&&l!==topic))
 for(const l of extras){if(chosen.flat().length>=6)break;collect(l)}
 const combined=[0,1,2].flatMap(i=>chosen.map(g=>g[i]?.id).filter(Boolean))
 if(topic.starter){
  const easy=COURSE.practice.slice(-15).flat().filter(x=>!selected.has(normalized(x.text))&&x.text.split(/\s+/).length<=3)
  return [...new Set([...combined,...shuffled(easy).map(v=>v.id)])].slice(0,3)
 }
 if(combined.length<6){
  const generic=[1,11,15,27,29,32].flatMap(i=>COURSE.practice[i].map(x=>x.id))
  combined.push(...shuffled(generic))
 }
 return [...new Set(combined)].slice(0,6)
}
function transfer(rec){
 const old=lessonMap.get(rec.talk),from=+rec.talk.split('-')[0]
 if(!old)return
 const pool=all.filter(l=>+l.id.split('-')[0]!==from&&l.level<=old.level&&l.level<=(s.focus<0?3:s.focus))
 for(const id of [...new Set([...rec.words,...old.pairs.map((_,j)=>old.id+'-'+j)])]){
  const answer=card(id).text.toLowerCase()
  const row=old.pairs[splitID(id)[1]]
  const phrases=[row[4],...row.slice(10).map(x=>x.split('=')[0]),'Could you','Can I','Do you have','Would you','I need','I like','I think',"I'd like","I'll have",'Could I','How much','Can you','I can','I would','We need','Thank you','I have']
  for(const part of phrases){
   const cue=part.replace(/[.?!…]+$/,'').trim(),key=cue.toLowerCase()
   if(!key.includes(' ')||!includesPhrase(answer,key))continue
   for(const l of pool){
    const i=l.pairs.findIndex((r,j)=>{
     const sample=r[s.choices[l.id+'-'+j]?6:2].toLowerCase()
     return sample!==answer&&includesPhrase(sample,key)
    })
    if(i>=0)return {previous:places[from].name,next:places[+l.id.split('-')[0]].name,cue,id:l.id+'-'+i}
   }
  }
 }
}
function dailyPanel(){
 const d=plan(),n=complete(d),l=lessonMap.get(d.talk||d.offer)
 updateLinks(d)
 const rec=Object.entries(s.log).filter(([key,r])=>key<day()&&r.words).at(-1)?.[1]
 const bridge=rec&&transfer(rec)
 const extra=bridge?'<button class="item" id="bridge"><span>지난 표현, 다른 장소에서<small>'+esc(bridge.previous)+' → '+esc(bridge.next)+'　·　'+esc(bridge.cue)+'</small></span><b>도전 ›</b></button>':'<p class="sub">한 문장씩 따라 하고 나만의 말로 마무리해요.</p>'
 const totals=[d.warm.length,l.pairs.length,(d.words?.length||l.starter&&6||8)+(d.remix?.length||l.starter&&3||6),d.recall?.length||(l.starter?4:6),1]
 const captions=[d.fallback?'예문부터 듣고 따라 해요':'어려웠던 문장부터 복습',esc(l.title)+' · '+ranks[l.level]+' '+l.pairs.length+'문답', '표현 '+(d.words?.length||(l.starter?6:8))+'개 · 응용 '+(d.remix?.length||(l.starter?3:6))+'개',d.done[3]?'혼자 말한 문장 '+d.independent+' / '+totals[3]:'뜻을 보고 영어로 떠올리기','자기소개 방송 또는 책 낭독']
 const difficult=d.retry||[]
 const days=Array.from({length:7},(_,j)=>datesAgo(6-j))
 openPanel('오늘의 15분', '<div class="passport"><div><b>'+(n===5?'오늘도 완주했어요!':n+' / 5　·　'+clock(s.days[day()]))+'</b><small>최근 7일 여권　·　시간 제한 없이 내 속도로</small></div><div class="week">'+days.map(a=>'<span class="'+(s.log[a]?.stamp?'ink':'')+'">'+(s.log[a]?.stamp?'✓':a.slice(-2))+'</span>').join('')+'</div></div>'+
 actions.map((title,i)=>{
  const lock=(i===2||i===3)&&!d.talk
  return '<button class="item task '+(d.done[i]?'solved':i===d.done.indexOf(false)?'gold':'')+'" data-step="'+i+'" '+(lock?'disabled':'')+'><em>'+(d.done[i]?'✓':i+1)+'</em><span>'+title+'<small>'+(lock?'대화를 마치면 열려요':captions[i]+(i!==1&&i!==4&&!d.done[i]?'　'+(d.progress[i]||0)+'/'+totals[i]:''))+'</small></span><b>'+minutes[i]+'분 ›</b></button>'
 }).join('')+linkedButton(d)+(difficult.length?'<button id="retryCard">막힌 문장 '+difficult.length+'개 다시 말하기 ›</button>':'')+extra)
 if($('#applyWords'))$('#applyWords').onclick=()=>speakLinks(d.links.slice())
 if($('#retryCard'))$('#retryCard').onclick=()=>tryAgain([...difficult])
 if(bridge)$('#bridge').onclick=()=>promptCard(bridge.next+'에서 말해 보기',bridge.id,3,g=>{schedule(bridge.id,g);storeIt();stats();dailyPanel()})
 $$('#body [data-step]').forEach(el=>el.onclick=()=>{
  const step=+el.dataset.step
  if(d!==plan())return dailyPanel()
  if(step===1){
   d.started=true;storeIt();closePanel();if(state!=='home')home()
   travel(...(d.talk||d.offer).split('-').map(Number));$('#start').click();return
  }
  if(step===4){chooseRoom();return}
  if(d.done[step]){d.progress[step]=0;if(step===3){d.independent=0;d.soloWins=[]}}
  dailyDrill(step)
 })
}
function tryAgain(list){
 const d=plan(),id=list.shift()
 promptCard('막힌 문장 다시 말하기',id,3,g=>{
  if(d!==plan())return dailyPanel()
  schedule(id,g)
  if(g===5){
   d.retry=d.retry.filter(x=>x!==id)
   if(d.soloWins&&d.recall?.includes(id)&&d.done[3]&&!d.soloWins.includes(id)){
    d.soloWins.push(id);d.independent=d.soloWins.length
   }
  }
  storeIt();stats()
  if(list.length)tryAgain(list)
  else dailyPanel()
 })
}
function dailyDrill(step){
 const d=plan(),list=step===0?d.warm:step===2?[...d.words,...(d.remix||[])]:d.recall
 const j=d.progress[step],id=list[j]
 promptCard((mixes.has(id)?'바꿔 말하기':actions[step])+'　'+(j+1)+' / '+list.length,id,step,g=>{
  if(d!==plan())return dailyPanel()
  if(step===3){
   d.soloWins??=[]
   if(g===5&&!d.soloWins.includes(id))d.soloWins.push(id)
   d.independent=d.soloWins.length
  }
  d.retry=(d.retry||[]).filter(x=>x!==id)
  if(g<5)d.retry.push(id)
  if(wordLink(id)||step!==2||g!==5)schedule(id,g)
  else if(!deckFor(id)[id])deckFor(id)[id]=freshCard()
  d.progress[step]++;storeIt();stats()
  if(j+1<list.length){dailyDrill(step);return}
  if(step===2&&!d.progress[3]){
   const lagging=list.filter(x=>d.retry.includes(x)).sort(byNeed)
   d.recall=[...new Set([...(d.practiceWords||[]),...lagging,...d.recall,...list])].slice(0,lessonMap.get(d.talk)?.starter?4:6).reverse()
  }
  checked(step);dailyPanel()
  toast(step===3?'스스로 말한 문장 '+d.independent+'개 · 막힌 표현은 복습 수첩에 남겼어요.':'연습을 마쳤어요. 다음 단계로 가 볼까요?')
 })
}
function promptCard(title,id,step,cb){
 if(wordLink(id))return wordPrompt(title,id,step,cb)
 const c=card(id),[base,j]=splitID(id)
 const row=lessonMap.get(base)?.pairs[j]
 const focus=step===2&&row?aligned(c.text,row):null
 const fragment=focus?.[0]
 const term=fragment?[10,11,8,9].find(col=>normalized(row[col].split('=')[0])===normalized(fragment)):null
 const sample=term?{text:fragment,id:id+'w'+(term-8),voice:4}:null
 const cue=step===2&&!mixes.has(id)?(fragment||(row&&lessonMap.get(base).starter?starter(c.text):stem(c.text))):''
 const choices=(rephrase(c.text)||[]).filter(x=>s.focus!==0||x.text.split(/\s+/).length<=4)
 const guided=step===0&&!deckFor(id)[id]
 const note=guided?'먼저 듣고 한 번 따라 한 뒤 가리고 말해 보세요.':wordLink(id)?'단어를 넣어 한마디 해 보세요.':mixes.has(id)?'익숙한 문장의 단어를 바꿔서 말해 보세요.':step===3?'한국어만 보고 먼저 말해 보세요.':step===2?'이 표현을 넣어 한 문장으로 이어 보세요.':'기억나는 대로 말한 뒤 예문과 비교하세요.'
 const hints=ladder(c.text)
 let level=0
 openPanel(title,'<section id="dailyPractice"><small>'+esc(c.source)+'</small><p>'+note+'</p>'+
 (sample?'<button id="chunk">'+esc(fragment)+' ♫</button>':cue?'<b id="phraseHint" lang="en">'+esc(cue)+'…</b>':c.question&&step!==3?'<b id="phraseHint" lang="en">'+esc(c.question)+'</b>':'')+
 '<h3>'+esc(c.ko)+'</h3><div id="peek" hidden></div><div class="promptRow"><button id="smallHint" '+(cue?'hidden':'')+'>첫마디 힌트</button><button class="wide gold" id="model">예문 듣고 확인하기</button></div><div id="response" hidden><p class="modelTip">'+esc(c.tip)+'</p>'+
 '<div class="reviewAction"><button id="speakAgain">쉬면서 3회 따라 말하기</button><button id="forget">가리고 말하기</button></div>'+
 '<div class="pace" role="status"></div>'+
 (choices.length?'<div id="freshWords"><small>단어를 바꿔 연습해요</small><div class="chips">'+choices.map((x,i)=>'<button class="swap" data-drill="'+i+'">'+esc(x.label)+' · '+esc(x.word)+'</button>').join('')+'</div></div>':'')+
 '<small id="hintReminder" hidden>힌트를 썼어요. 혼자 다시 해 보려면 가리고 말하기를 누르세요.</small><div class="ratings"><button data-score="1">다시 연습</button><button data-score="3">힌트로 말함</button><button class="gold" data-score="5">혼자 말함</button></div></div></section>')
 $('#smallHint').onclick=()=>{
  if(!level)flagHint(id)
  $('#peek').hidden=false
  $('#peek').textContent=hints[level++]+'…'
  $('#smallHint').hidden=level>=hints.length
  $('#smallHint').textContent='한 번 더 힌트'
 }
 const bar=$('#response .pace')
 const hear=(v,repeat=false)=>{
  const prefs=repeat?{...s,shadow:()=>bar.textContent='지금 직접 말해 보세요.'}:s
  sound.play(repeat?[v,v,v]:[v],prefs,(e,n)=>{
   if(e)bar.textContent=repeat?(n+1)+' / 3 · 듣고 따라 하세요.':v===c?'예문을 듣고 있어요.':v.text
   else bar.textContent=n===-1?'기기에 영어 음성이 있는지 확인해 주세요.':v===c?'기억난 정도를 직접 선택하세요.':v.text
  })
 }
 if(sample){$('#chunk').onclick=()=>hear(sample);hear(sample)}
 $('#model').onclick=()=>{
  $('#hintReminder').hidden=!level
  $('#response [data-score="5"]').disabled=!!level
  $('#response').hidden=false;$('#smallHint').hidden=$('#peek').hidden=true;$('#model').textContent=c.text+' ♫';hear(c)}
 $('#speakAgain').onclick=()=>hear(c,true)
 $('#forget').onclick=()=>{
  sound.stop();$('#response').hidden=true
  $('#model').textContent='예문 다시 확인하기'
  $('#smallHint').hidden=false;$('#smallHint').textContent='첫마디 힌트';level=0
  const clue=$('#dailyPractice #chunk')||$('#dailyPractice b')
  if(clue)clue.hidden=true
 }
 $$('[data-drill]').forEach(btn=>btn.onclick=()=>hear(choices[+btn.dataset.drill]))
 $$('#response [data-score]').forEach(el=>el.onclick=()=>{tick();sound.stop();cb(level?Math.min(3,+el.dataset.score):+el.dataset.score)})
 if(guided){
  level=1
  $('#model').click()
  $('#model').textContent=c.text+' ♫'
  $('#hintReminder').textContent='처음 만난 예문이에요. 가리고 말할 수 있으면 다시 확인해 보세요.'
 }
 lastTick=Date.now()
}
$('#daily').onclick=dailyPanel
