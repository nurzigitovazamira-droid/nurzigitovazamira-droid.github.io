/* Әр студентке бір қайталанбайтын іс; сараптама жауабы оқытушы ашқанша жасырын. */
(()=>{
'use strict';
const {cases,criteria,criterionHeadings}=window.detectiveData;
const api=window.gradebookAPI;
if(!api)return;
const $=id=>document.getElementById(id);
let selected=null,stance=null,accepted=false,legacyScore=null,checksTouched=false;
const pairChannel=new BroadcastChannel('pediatriya-detective-second-screen-v1');
const presentationKey='pediatriya-detective-presentation-v1';
let paired=false,screenWindow=null,lastPresentation=null;
function publish(message){if(message.name)message={...message,name:Number.isInteger(message.studentIndex)?'Студент '+(message.studentIndex+1):'Студент'};lastPresentation=message;try{localStorage.setItem(presentationKey,JSON.stringify(message))}catch{}pairChannel.postMessage(message)}
function setPaired(value){
 paired=value;
 sheet.querySelector('.detective-panel').classList.toggle('paired',paired);
 $('detective-pair-status').textContent=paired?'LED экран қосылды. Жауап кілті мен бағалау қазір тек осы ноутбукта көрінеді.':'Бір экран режимі';
 $('detective-pair').textContent=paired?'LED экранды қайта ашу':'LED экранды ашу';
 if(selected!==null&&sheet.classList.contains('open'))openCase(selected)
}
function randomIndex(size){const data=new Uint32Array(1);crypto.getRandomValues(data);return data[0]%size}
function setStance(value){if(accepted)return;stance=value;document.querySelectorAll('.detective-stance button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.stance===value)));$('detective-accept').disabled=!value}
function scoreTotal(){
 const checks=Array.from(document.querySelectorAll('#detective-rubric input'),input=>input.checked);
 const currentCase=selected===null?null:cases[api.detectiveState()[selected]?.caseId-1];
 const expected=currentCase?.verdict==='Толықтыру қажет'?'Толықтырамын':currentCase?.verdict;
 const decisionAward=$('detective-decision').checked&&stance===expected;
 const total=checks.filter(Boolean).length+(decisionAward?3:0);
 $('detective-score').textContent=legacyScore!==null&&!checksTouched?'Бұрынғы баға: '+legacyScore+' / 15. Жаңа баға үшін белгілерді қойыңыз.':'Ұпай: '+total+' / 15';
 $('detective-save').disabled=legacyScore!==null&&!checksTouched;
 return {checks,total,decisionAward}
}

const selector=document.createElement('div');selector.className='detective-overlay';selector.id='detective-selector';
selector.setAttribute('role','dialog');selector.setAttribute('aria-modal','true');selector.setAttribute('aria-labelledby','detective-select-heading');
selector.innerHTML='<section class="detective-panel selector"><div class="detective-top"><div><span class="detective-kicker">Клиникалық детектив</span><h2 id="detective-select-heading">Кімнің ісі ашылады?</h2><p>Әр студентке кездейсоқ бір іс түседі. Берілген іс қайта түспейді.</p></div><button class="detective-close" id="detective-selector-close" type="button">Жабу</button></div><p class="detective-pair-help">Телевизорға шығару үшін компьютер экранын «Кеңейту» режиміне ауыстырыңыз. LED терезесін теледидарға апарып, толық экранға қойыңыз. Мұғалімнің пульті ноутбукта қалады.</p><button class="detective-button pair-button" id="detective-pair" type="button">LED экранды ашу</button><label class="detective-select-label" for="detective-student">Студенттің аты-жөні</label><select class="detective-select" id="detective-student"></select><div class="detective-progress" id="detective-progress"></div><div class="detective-actions"><button class="detective-button" id="detective-assign" type="button" disabled>Істі ашу</button><button class="detective-button muted" id="detective-journal" type="button">Бағалау журналы</button></div></section>';
document.body.appendChild(selector);
$('detective-journal').textContent='Негізгі электронды журнал';
const levelNote=document.createElement('p');levelNote.id='detective-level-note';levelNote.className='detective-pair-help';levelNote.textContent='Студент таңдалса, жеке ауызша талап көрсетіледі.';
$('detective-progress').after(levelNote);

const sheet=document.createElement('div');sheet.className='detective-overlay';sheet.id='detective-sheet';
sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','detective-heading');
sheet.innerHTML=`<section class="detective-panel">
 <div class="detective-top"><div><span class="detective-kicker">Клиникалық детектив · жеке сараптама</span><h2 id="detective-heading"></h2><p id="detective-student-name"></p></div><button class="detective-close" id="detective-sheet-close" type="button">Кабинетке оралу</button></div>
 <span class="detective-badge" id="detective-number"></span>
 <div class="detective-pair-status" id="detective-pair-status">Бір экран режимі</div><button class="detective-button muted detective-unpair" id="detective-unpair" type="button">Бір экран режиміне қайту</button>
 <div class="detective-grid"><article class="detective-paper"><h3>Науқастың ісі</h3><p id="detective-situation"></p></article><article class="detective-paper action-paper"><h3>Мейіргердің әрекеті</h3><p id="detective-action"></p></article></div>
 <div class="detective-task"><strong>Студентке тапсырма.</strong> Әрекетпен келісесіз бе? Таңдауыңызды өзіңіз басып, клиникалық дәлеліңізді және не істейтініңізді ауызша айтыңыз.</div>
 <div class="detective-stance" aria-label="Студенттің таңдауы"><strong>Студенттің таңдауы:</strong><button type="button" data-stance="Келісемін" aria-pressed="false">Келісемін</button><button type="button" data-stance="Толықтырамын" aria-pressed="false">Толықтырамын</button><button type="button" data-stance="Келіспеймін" aria-pressed="false">Келіспеймін</button></div>
 <div class="detective-actions"><button class="detective-button reveal-key" id="detective-accept" type="button" disabled>Жауапты қабылдау</button><button class="detective-button muted" id="detective-next" type="button">Келесі студент</button></div>
 <section class="detective-answer" id="detective-answer" aria-live="polite"><div class="detective-comparison" id="detective-comparison"></div><div class="detective-verdict" id="detective-verdict"></div><p id="detective-key"></p><a id="detective-source" target="_blank" rel="noopener noreferrer">Клиникалық дереккөзді ашу</a><h3>Мұғалімге арналған бағалау парағы · 15 балл</h3><p class="detective-note">12 клиникалық тармақтың әрқайсысы — 1 балл; дұрыс таңдауын клиникалық дәлелмен қорғауы — 3 балл.</p><label class="detective-decision-label"><input type="checkbox" id="detective-decision"> Дұрыс таңдауын нақты клиникалық белгілермен дәлелдеді · +3 балл</label><div class="detective-rubric" id="detective-rubric"></div><div class="detective-score" id="detective-score">Ұпай: 0 / 15</div><button class="detective-button" id="detective-save" type="button">Бағаны журналға тіркеу</button><p class="detective-message" id="detective-message" role="status"></p></section>
 </section>`;
document.body.appendChild(sheet);
const levelBadge=document.createElement('p');levelBadge.id='detective-level-badge';levelBadge.className='detective-pair-help';
$('detective-pair-status').after(levelBadge);
function renderRubric(entry,previous){
 const container=$('detective-rubric');container.replaceChildren();
 let draft=null;try{draft=JSON.parse(sessionStorage.getItem('detective-draft-'+selected)||'null')}catch{}
 const initial=draft?.caseId===entry.id&&Array.isArray(draft.checks)&&draft.checks.length===12?draft.checks:previous.checks;
 if(initial===draft?.checks)checksTouched=true;
 $('detective-decision').checked=draft?.caseId===entry.id?Boolean(draft.decisionAward):Boolean(previous.decisionAward);
 criteria[entry.id].forEach((points,group)=>{
  const section=document.createElement('fieldset');section.className='detective-criterion';
  const legend=document.createElement('legend');legend.textContent=criterionHeadings[group]+' · 3 балл';section.appendChild(legend);
  points.forEach((point,step)=>{
   const index=group*3+step;
   const label=document.createElement('label');
   const input=document.createElement('input');input.type='checkbox';input.checked=Boolean(initial?.[index]);
   input.addEventListener('change',()=>{
    checksTouched=true;scoreTotal();
    try{sessionStorage.setItem('detective-draft-'+selected,JSON.stringify({caseId:entry.id,checks:Array.from(document.querySelectorAll('#detective-rubric input'),item=>item.checked),decisionAward:$('#detective-decision').checked}))}catch{}
    if(paired&&accepted)finalizePaired();else $('detective-message').textContent=paired?'Студенттің айтқан тармақтарын белгілей беріңіз.':'Бағаны журналға тіркеңіз.'
   });
   label.append(input,document.createTextNode(point));section.appendChild(label)
  });
  container.appendChild(section)
 })
}
$('detective-decision').addEventListener('change',()=>{checksTouched=true;scoreTotal();if(paired&&accepted)finalizePaired();else $('detective-message').textContent='Дәлелді таңдауға арналған 3 балл белгіленді.';try{sessionStorage.setItem('detective-draft-'+selected,JSON.stringify({caseId:api.detectiveState()[selected]?.caseId,checks:Array.from(document.querySelectorAll('#detective-rubric input'),item=>item.checked),decisionAward:$('#detective-decision').checked}))}catch{}});
function refreshSelector(){
 const roster=api.detectiveState(),select=$('detective-student');select.replaceChildren();
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Студентті таңдаңыз';select.appendChild(placeholder);
 roster.forEach(person=>{
  const option=document.createElement('option');option.value=String(person.index);option.disabled=Boolean(window.pedimedStudent&&person.name!==window.pedimedStudent.self);
  option.textContent=person.name+(person.caseId?' · іс '+person.caseId+(person.score===null?'':' · '+person.score+'/15'):' · жаңа іс');select.appendChild(option)
 });
 $('detective-progress').textContent='Ашылған істер: '+roster.filter(person=>person.caseId).length+' / 8. Алдыңғы істерді қайта ашып, бағаны түзете аласыз.';
 $('detective-assign').disabled=true;$('detective-assign').textContent='Істі ашу'
}
function showSelector(){if(paired)publish({type:'IDLE'});refreshSelector();selector.classList.add('open');$('detective-student').focus()}
function closeSelector(){selector.classList.remove('open')}
function closeSheet(){if(paired)publish({type:'IDLE'});sheet.classList.remove('open');selected=null;accepted=false}
function openCase(index){
 const person=api.detectiveState()[index];if(!person?.caseId)return;
 selected=index;const entry=cases[person.caseId-1];closeSelector();accepted=false;
 $('detective-heading').textContent=entry.title;$('detective-student-name').textContent='Студент: '+person.name;
 const profile=window.pediatriyaStudentProfiles[index];
 levelBadge.textContent=profile.level===null?'Мұғалімге · жеке деңгейі нақтыланбаған: '+profile.prompt:'Мұғалімге · шамамен '+profile.level+'% деңгей: '+profile.prompt;
 $('detective-number').textContent='ІС №'+entry.id+' / 8';
 $('detective-situation').textContent=entry.situation;$('detective-action').textContent=entry.action;
 $('detective-verdict').textContent='Мұғалім қорытындысы: '+entry.verdict;
 $('detective-key').textContent=entry.answer;$('detective-source').href=entry.source;
 $('detective-answer').classList.toggle('open',paired);$('detective-accept').disabled=true;
 document.querySelectorAll('.detective-stance button').forEach(button=>button.disabled=false);
 $('detective-message').textContent=person.score===null?'Баға әлі қойылған жоқ.':'Журналда: '+person.score+' / 15';
 legacyScore=person.score!==null&&person.checks?.length!==12?person.score:null;
 checksTouched=false;renderRubric(entry,person);setStance(paired?null:person.stance);scoreTotal();
 if(paired){
  $('detective-comparison').textContent='Экраннан студенттің таңдауы күтілуде.';
  $('detective-message').textContent='Жауап айтылып жатқанда тармақтарды белгілеңіз. Студент қабылдаған соң баға автоматты сақталады.';
  publish({type:'CASE',caseId:entry.id,studentIndex:index,name:person.name,followup:profile.prompt})
 }
 sheet.classList.add('open');(paired?$('detective-rubric'): $('detective-accept')).focus()
}
$('detective-open').onclick=showSelector;
$('detective-pair').onclick=()=>{
 screenWindow=window.open('./detective-screen.html','pediatriyaDetectiveScreen','width=1600,height=900');
 if(!screenWindow){$('detective-progress').textContent='LED терезесі ашылмады. Браузерде қалқымалы терезеге рұқсат беріп, қайта басыңыз.';return}
 setPaired(true);screenWindow.focus()
};
$('detective-unpair').onclick=()=>{publish({type:'IDLE'});setPaired(false)};
$('detective-selector-close').onclick=closeSelector;
$('detective-sheet-close').onclick=closeSheet;
$('detective-next').onclick=()=>{closeSheet();showSelector()};
$('detective-student').onchange=()=>{
 const value=$('detective-student').value;$('detective-assign').disabled=value==='';
 levelNote.textContent=value===''?'Студент таңдалса, жеке ауызша талап көрсетіледі.':window.pediatriyaStudentProfiles[Number(value)].prompt;
 $('detective-assign').textContent=value===''?'Істі ашу':api.detectiveState()[Number(value)].caseId?'Істі қайта ашу':'Кездейсоқ іс беру'
};
$('detective-assign').onclick=()=>{
 const value=$('detective-student').value;if(value==='')return;
 const index=Number(value),person=api.detectiveState()[index];
 if(!person.caseId){
  const used=new Set(api.detectiveState().map(x=>x.caseId).filter(Boolean));
  const available=cases.filter(entry=>!used.has(entry.id));if(!available.length)return;
  if(!api.assignDetective(index,available[randomIndex(available.length)].id))return
 }
 openCase(index)
};
$('detective-journal').onclick=()=>{closeSelector();$('journal-open').click()};
document.querySelectorAll('.detective-stance button').forEach(button=>button.onclick=()=>setStance(button.dataset.stance));
$('detective-accept').onclick=()=>{
 if(selected===null||!stance||accepted||!api.acceptDetective(selected,stance))return;
 accepted=true;
 document.querySelectorAll('.detective-stance button').forEach(button=>button.disabled=true);
 $('detective-accept').disabled=true;
 const entry=cases[api.detectiveState()[selected].caseId-1];
 const expected=entry.verdict==='Толықтыру қажет'?'Толықтырамын':entry.verdict;
 $('detective-comparison').textContent='Студент таңдады: '+stance+' · Сарапшы: '+expected+(stance===expected?' · Таңдау сәйкес':' · Таңдауды талқылаңыз');
 $('detective-answer').classList.add('open');$('detective-answer').scrollIntoView({block:'nearest',behavior:'smooth'})
};
function finalizePaired(){
 if(!paired||!accepted||selected===null||!stance)return;
 const person=api.detectiveState()[selected];if(!person?.caseId)return;
 const {checks,total,decisionAward}=scoreTotal();
 const oldGrade=legacyScore!==null&&!checksTouched;
 if(!oldGrade&&!api.scoreDetective(selected,total,stance,checks,decisionAward)){
  $('detective-message').textContent='Баға сақталмады. Қайта сақтап көріңіз.';return
 }
 const score=oldGrade?legacyScore:total;
 if(!oldGrade){legacyScore=null;checksTouched=false;scoreTotal();try{sessionStorage.removeItem('detective-draft-'+selected)}catch{}}
 $('detective-message').textContent='Сақталды: '+score+' / 15. Нәтиже LED экранға шықты.';
 publish({type:'REVEAL',caseId:person.caseId,studentIndex:selected,name:person.name,choice:stance,score,checks:oldGrade?null:checks,decisionAward:oldGrade?false:decisionAward})
}
pairChannel.onmessage=event=>{
 const message=event.data;if(!message||typeof message!=='object')return;
 if(message.type==='READY'){
  if(!paired)setPaired(true);
  if(lastPresentation)publish(lastPresentation);else if(selected===null)publish({type:'IDLE'});
  return
 }
 if(!paired||selected===null||!sheet.classList.contains('open'))return;
 const person=api.detectiveState()[selected];
 if(message.studentIndex!==selected||message.caseId!==person.caseId)return;
 if(message.type==='CHOICE'&&!accepted){
  if(!['Келісемін','Толықтырамын','Келіспеймін'].includes(message.choice))return;
  setStance(message.choice);
  $('detective-comparison').textContent='Студент таңдады: '+stance+' · Ауызша дәлелін тыңдап, тармақтарды белгілеңіз.'
 }
 if(message.type==='ACCEPT'&&!accepted){
  if(!['Келісемін','Толықтырамын','Келіспеймін'].includes(message.choice))return;
  setStance(message.choice);
  if(!api.acceptDetective(selected,stance))return;
  accepted=true;
  const expected=cases[person.caseId-1].verdict==='Толықтыру қажет'?'Толықтырамын':cases[person.caseId-1].verdict;
  $('detective-comparison').textContent='Студент: '+stance+' · Сарапшы: '+expected;
  finalizePaired()
 }
};
$('detective-save').onclick=()=>{
 if(selected===null||!accepted)return;
 if(paired){finalizePaired();return}
 const {checks,total,decisionAward}=scoreTotal();if(legacyScore!==null&&!checksTouched)return;
 if(api.scoreDetective(selected,total,stance,checks,decisionAward)){
  legacyScore=null;checksTouched=false;scoreTotal();
  const weight=api.detectiveWeight();
  $('detective-message').textContent=weight>0?'Сақталды: '+total+' / 15. Ұпай журналға қосылды.':'Сақталды: '+total+' / 15. Ұпай журналға қосылды.'
 }
};
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 if(sheet.classList.contains('open'))closeSheet();else if(selector.classList.contains('open'))closeSelector()
});
window.addEventListener('gradebook-reset',()=>{closeSheet();closeSelector()});
})();
