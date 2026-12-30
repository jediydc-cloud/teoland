'use strict'
let currentBook,paragraph=0,masked=false,seeKorean=true,readMode='line'
const introFrames=[
 ['Hello, ___, and welcome!','My name is ___.','I work in ___.','I love ___.',"I'm interested in ___.",'Thanks for listening today!'],
 ['Good morning, everyone.',"I'm ___, your new teammate.","I'll help with ___.",'I usually ___.','Come say hello anytime.',"I'm glad to be here."],
]
const shelfNames={studio:'테오의 집 · 자기소개',classics:'고전 명문장',library:'테오랜드 창작집'}
const broadcasting=()=>currentBook.shelf==='studio'
const savedReading=()=>s.reading[currentBook.id]??={index:0,done:[]}
const rowID=()=>currentBook.id+'-'+paragraph
function readingText(i){
 const b=currentBook
 return broadcasting()&&readMode!=='sample'?ownScript.get(b.id+'-'+i):null
}
function soloLine(i){
 const own=readingText(i)
 return {text:own||currentBook.lines[i][0],id:currentBook.id+'-'+i,local:!!own,voice:own?11:currentBook.voice,i}
}
function hiddenPrompt(i){
 return readingText(i)?s.scriptHints[currentBook.id+'-'+i]||'직접 쓴 '+(i+1)+'번째 문장을 떠올려 보세요.':currentBook.lines[i][1]
}
function chooseRoom(){
 openPanel('내 목소리로 한 편','<p>짧은 소개를 해 보거나 마음에 드는 글을 읽어 보세요. 한 편의 모든 문장을 연습하면 완주할 수 있어요.</p>'+Object.entries(shelfNames).map(([id,name])=>'<button class="item" data-shelf="'+id+'">'+name+'<b>'+COURSE.shelves[id].length+'편 ›</b></button>').join(''))
 $$('#body [data-shelf]').forEach(el=>el.onclick=()=>openShelf(el.dataset.shelf))
}
function openShelf(shelf){
 const books=COURSE.shelves[shelf],isStudio=shelf==='studio'
 openPanel(isStudio?'테오의 집 · 원고 고르기':'도서관 · 읽을 글 고르기',
 (isStudio?'<p>처음이라면 자기소개부터 시작하세요. 예문을 듣고 나만의 내용으로 바꿔 보세요.</p>':
 '<div class="tab bookTabs"><button id="originals" aria-pressed="'+(shelf==='classics')+'">고전 명문장 10권</button><button id="newBooks" aria-pressed="'+(shelf==='library')+'">창작집 31편</button></div>')+
 '<div class="tab" id="bookFilter">'+['전체',...ranks].map((v,i)=>'<button data-lv="'+(i-1)+'" aria-pressed="'+(!i)+'" '+(i&&!books.some(b=>b.level===i-1)?'disabled':'')+'>'+v+'</button>').join('')+'</div><div id="bookList"></div>')
 if(!isStudio){$('#originals').onclick=()=>openShelf('classics');$('#newBooks').onclick=()=>openShelf('library')}
 function populate(lv){
  $$('#bookFilter button').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.lv===lv))
  $('#bookList').innerHTML=books.map((b,i)=>{
   if(lv>=0&&b.level!==lv)return ''
   const st=s.reading[b.id]
   return '<button class="item" data-read="'+i+'"><span><small class="rank band'+b.level+'">'+ranks[b.level]+'</small>'+esc(b.title)+(b.lines.some((_,j)=>ownScript.has(b.id+'-'+j))?' · 내 원고':'')+'<small>'+esc(b.original||b.scene)+'</small></span><b>'+(st?.done?.length?'진행 '+st.done.length+'/'+b.lines.length:s.books[b.id]?'✓ '+s.books[b.id]+'회':b.lines.length+'문장')+' ›</b></button>'
  }).join('')
  $$('#bookList button').forEach(el=>el.onclick=()=>enterRoom(books[+el.dataset.read]))
 }
 $$('#bookFilter button').forEach(el=>el.onclick=()=>populate(+el.dataset.lv))
 populate(s.focus===0&&books.some(b=>b.level===0)?0:-1)
}
function enterRoom(b){
 if(state==='lesson'||state==='vocab')home()
 closePanel();sound.reset();tick();state='solo';drill=false
 currentBook=b;masked=false;seeKorean=s.translations;readMode='line'
 paragraph=savedReading().index
 s.lastShelf??={};s.lastShelf[b.shelf==='studio'?'studio':'reading']=b.id
 storeIt();lastTick=Date.now()
 $('#paths').hidden=$('#home').hidden=$('#lesson').hidden=true
 $('#solo').hidden=false
 $('#help').textContent='← → 문장 이동　·　Space 듣기　·　M 녹음　·　Enter 다음　·　Esc 지도'
 showSolo();window.scrollTo(0,0);soloPlay()
}
function roomBook(name){
 const {studio,library,classics}=COURSE.shelves
 return shelfMap.get(s.lastShelf?.[name])||(name==='studio'?(s.focus===0?studio.at(-1):studio[0]):(s.focus===0?library.at(-1):classics[0]))
}
$('#studio').onclick=()=>enterRoom(roomBook('studio'))
$('#reading').onclick=()=>enterRoom(roomBook('reading'))
function sceneTag(i){return currentBook.source?(i<currentBook.echo?'고전 원문 발췌':'오늘의 회화 응용'):broadcasting()?'방송 예문':'창작 낭독'}
const ownScript=new Map(Object.entries(s.scripts||{}))
s.scriptHints??={}
function editScript(){
 const b=currentBook
 openPanel('나의 방송 원고','<p>고칠 영어 문장만 적어 주세요. 나중에 떠올릴 단서도 남길 수 있어요. 이 브라우저에 저장되며 빈칸으로 저장하면 그 줄은 원래 예문으로 돌아갑니다.</p>'+b.lines.map(([text],i)=>{
  const id=b.id+'-'+i
  return '<div class="scriptEdit"><label class="rewrite"><span>'+(i+1)+' · '+esc(text)+'</span><input type="text" autocomplete="off" maxlength="150" lang="en" placeholder="'+esc(personalLine(i))+'" value="'+esc(ownScript.get(id)||'')+'"></label><input class="promptKo" type="text" maxlength="90" autocomplete="off" aria-label="'+(i+1)+'번째 줄의 복습 단서" placeholder="복습용 힌트 · 예) 내가 하는 일 (선택)" value="'+esc(s.scriptHints[id]||'')+'"></div>'
 }).join('')+'<button id="useScript" class="gold">이 기기에 저장하고 듣기</button>')
 $('#useScript').onclick=()=>{
  let changedIndex=-1
  $$('.rewrite input').forEach((el,i)=>{
   const v=el.value.trim(),id=b.id+'-'+i
   if(v){
    if(v!==ownScript.get(id)){if(changedIndex<0)changedIndex=i;s.bookNotes[id]=freshCard()}
    ownScript.set(id,v);s.scriptHints[id]=$$('.promptKo')[i].value.trim()
   }else if(ownScript.has(id)){
    ownScript.delete(id);delete s.scriptHints[id]
    if(s.bookNotes[id])s.bookNotes[id]=freshCard()
   }
  })
  s.scripts=Object.fromEntries(ownScript)
  if(readMode!=='whole')readMode='line'
  masked=false;sound.reset();closePanel();showSolo()
  const changed=b.lines.map((_,i)=>i).filter(i=>readingText(i))
  if(storeIt())toast('이 기기에 저장했어요.')
  stats()
  const target=changedIndex>=0?changedIndex:changed.includes(paragraph)?paragraph:changed[0]
  if(changed.length&&target!==paragraph&&readMode!=='whole')turnTo(target)
  else if(changed.length)soloPlay()
 }
}
function personalLine(i){
 if(ownScript.has(currentBook.id+'-'+i))return ownScript.get(currentBook.id+'-'+i)
 const b=currentBook,frames=b.shelf==='studio'&&introFrames[+b.id.split('-')[1]]
 return frames?frames[i]:b.lines[i][0].replace(b.lines[i][2],'___')
}
function showSolo(){
 const b=currentBook,studio=broadcasting(),read=savedReading(),n=b.lines.length
 const [en,ko,phrase,tip]=b.lines[paragraph],whole=readMode==='whole',self=readMode==='self'
 const call=studio?'테오의 집':'도서관'
 const note=s.bookNotes[rowID()],own=readingText(paragraph)
 const body=b.lines.map(([text,meaning,chunk],i)=>{
  const before=b.source&&i===b.echo?'<div class="divider">여기부터는 테오랜드 회화 응용</div>':''
  return before+'<button class="scriptRow" data-row="'+i+'" aria-pressed="'+(!whole&&paragraph===i)+'"><i>'+(read.done.includes(i)?'✓':i+1)+'</i><span lang="en">'+esc(masked?hiddenPrompt(i):readingText(i)||(self?personalLine(i):text))+'</span></button>'
 }).join('')
 const meta=b.source?'<a class="credit" target="_blank" rel="noopener noreferrer" href="https://www.gutenberg.org/ebooks/'+b.source+'">'+esc(b.original)+' ↗<br>'+esc(b.author)+'</a>':''
 const intro=studio?'한 줄씩 따라 한 뒤, 내 이야기를 끊지 말고 이어 보세요.':'한 줄씩 소리 내어 읽고, 마지막에 처음부터 이어 읽어요.'
 $('#solo').innerHTML=`<section class="paper desk">
 <div class="art scenery ${studio?'':'read'}"><b>${call}　/　${ranks[b.level]}</b></div>
 <div class="description"><h2>${esc(b.title)}</h2><p>${esc(b.scene)}</p>${meta}${studio?'<button id="editScript">내 원고 쓰기</button>':b.source?'<button id="originalOnly">원문만 듣기</button>':''}</div>
 <div class="script">${body}</div></section>
 <section class="paper booth"><div class="bar top"><button id="town">‹ 테오랜드</button><button id="shelf">${studio?'원고 목록':'책장'} ▾</button><button id="allRead">전체 듣기</button><button id="rateSolo">${+s.speed.toFixed(2)}×</button></div>
 <div class="track"><span style="width:${read.done.length/n*100}%"></span></div>
 <div class="bar rowInfo"><b>${whole?'한 편 이어 읽기':sceneTag(paragraph)+'　'+(paragraph+1)+' / '+n}</b><span>따라 한 문장　${read.done.length} / ${n}</span></div>
 ${whole?'<section class="excerpt whole"><b>'+intro+'</b><p>'+(studio?'내 원고 쓰기로 바꾼 문장도 함께 읽어요.':'원문과 일상 표현을 구분해 읽어 보세요.')+'</p>'+b.lines.map((r,i)=>(i===b.echo?'<small>오늘의 회화 응용</small>':'')+'<div lang="en">'+esc(masked?hiddenPrompt(i):readingText(i)||r[0])+'</div>').join('')+'</section>':
 '<button class="excerpt" id="soloSentence"><small>'+(masked?'가린 문장 듣기':own?'내 문장 듣기 · 기기 음성':'예문 듣기')+' <svg><use href="#vol"/></svg></small><strong lang="en">'+esc(masked?'기억해서 말해 보세요':own|| (self?personalLine(paragraph):en))+'</strong>'+(masked||seeKorean&&!own?'<span>'+esc(hiddenPrompt(paragraph))+'</span>':'')+'</button>'}
 <div class="tools">${masked&&!whole?'<button id="soloHint">첫마디 힌트</button>':''}<button id="mask">${masked?'영어 보기':'영어 가리기'}</button>
 ${whole?'':`<button id="ko" ${own||masked?'hidden':''}>${seeKorean?'뜻 가리기':'뜻 보기'}</button><button id="saveSolo">${note?'★ 수첩':'☆ 복습'}</button><button id="loops">3회 따라 읽기</button>`}</div>
 <div class="callout">${whole?'편하게 말해 보세요. 녹음은 연습을 마치면 지워져요.':masked?'먼저 말한 뒤 영어를 확인해 보세요.':own?'내 원고와 복습 단서를 이 기기에 저장했어요. 영어 가리기로 먼저 떠올려 보세요.':self?'빈칸을 채우거나 내 원고 쓰기로 문장을 바꿔 보세요.':'<b>'+esc(phrase)+'</b>　'+esc(tip)}</div>
 <div id="soloTools" class="recMenu" hidden><p>녹음은 예문과 직접 비교할 때만 쓰여요. 자동 채점 없이 다음 문장으로 넘어가면 지워져요.</p><button id="soloRecord"><svg><use href="#mic"/></svg>녹음</button><button id="soloCompare">비교 듣기</button></div><div class="tools adjunct"><button id="toggleSolo" aria-controls="soloTools" aria-expanded="false">연습 도구 ⌄</button>
 ${whole?'':studio?'<button id="ownWords">'+(own?'원래 예문':readMode==='sample'?'내 문장 보기':self?'예문 보기':'내 말로 바꾸기')+'</button>':'<button id="slow">느리게 듣기</button>'}</div>
 <div id="soloStatus" role="status"></div>
 <div class="tools navigation"><button id="linePrev" ${!whole&&!paragraph?'disabled':''}>← 이전</button><button id="lineNext" class="gold">${whole?'한 편 마치기 ✓':read.done.length+(read.done.includes(paragraph)?0:1)===n?'따라 했어요 · 이어 읽기':'따라 했어요 →'}</button></div>
 </section>`
 $('#town').onclick=home;$('#shelf').onclick=()=>openShelf(b.shelf)
 $$('.scriptRow').forEach(el=>el.onclick=()=>turnTo(+el.dataset.row))
 $('#allRead').onclick=()=>soloPlay('all')
 if(studio)$('#editScript').onclick=editScript
 if(b.source)$('#originalOnly').onclick=()=>soloPlay('original')
 $('#rateSolo').onclick=()=>{s.speed=[.75,.9,1,1.1][([.75,.9,1,1.1].indexOf(s.speed)+1)%4];storeIt();showSolo();soloPlay()}
 if($('#soloHint')){
  let step=0
  const levels=ladder(soloLine(paragraph).text)
  $('#soloHint').onclick=()=>{
   if(step===0)flagHint(rowID())
   $('#soloSentence strong').textContent=levels[step++]+'…'
   $('#soloHint').textContent=step<levels.length?'한 번 더 힌트':'이어 말해 보세요'
   $('#soloHint').disabled=step>=levels.length
  }
 }
 $('#mask').onclick=()=>{sound.stop();masked=!masked;showSolo()}
 if(!whole){
  $('#soloSentence').onclick=()=>soloPlay()
  $('#ko').onclick=()=>{sound.stop();seeKorean=!seeKorean;showSolo()}
  $('#saveSolo').onclick=()=>{flagHint(rowID());$('#saveSolo').textContent='★ 수첩';$('#soloStatus').textContent='복습할 문장으로 저장했어요.'}
  $('#loops').onclick=()=>soloPlay('shadow')
  if(studio)$('#ownWords').onclick=()=>{masked=false;readMode=own?'sample':readMode==='sample'||self?'line':'self';sound.reset();showSolo()}
  else $('#slow').onclick=()=>soloPlay('slow')
 }
 $('#linePrev').onclick=()=>turnTo(whole?paragraph:Math.max(0,paragraph-1))
 $('#lineNext').onclick=()=>{
  if(whole){finishSolo();return}
  if(!read.done.includes(paragraph))read.done.push(paragraph)
  if(read.done.length===n){sound.reset();readMode='whole';masked=false;storeIt();showSolo();return}
  const next=[...b.lines.keys()].filter(i=>!read.done.includes(i))
  turnTo(next.find(i=>i>paragraph)??next[0])
 }
 $('#toggleSolo').onclick=toggleRecorder
 $('#soloCompare').onclick=()=>soloPlay('compare')
 $('#soloRecord').onclick=()=>{if($('#soloTools').hidden)toggleRecorder();sound.record(soloRecording,whole?120:25)}
 soloRecording('idle')
}
function toggleRecorder(){
 const menu=$('#soloTools')
 menu.hidden=!menu.hidden
 $('#toggleSolo').setAttribute('aria-expanded',!menu.hidden)
 $('#toggleSolo').textContent=menu.hidden?'연습 도구 ⌄':'도구 닫기 ⌃'
}
function turnTo(i){
 window.scrollTo(0,0)
 sound.reset();paragraph=i;readMode='line';savedReading().index=i;storeIt();showSolo();soloPlay()
}
function soloPlay(how='single'){
 if(sound.busy())return
 const allLines=how==='all'||readMode==='whole'
 const list=how==='original'?currentBook.lines.slice(0,currentBook.echo).map((_,i)=>soloLine(i)):allLines?currentBook.lines.map((_,i)=>soloLine(i)):Array.from({length:how==='shadow'?3:1},()=>soloLine(paragraph))
 if(how==='compare')list.push({own:true})
 const bar=$('#soloStatus')
 const prefs={...s,speed:how==='slow'?.72:s.speed}
 if(how==='shadow')prefs.shadow=delay=>{bar.textContent='지금 따라 읽으세요. 약 '+Math.round(delay/1000)+'초 뒤 다시 들려드려요.'}
 const stop=$('#allRead')
 stop.textContent='■ 정지'
 stop.onclick=()=>{sound.stop();stop.textContent='전체 듣기';stop.onclick=()=>soloPlay('all');bar.textContent='잠시 멈췄어요.'}
 sound.play(list,prefs,(e,n)=>{
  if(!e){stop.textContent='전체 듣기';stop.onclick=()=>soloPlay('all')}
  $$('.scriptRow').forEach(el=>el.classList.toggle('playing',+el.dataset.row===e?.i))
  bar.textContent=e?e.own?'내 녹음 듣는 중':(e.i+1)+'번째 문장 듣는 중'+(list.length>1?'　·　'+(n+1)+' / '+list.length:''):n===-1?list.some(x=>x.local)?'내 원고를 읽으려면 기기 영어 음성이 필요해요. 영어 음성을 설치한 뒤 다시 들어 보세요.':'영어 음성을 찾을 수 없어요. 학습 설정을 확인해 주세요.':'이제 소리 내어 말해 보세요.'
  if(!e)$('.scriptRow.playing')?.classList.remove('playing')
 })
}
function soloRecording(result){
 const btn=$('#soloRecord')
 if(!btn)return
 const busy=result==='pending'||result==='recording'
 if(busy){$('#allRead').textContent='전체 듣기';$('#allRead').onclick=()=>soloPlay('all')}
 $$('#solo button:not(#soloRecord):not(#town):not(#linePrev)').forEach(el=>el.disabled=busy)
 $('#linePrev').disabled=busy||(paragraph===0&&readMode!=='whole')
 btn.textContent=busy?(result==='pending'?'요청 취소':'녹음 끝내기'):sound.has()?'다시 녹음':readMode==='whole'?'전체 녹음':'따라 녹음'
 btn.classList.toggle('hot',busy)
 $('#soloCompare').disabled=!sound.has()||busy
 $('#soloStatus').textContent=({recording:'녹음 중 · 최대 '+(readMode==='whole'?120:25)+'초',pending:'마이크 권한을 확인하세요.',denied:'마이크를 허용하거나 녹음 없이 따라 해 보세요.',failed:'녹음 장치를 확인해 주세요.',missing:'이 브라우저에서는 녹음이 어려워요. 직접 읽어 보세요.',short:'조금 더 길게 녹음해 주세요.',done:'비교 듣기를 누르면 예문 뒤에 내 목소리가 나와요.'})[result]||''
}
function finishSolo(){
 const b=currentBook
 if(savedReading().done.length!==b.lines.length)return
 tick();sound.reset();s.books[b.id]=(s.books[b.id]||0)+1
 delete s.reading[b.id]
 const pick=b.id+'-'+((s.books[b.id]-1)%(b.echo||b.lines.length))
 if(!s.bookNotes[pick])s.bookNotes[pick]=freshCard()
 checked(4)
 const group=COURSE.shelves[b.shelf],pos=group.indexOf(b)
 const next=group.slice(pos+1).concat(group.slice(0,pos+1)).find(x=>x.level===b.level&&!s.books[x.id])||group[(pos+1)%group.length]
 s.lastShelf[b.shelf==='studio'?'studio':'reading']=b.lines.some((_,j)=>ownScript.has(b.id+'-'+j))?b.id:next.id
 home()
 openPanel('한 편을 마쳤어요','<p><b>'+esc(b.title)+'</b>　·　'+b.lines.length+'문장<br>다음에 떠올릴 문장을 복습 수첩에 담았어요.</p><button class="gold" id="questBack">오늘의 15분 확인하기</button><button id="another">다음 글　·　'+esc(next.title)+'</button><button id="browse">목록에서 고르기</button>')
 $('#questBack').onclick=dailyPanel;$('#another').onclick=()=>enterRoom(next);$('#browse').onclick=()=>openShelf(b.shelf)
}
function soloKeys(e){
 if(e.code==='Tab'){document.body.dataset.tabs='1';return}
 if(e.key==='Enter'&&document.body.dataset.tabs&&document.activeElement?.matches('button:focus-visible'))return
 const a={Escape:'town',Enter:'lineNext',NumpadEnter:'lineNext',ArrowLeft:'linePrev',KeyM:'soloRecord',KeyH:'mask',KeyT:'shelf'}[e.code]
 if(a){e.preventDefault();$('#'+a).click()}
 else if(e.code==='Space'){e.preventDefault();soloPlay()}
 else if(e.code==='ArrowRight'&&!sound.busy()){e.preventDefault();turnTo(Math.min(currentBook.lines.length-1,paragraph+1))}
}
