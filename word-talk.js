// Each word has one spaced-recall record. The recorded examples can change without
// resetting a due date, or replacing a sentence the learner still wants to repeat.
const wordId=w=>'talkword-'+w
let dialogueIndex
function spokenExamples(){
 if(dialogueIndex)return dialogueIndex
 const map=new Map(lex.map(x=>[x.word,[]]))
 for(const [word,[place,...rows]] of Object.entries(COURSE.speaking)){
  for(const [n,[question,qko,text,ko]] of rows.entries()){
   const prefix='speak-'+word+'-'+n
   map.get(word).push({id:prefix+'a',qid:prefix+'q',word,question,qko,text,ko,place,source:places[place].name,level:byWord.get(word).level,voice:11})
  }
 }
 // Index complete exchanges once. Both A and B are valid speaking models.
 const lookup=new Map(lex.map(x=>[x.word.toLowerCase(),x]))
 const senses=new Map(lex.map(x=>[x.word,x.ko.replace(/\(.+\)/,'').replaceAll(' ','').split('·').map(k=>k.replace(/하다$|다$/,'')).filter(Boolean)]))
 for(const l of all){
  const place=+l.id.split('-')[0]
  for(const [i,r] of l.pairs.entries()){
   const prefix=l.id+'-'+i
   for(const side of [2,6]){
    const text=r[side],ko=r[side+1]
    for(const token of new Set(normalized(text).split(' '))){
     const item=lookup.get(token)
     if(!item||!item.level||l.level>item.level||text.split(/\s+/).length>[4,8,12,16][item.level])continue
     const word=item.word,entries=map.get(word)
     if(!senses.get(word).some(k=>ko.replaceAll(' ','').includes(k))||entries.some(v=>v.text===text))continue
     entries.push({word,id:prefix+(side===2?'a':'b'),qid:prefix+'q',question:r[0],qko:r[1],text,ko,place,source:l.title,voice:11,level:l.level})
    }
   }
  }
 }
 for(const [w,rows] of map)if(byWord.get(w).level>0)rows.sort((a,b)=>a.level-b.level||a.text.length-b.text.length)
 dialogueIndex=map
 return map
}
const wordVariants=w=>spokenExamples().get(w)
function indexFor(w){
 const rec=vocab.spoken?.[w]
 if(!rec)return 0
 return (rec.slot+(rec.advance&&rec.day<day()?1:0))%(wordVariants(w).length||2)
}
function exampleFor(w,slot=indexFor(w)){
 const {ko,level}=byWord.get(w)
 const tip=w+' · '+ko
 const c=wordVariants(w)[slot]
 if(c)return {...c,tip}
 // With no matching sense in the course, practise a request for a language
 // partner. Label this explicitly so it never counts as a situational example.
 const ask=[
  ['What would you like to ask?', '무엇이 궁금하세요?', 'What does “'+w+'” mean?', '‘'+ko+'’에 해당하는 영어 단어를 떠올리고 뜻을 물어보세요.'],
  ['Need an example?','예문이 필요한가요?', 'Can you use “'+w+'” in a sentence?', '‘'+ko+'’에 해당하는 영어 단어로 예문을 부탁하세요.']
 ][slot%2]
 return {word:w,level,source:'표현 질문하기',place:9,tip,question:ask[0],qko:ask[1],text:ask[2],ko:ask[3],local:true,voice:11}
}
function wordLine(id){return exampleFor(id.slice(9))}
function rememberSpoken(id,grade){
 const w=id.slice(9),slot=indexFor(w)
 vocab.spoken??={}
 vocab.spoken[w]={slot,day:day(),advance:grade===5}
}
function linkWord(w,assisted,scene,missed){
 const list=vocab.recent??=[]
 const previous=list.find(x=>x.w===w&&x.day===day())
 vocab.recent=[{w,scene,day:day(),missed:missed||previous?.missed,needs:assisted||previous?.needs},...list.filter(x=>x.w!==w)].slice(0,60)
}
function priorityWords(){
 const candidates=(vocab.recent||[]).filter(x=>{
  const note=s.bookNotes[wordId(x.w)]
  return x.day===day()||(note?note.due<=day():wordDue(x.w))
 })
 const rank=x=>{
  const note=s.bookNotes[wordId(x.w)]
  if(note&&note.due<=day()&&!note.independent)return 0
  if(x.day===day()&&x.needs&&vocab.spoken?.[x.w]?.day!==day())return x.missed?1:1.5
  if(x.day<day())return 2
  return vocab.spoken?.[x.w]?.day===day()?4:3
 }
 return candidates.sort((x,y)=>rank(x)-rank(y)||Number(y.needs)-Number(x.needs)||y.day.localeCompare(x.day))
}
function linkedWords(){
 return priorityWords().slice(0,3).map(v=>wordId(v.w))
}
function connectLesson(lessons,words){
 for(const w of words){
  if(!wordVariants(w).length)continue
  const matches=lessons.filter(l=>l.pairs.some(r=>[2,6].some(i=>includesPhrase(r[i],w))))
  const direct=matches.find(l=>wordVariants(w).some(c=>c.id.startsWith(l.id+'-')||c.place===+l.id.split('-')[0]))
  if(direct||matches.length)return direct||matches[0]
 }
}
function updateLinks(d){
 const ids=linkedWords()
 if(!d.progress[0]&&!d.done[0]&&!d.talk&&!d.started){
  const level=lessonMap.get(d.offer).level
  const allowed=ids.filter(id=>byWord.get(id.slice(9)).level<=level)
  const recent=Object.entries(s.log).filter(([date])=>date<day()).slice(-3).map(([,v])=>v.talk||v.offer)
  const linked=connectLesson(all.filter(l=>l.level===level&&!recent.includes(l.id)&&s.positions[l.id]==null),allowed.map(id=>id.slice(9)))
  if(linked&&linked.id!==d.offer){
   const was=d.offer
   d.offer=linked.id
   const original=d.originalWarm||d.warm
   d.originalWarm=original.map((v,i)=>v.startsWith(was+'-')&&!deckFor(v)[v]?linked.id+'-'+i:v)
  }
  const dueLinks=readingDue().filter(id=>wordLink(id)&&byWord.get(id.slice(9)).level<=level).sort(byNeed)
  const warmLinks=[...new Set([...allowed.slice(0,1),...dueLinks,...allowed])].slice(0,2)
  const base=d.originalWarm||d.warm
  const repeats=id=>!deckFor(id)[id]&&warmLinks.some(w=>card(w).question===card(id).question)
  const more=lessonMap.get(d.offer).pairs.map((_,i)=>d.offer+'-'+i)
  d.warm=[...new Set([...warmLinks,...base.filter(x=>!repeats(x)),...more.filter(x=>!repeats(x)),...base])].slice(0,d.warm.length)
  d.practiceWords=warmLinks
 }
 d.links=ids
 storeIt()
}
// Choose the reply with the learner's word before the first playback, including
// alternative B. A resumed exchange and a manually selected answer always win.
function prepareReplies(l){
 const today=s.log[day()]
 if(s.positions[l.id]!=null)return
 const ids=[...new Set([...(today?.offer===l.id?today.practiceWords||[]:[]),...linkedWords()])]
 if(!ids.length)return
 const used=new Set()
 l.pairs.forEach((r,i)=>{
  const key=l.id+'-'+i
  if(s.choices[key]!=null&&!vocab.recommend?.[key])return
  for(const id of ids){
   const w=id.slice(9)
   if(used.has(w)||byWord.get(w).level>l.level)continue
   const side=[2,6].find(j=>includesPhrase(r[j],w))
   if(!side)continue
   s.choices[key]=Number(side===6)
   ;(vocab.recommend??={})[key]=w
   used.add(w)
   break
  }
 })
}
function linkedButton(d){
 if(!d.links.length)return ''
 const words=d.links.map(x=>esc(wordLine(x).word))
 return '<button class="item wordLink" id="applyWords"><span>단어 탐험에서 회화로<small lang="en">'+words.join(' · ')+'</small></span><b>말해 보기 ›</b></button>'
}
// Finish each set once and bring back difficult replies after intervening turns.
function speakLinks(ids,back=dailyPanel,round=null){
 const session=round||{queue:ids.slice(),missed:[],retry:false,solo:new Set(),total:ids.length}
 const id=session.queue.shift()
 if(!id){
  if(session.total>1&&!session.retry&&session.missed.length){
   session.retry=true;session.queue=session.missed.slice()
   return speakLinks(ids,back,session)
  }
  back()
  toast('혼자 말한 단어 '+session.solo.size+' / '+session.total+'개 · '+(session.total===session.solo.size?'다음 복습일에 다시 만나요.':'막힌 표현은 복습 수첩에 남겼어요.'))
  return
 }
 const n=session.retry?session.missed.length:session.total
 const label=(session.retry?'한 번 더 말하기':'내 단어로 대화')+'　'+(n-session.queue.length)+' / '+n
 promptCard(label,id,3,g=>{
  schedule(id,g)
  if(g===5)session.solo.add(id)
  else if(!session.retry)session.missed.push(id)
  storeIt();stats();speakLinks(ids,back,session)
 })
}

function wordPrompt(title,id,step,cb){
 const initial=wordLine(id),w=initial.word
 let c=initial,level=0,slot=indexFor(w),advanced=false
 const canChange=wordVariants(w).length!==1
 const render=()=>{
  const person=places[c.place],target=c.text.replace(new RegExp('\\b'+w+'\\b','i'),m=>m[0]+'·'.repeat(m.length-1))
  const hints=[...new Set([starter(c.text),target].filter(x=>normalized(x)!==normalized(c.text)&&!includesPhrase(x,w)))]
  if(!hints.length)hints.push(w.charAt(0)+'…')
  const caption=c.local?'영어로 되묻기':advanced?'다른 상황':step===3?'혼자 대답하기':'말하기 연습'
  const first=step===0&&!deckFor(id)[id]
  openPanel(title,'<section class="wordTalk" id="dailyPractice">'+
   '<div class="speaker"><i aria-hidden="true"></i><div><b>'+esc(person.npc)+'</b><small>'+esc(c.local?c.source:person.name)+'　·　'+caption+'</small></div><span>질문 듣기</span></div>'+
   '<button id="partnerQ" aria-label="상대방 말 다시 듣기"><span><strong lang="en">'+esc(c.question)+'</strong>'+(s.translations?'<small>'+esc(c.qko)+'</small>':'')+'</span>'+soundIcon+'</button>'+
   '<div class="myTurn"><small>내 차례 · 소리 내어 말해 보세요</small><h3>'+esc(c.ko)+'</h3><div id="peek" lang="en" hidden></div></div>'+
   '<div class="promptRow"><button id="smallHint">힌트</button><button id="model" class="gold">내 답을 예문과 비교하기</button></div>'+
   '<div id="response" hidden><div class="reviewAction"><button id="speakAgain">3회 따라 말하기</button><button id="forget">가리고 말하기</button></div>'+
   '<div class="talkOptions"><small>'+esc(c.tip)+'</small>'+(canChange?'<button id="switchScene">다른 상황으로 ↻</button>':'')+'</div>'+
   '<small id="hintReminder" hidden>힌트로 말했어요. 가리고 한 번 더 도전해 보세요.</small>'+
   '<div class="ratings"><button data-score="1">다시 연습</button><button data-score="3">힌트로 말함</button><button class="gold" data-score="5">혼자 말함</button></div></div>'+
   '<div class="pace" role="status"></div></section>')
  face($('.speaker i'),c.place)
  const bar=$('#dailyPractice .pace'),model=$('#model')
  const q={id:c.qid,voice:c.place,text:c.question,local:c.local}
  const hear=(items,shadow=false)=>{
   const stop='기기에서 영어 음성을 확인해 주세요.'
   const opts=shadow?{...s,shadow:()=>bar.textContent='지금 직접 말해 보세요.'}:s
   sound.play(items,opts,(part,i)=>{
    if(part)bar.textContent=part===q?'질문을 듣고 내 말로 답해 보세요.':shadow?(i+1)+' / 3 · 듣고 따라 해요.':'예문을 듣고 있어요.'
    else bar.textContent=i===-1?stop:$('#response').hidden?'정답은 하나가 아니에요. 먼저 직접 답해 보세요.':'직접 기억해 낸 정도를 선택하세요.'
   })
  }
  $('#partnerQ').onclick=()=>hear([q])
  $('#partnerQ').focus({preventScroll:true})
  $('#smallHint').onclick=()=>{
   if(!level)flagHint(id)
   $('#peek').hidden=false;$('#peek').textContent=hints[level++]+(level<hints.length?'…':'')
   $('#smallHint').textContent='한 번 더 힌트';$('#smallHint').hidden=level>=hints.length
  }
  function showAnswer(){
   model.innerHTML='<span lang="en">'+esc(c.text)+'</span>'+soundIcon
   $('#smallHint').hidden=$('#peek').hidden=true
   $('#response').hidden=false;$('#hintReminder').hidden=!level
   $('[data-score="5"]').disabled=!!level
  }
  model.onclick=()=>{showAnswer();hear([c])}
  $('#forget').onclick=()=>{
   level=0;$('#response').hidden=true;$('#peek').hidden=true
   model.textContent='예문 다시 확인하기';$('#smallHint').textContent='힌트';$('#smallHint').hidden=false
   hear([q])
  }
  $('#speakAgain').onclick=()=>hear([c,c,c],true)
  if($('#switchScene'))$('#switchScene').onclick=()=>{
   slot=(slot+1)%(wordVariants(w).length||2)
   c=exampleFor(w,slot);level=0;advanced=true;render()
  }
  $$('#response [data-score]').forEach(el=>el.onclick=()=>{
   if(!el.isConnected)return
   tick();sound.stop()
   if(advanced){
    vocab.spoken??={}
    vocab.spoken[w]={slot,day:day(),advance:false}
   }
   cb(level?Math.min(3,+el.dataset.score):+el.dataset.score)
  })
  if(first&&!advanced){
   level=1;showAnswer()
   $('#hintReminder').textContent='처음엔 듣고 따라 해요. 가리고 말하기로 혼자 도전해 보세요.'
   hear([q,c])
  }else hear([q])
 }
 render()
}
