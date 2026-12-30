'use strict'
function tile(row,idx,key,hide){
 const recommendation=vocab.recommend?.[key]
 const chosen=idx===0&&recommendation&&!row[9].startsWith(recommendation+'=')?byWord.get(recommendation):null
 const [w,meaning]=chosen?[chosen.word,chosen.ko]:row[8+idx].split('=')
 const btn=document.createElement('button')
 btn.className='visual'+(idx>1?' chunk':'')
 btn.innerHTML='<span lang="en">'+esc(w)+'</span><small>'+esc(hide?'뜻 확인':meaning)+'</small><svg><use href="#vol"/></svg>'
 btn.onclick=()=>{
  btn.querySelector('small').textContent=meaning
  play([{id:chosen?.id||key+'w'+idx,text:w,voice:4,term:true}],w+' · '+meaning)
 }
 return btn
}
function art(){
 $('#lesson').classList.toggle('recallMode',!revealed)
 $('#miniTerms').disabled=$('#wordMenu').disabled=!revealed
 $('#wordMenu').textContent=revealed?'단어와 표현 보기 ⌄':'예문 확인 후 단어 보기'
 $('#hideTerms').hidden=!revealed
 if(!revealed){$('#object').innerHTML='<p class="maskedTerms">답을 떠올려 보세요. 예문을 확인하면 단어와 표현이 다시 보여요.</p>';return}
 $('#hideTerms').textContent=s.hideWords?'뜻 보기':'뜻 가리기'
 $('#object').replaceChildren(...[0,1,2,3].map(i=>tile(pair(),i,uuid(),s.hideWords)))
}
$('#hideTerms').onclick=()=>{s.hideWords=!s.hideWords;art();storeIt()}
function skim(selected){
 const l=selected||topic()
 openPanel(l.starter?'첫걸음 · 6문답 다시 보기':'단어 20 · 표현 20','<p>뜻을 떠올리고 눌러서 확인해 보세요. 영어 발음도 함께 들려요.</p><button id="showTerms">전체 뜻 보기</button><div id="allTerms"></div><button id="doneTerms">지도로 돌아가기</button>')
 let hide=true
 const fill=()=>{
  $('#allTerms').innerHTML=''
  l.pairs.forEach((r,i)=>{
   const section=document.createElement('section')
   section.innerHTML='<b>'+(i+1)+'. '+esc(r[0])+'</b>'
   const terms=document.createElement('div');terms.className='tiles'
   for(let n=0;n<4;n++)terms.append(tile(r,n,l.id+'-'+i,hide))
   section.append(terms);$('#allTerms').append(section)
  })
 }
 fill()
 $('#showTerms').onclick=()=>{hide=!hide;fill();$('#showTerms').textContent=hide?'전체 뜻 보기':'뜻 가리기'}
 if(selected){$('#doneTerms').textContent='수첩으로 돌아가기';$('#doneTerms').onclick=book}
 else $('#doneTerms').onclick=home
}
function settings(){
 const choices=(a,chosen)=>a.map(([v,x])=>'<option value="'+esc(v)+'" '+(String(v)===String(chosen)?'selected':'')+'>'+esc(x)+'</option>').join('')
 const v=sound.voices()
 openPanel('학습 설정','<button id="records" class="recordGate">학습 기록 백업 <span>저장 · 불러오기 ›</span></button><label>모범 발음<select id="engine">'+choices([['pack','준비된 음성'],['local','기기 내장 음성']],s.sound)+'</select></label>'+
 '<label>기기 목소리<select id="device">'+choices([['',v.length?'자동 선택':'감지된 음성 없음'],...v.map(x=>[x.name,x.name])],s.device)+'</select></label>'+
 '<label>회화 · 일일 퀘스트 난이도<select id="focus">'+choices([[-1,'모든 난이도'],[0,'왕초급 · 한마디씩'],[1,'초급 먼저'],[2,'중급 먼저'],[3,'고급 먼저']],s.focus)+'</select></label>'+
 '<label>재생 속도<select id="rate">'+choices([[.75,'아주 천천히'],[.9,'천천히'],[1,'자연스럽게'],[1.1,'조금 빠르게']],s.speed)+'</select></label>'+
 '<label>예문 반복<select id="repeat">'+choices([[1,'한 번'],[2,'두 번'],[3,'세 번']],s.repeat)+'</select></label>'+
 '<label>처음부터 한국어 뜻 보기<input id="trans" type="checkbox" '+(s.translations?'checked':'')+'></label>'+
 '<p id="soundInfo"></p><button id="apply" class="gold">적용하기</button>')
 $('#records').onclick=backupMenu
 const update=()=>{
  const local=$('#engine').value==='local'
  $('#device').disabled=!local
  $('#soundInfo').textContent=local?(v.length?'PC에 있는 음성만 사용해요. 녹음된 예문 파일은 내려받지 않아요.':'기기에 설치된 해당 언어의 음성을 찾지 못했어요. 준비된 음성을 추천해요.'):'준비된 녹음이 없는 문장은 기기의 영어 음성으로 읽어요. 기기에 영어 음성이 없으면 일부 문장은 글로만 볼 수 있어요.'
 }
 $('#engine').onchange=update;update()
 if(COURSE.localOnly){
  $('#engine').disabled=true
  $('#soundInfo').textContent=v.length?'경량판은 내장 음성만 사용합니다.':'현재 브라우저에 해당 언어의 기기 음성이 없습니다. 음원 포함판을 이용하세요.'
 }
 $('#apply').onclick=()=>{
  if($('#engine').value==='local'&&!v.length){$('#soundInfo').textContent='내장 음성이 없어 선택할 수 없어요. 준비된 음성을 선택하세요.';return}
  const changed=s.focus!==+$('#focus').value
  setFocus(+$('#focus').value)
  s.sound=$('#engine').value;s.device=$('#device').value;s.speed=+$('#rate').value;s.repeat=+$('#repeat').value;s.translations=$('#trans').checked;storeIt()
  closePanel()
  if(state==='home'&&roomSelected())selectRoom(activeStop(),false);else if(state==='home')travel(p,changed?recentTopic(p):t,false);else if(state==='vocab')wordScreen(vocab.page);else if(state==='solo'){showSolo()}else{trans=s.translations;paint()}
 }
}
$('#settings').onclick=settings
function about(){
 const promptCount=new Set([...spokenExamples().values()].flat().map(c=>c.question+'|'+c.text)).size
 openPanel('학습 안내',
 '<p><b>다른 기기로 옮기기</b>　학습 설정에서 파일로 백업하고 새 기기에서 불러오세요. 기록은 이 브라우저에만 저장돼요. <a href="credits.html" target="_blank" rel="noopener">이용 안내와 출처</a></p>'+
 (COURSE.language==='영어'?'<img class="editionLogo" src="assets/teoland-english.webp" alt="테오랜드 · 테오와 떠나는 영어 여행" width="1254" height="1254">':'')+
 '<p><b>학습 분량</b>　'+all.length+'개 주제 · '+number(all.reduce((sum,l)=>sum+l.pairs.length,0))+'문답<br>단어 '+number(lex.length)+'개 · 단어로 말하기 '+number(promptCount)+'문답<br>단어 연습에 기존 회화의 질문과 답변을 함께 활용해요.</p>'+
 '<p><b>지도에서 바로 입장</b>　바닷가 마을의 테오의 집에서 자기소개를, 도서관에서 낭독을 연습해요. 국제항에는 단어 탐험관과 물류센터, 공항이 있어요. 신도시와 대학가에서 생활 영어를, 산업단지에서 바이어 상담·가격 협상·설비 설치를, 해외여행지에서 교통·관광·숙박을 연습해요. 여섯 광장의 퀘스트 깃발은 같은 진도를 보여 줘요. 위쪽 바로가기도 그대로 이용하세요.</p>'+
 '<p><b>오늘의 15분</b>에서 복습부터 낭독까지 다섯 단계를 마치면 도장이 찍혀요. 15분이 지나도 계속할 수 있고, 마이크가 없어도 괜찮아요.</p>'+
 '<p><b>단어 탐험</b>에서 그림 속 물건을 찾거나 난이도별 단어를 익혀요. 단어 연습은 맞히면 자동으로 넘어가요. 틀리면 정답을 확인하고 다음을 누르세요. 연습 결과나 내 단어장에서 대화를 열어 보세요. 직접 연결되는 대화가 없는 단어는 뜻이나 예문을 영어로 묻는 연습을 해요. 혼자 말한 단어는 다음 복습일에 다른 상황으로 연습해요.</p>'+
 '<p><b>테오의 집</b>에서 쓴 내 원고와 복습 힌트는 직접 저장한 브라우저에 남아요. 문장을 지우고 저장하면 기본 예문으로 돌아가요.</p>'+
 '<p><b>연습 도구</b>에서 원하는 문장만 녹음하고 예문과 내 목소리를 비교할 수 있어요. 발음은 스스로 점검해요.</p>'+
 '<p><b>테오의 집과 도서관</b>에서 한 문장씩 따라 읽으세요. 3회 따라 읽기는 직접 말할 시간을 줘요. 도서관의 고전은 영어 원문 일부와 직접 쓴 회화 예시를 구분해 두었어요.</p>'+
 '<p><b>새 지역에서 듣기</b></p><p>새 지역 회화와 확장 단어는 기기의 영어 음성을 사용해요. 설치된 영어 음성이 없으면 글로 공부할 수 있어요.</p><p><b>처음에는 듣고 따라 해요.</b> 카페와 빵집은 초급, 여행지는 중급, 산업단지의 가격 협상과 현장 설치는 고급을 추천해요. 지도 아래 난이도를 누르고 추천 장소를 고르면 다음 대화 난이도도 맞춰져요. G로 지도를 바꾸거나, 주제 목록에서 원하는 장소나 주제를 검색해 보세요. 한글이나 첫 질문에 나오는 영어로 모든 지역을 찾을 수 있어요. 대사를 누르면 한 문장만 다시 들을 수 있어요. 답을 가린 뒤 F1을 누르면 첫마디부터 한 단계씩 볼 수 있어요. 예문을 듣고 단어를 바꿔 직접 말해 보세요.</p>'+
 '<p><b>두 가지로 답해 봐요.</b> 왕초급에서는 6번, 다른 단계에서는 10번 주고받아요. 다른 답변(B)을 누르면 두 번째 표현과 해석으로 바뀌어요. 매 문답의 단어 두 개와 표현 두 개도 눌러서 들어 보세요. 다시 방문하면 다른 주제를 먼저 보여 드려요.</p><p><b>내 목소리를 비교해요.</b> 연습 도구의 녹음을 누르고 한 문장을 말한 뒤 다시 누르세요. 예문 다음에 내 목소리가 들려요. 소리를 서버로 보내거나 점수를 매기지 않아요. 문장을 넘기면 녹음은 지워져요.</p>'+
 '<p><b>다음에는 자막 없이 도전해요.</b> 힌트로 익힌 문장과 내가 저장한 표현이 복습 수첩에 쌓여요. 오늘의 15분에서 방송과 낭독도 연습해요. 스스로 기억한 정도에 맞춰 다음 복습일이 정해져요.</p>'+
 '<p>같은 기기와 브라우저, 주소에 공부 시간과 진도를 저장해요. 방문 데이터를 지우면 사라질 수 있어요. 학습 창에서만 시간을 재고, 2분 이상 조작이 없으면 잠시 멈춰요. 녹음에는 HTTPS 또는 로컬 실행과 마이크 권한이 필요합니다.</p>'+
 '<p><b>추가 연습 영상 · 선택 사항</b><br>누르면 유튜브가 별도 창에서 열립니다.</p>'+
 (COURSE.links||[]).map(([n,url])=>'<a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">'+esc(n)+' ↗</a>').join('')+
 '<p>TeoGamz · 제작 음성 Kokoro · 복습 일정 <a href="supermemo.LICENSE.txt" target="_blank" rel="noopener">SuperMemo 2 · MIT</a></p>')
}
$('#about').onclick=about
addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
 const code=e.code
 if($('#panel').open){
  if($('.wordTalk')&&!e.repeat){
   const target=code==='F1'?($('#smallHint').hidden?'#model':'#smallHint'):code==='Space'?'#partnerQ':
     (code==='Enter'||code==='NumpadEnter')&&document.activeElement===$('#partnerQ')?'#model':null
   if(target){e.preventDefault();$(target).click();return}
  }
  if(code==='ArrowDown'||code==='ArrowUp'){
   const arr=$$('#body .item')
   if(arr.length){e.preventDefault();arr[(arr.indexOf(document.activeElement)+(code==='ArrowDown'?1:-1)+arr.length)%arr.length].focus()}
  }
  return
 }
 if(e.repeat)return
 if(state==='solo'){soloKeys(e);return}
 if(state==='vocab'){wordKeys(e);return}
 if(state==='home'&&code==='KeyG'){e.preventDefault();changeDistrict((activeStop().region+1)%districts.length);return}
 if(state==='lesson'&&code==='KeyB'&&revealed){e.preventDefault();$('#variant').click();return}
 if(state==='lesson'&&code==='ArrowLeft'){e.preventDefault();$('#prev').click();return}
 const dir=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].indexOf(code)
 if(state==='home'&&dir>=0){e.preventDefault();delete document.body.dataset.tabs;moveOnMap(dir);return}
 if(e.key==='Enter'&&document.activeElement?.matches(':focus-visible')&&document.activeElement.tagName==='BUTTON'&&document.body.dataset.tabs)return
 if(code==='Tab'){document.body.dataset.tabs='1';return}
 if(state==='home'&&roomSelected()){
  if(['Enter','NumpadEnter','Space','KeyT','KeyR','Escape'].includes(code)){
   e.preventDefault()
   if(code==='Escape')$('#returnToTalk').click()
   else if(code==='KeyT')$('#stationMore').click()
   else if(code!=='KeyR')enterDestination()
   return
  }
 }
 const action=(state==='home'?{Enter:'start',NumpadEnter:'start',KeyV:'words',KeyT:'catalog',KeyR:'random',Space:'preview'}:
 {Enter:'next',NumpadEnter:'next',KeyM:'record',KeyS:'shadow',KeyH:'meaning',F1:'reveal',F3:'again',Space:'again',Escape:'back'})[code]
 if(action){e.preventDefault();$('#'+action).click()}
})
document.addEventListener('pointerdown',()=>delete document.body.dataset.tabs)
function inactive(){tick();storeIt();stopRecording();if(state==='solo')soloRecording('cancel')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)inactive();else lastTick=Date.now()})
window.addEventListener('pagehide',inactive)
init()
