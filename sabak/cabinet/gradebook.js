/* Мұғалім журналы: үй тапсырмасы 15, практикалық дағды 70, детектив 15. */
(()=>{
'use strict';
const defaultNames=Array.from({length:8},(_,i)=>'Студент '+(i+1));
const defaultLevels=Array(8).fill(null);
const isTeacher=Boolean(window.pedimedJournal);
const activeLesson=window.pedimedJournal?.lesson;
const mainGroup=window.pedimedJournal?.groups?.find(g=>g.name===activeLesson?.group)??window.pedimedJournal?.groups?.find(g=>/(^|[^0-9])201([^0-9]|$)/.test(g.name));
const mainLesson=activeLesson&&mainGroup?.lessons?.find(l=>l.name===activeLesson.name&&(l.startedAt??null)===activeLesson.startedAt);
const registeredStudent=window.pedimedStudent;
const classroom=window.pedimedOpenRoster;
const store=registeredStudent||classroom?sessionStorage:localStorage;
const key='pediatriya-masterclass-journal-v2'+(activeLesson?'-'+activeLesson.id:isTeacher?'':registeredStudent?'-registered':classroom?'-open-classroom':'-demo');
let saved=null,storageWorks=true;
try{saved=JSON.parse(store.getItem(key)||'null')}catch{storageWorks=false}
if(!activeLesson&&window.pedimedJournal?.cabinet?.names?.length)saved=window.pedimedJournal.cabinet;
const sharedNames=window.pedimedShared?.names;
const names=classroom?classroom.slice():registeredStudent?registeredStudent.students.slice():mainGroup?mainGroup.students.filter(x=>!x.archived).slice(0,8).map(x=>x.name):Array.isArray(sharedNames)?sharedNames.slice():Array.isArray(saved?.names)?saved.names.filter((name,index,array)=>typeof name==='string'&&name.trim()&&array.indexOf(name)===index):[...defaultNames];
const levels=names.map(name=>defaultLevels[defaultNames.indexOf(name)]??null);
const levelPrompt=level=>level===null?'Қосымша сұрақ: негізгі белгіні, мейіргердің әрекетін және оның себебін түсіндірсін.':level>=90?'Қосымша сұрақ: екі шешімді салыстырып, неге таңдағанын қауіп белгісімен дәлелдесін.':level>=85?'Қосымша сұрақ: басым әрекетті таңдап, екі клиникалық белгімен негіздесін.':level>=80?'Қосымша сұрақ: бір негізгі белгі, мейіргердің әрекеті және себебін байланыстырсын.':'Қосымша сұрақ: басты белгіні атап, алғашқы мейіргерлік қадамды нақты айтсын.';
window.pediatriyaStudentProfiles=names.map((name,index)=>({name,level:levels[index],prompt:levelPrompt(levels[index])}));
const defaults=[
 {id:'practical',name:'Чеклист және 3D модель',weight:70,max:70},
 {id:'detective',name:'Клиникалық детектив',weight:15,max:15}
];
const emptyRecord=()=>({caseId:null,detectiveCaseId:null,detectiveRubric:[],detectiveChecks:[],detectiveStance:null,detectiveDecision:false,oral:null,puzzleAward:false,marked:[],scores:{}});
const formerNames=Array.isArray(saved?.names)?saved.names:[];
const hasWork=record=>record&&(record.caseId!=null||record.detectiveCaseId!=null||record.oral!=null||record.puzzleAward||record.marked?.some(Boolean)||Object.values(record.scores||{}).some(value=>typeof value==='number'));
const removedStudents=formerNames.flatMap((name,index)=>!names.includes(name)&&hasWork(saved?.records?.[index])?[{name,record:saved.records[index]}]:[]);
if(isTeacher&&removedStudents.length){
 try{
  const key='pediatriya-replaced-students-archive-v2';
  const old=JSON.parse(localStorage.getItem(key)||'[]');
  const archive=Array.isArray(old)?old:[];
  removedStudents.forEach(item=>{if(!archive.some(entry=>entry.name===item.name))archive.push(item)});
  localStorage.setItem(key,JSON.stringify(archive));
 }catch{}
}
let stages=Array.isArray(saved?.stages)&&saved.stages.length?saved.stages.filter(s=>s&&typeof s.id==='string'&&typeof s.name==='string'&&Number.isFinite(s.weight)&&Number.isFinite(s.max)&&s.max>0):structuredClone(defaults);
if(!stages.length)stages=structuredClone(defaults);
if(!stages.some(s=>s.id==='detective')){
 const untouched=stages.length===3&&stages[0].id==='stage2'&&stages[0].weight===25&&stages[1].id==='stage3'&&stages[1].weight===30&&stages[2].id==='stage4'&&stages[2].weight===30;
 const hasScores=saved?.records?.some(r=>r?.scores&&Object.values(r.scores).some(v=>typeof v==='number'));
 if(untouched&&!hasScores)stages=structuredClone(defaults);
 else stages.push({id:'detective',name:'Клиникалық детектив',weight:0,max:60})
}
const records=names.map((_,i)=>{
 const oldIndex=formerNames.length?formerNames.indexOf(names[i]):i;
 const old=oldIndex>=0?saved?.records?.[oldIndex]:null;
 if(!old||typeof old!=='object')return emptyRecord();
 return {
  caseId:Number.isInteger(old.caseId)&&old.caseId>=1&&old.caseId<=8?old.caseId:null,
  detectiveCaseId:Number.isInteger(old.detectiveCaseId)&&old.detectiveCaseId>=1&&old.detectiveCaseId<=8?old.detectiveCaseId:null,
  detectiveRubric:Array.isArray(old.detectiveRubric)?old.detectiveRubric.slice(0,4).map(x=>Number(x)||0):[],
  detectiveChecks:Array.isArray(old.detectiveChecks)?old.detectiveChecks.slice(0,12).map(Boolean):[],
  detectiveStance:typeof old.detectiveStance==='string'?old.detectiveStance:null,
  detectiveDecision:Boolean(old.detectiveDecision),
  oral:Number.isInteger(old.oral)&&old.oral>=0&&old.oral<=15?old.oral:null,
  puzzleAward:Boolean(old.puzzleAward),
  marked:Array.isArray(old.marked)?old.marked.slice(0,3).map(Boolean):[],
  scores:old.scores&&typeof old.scores==='object'?old.scores:{}
 }
});
if(mainLesson?.weights?.length===4){records.forEach((record,i)=>{
 const student=mainGroup.students.find(s=>s.name.trim().toLocaleLowerCase()===names[i].trim().toLocaleLowerCase());
 const values=mainLesson.marks?.[student?.id];if(!Array.isArray(values))return;
 if(Number.isFinite(values[1])&&Number.isFinite(values[2]))record.scores.practical=Number(values[1])+Number(values[2]);
 if(record.oral===null&&Number.isFinite(values[0]))record.oral=Number(values[0]);
 if(!Number.isFinite(record.scores.detective)&&Number.isFinite(values[3]))record.scores.detective=Number(values[3])
})}
let studentIndex=null;
function save(){
 try{store.setItem(key,JSON.stringify({names,stages,records}));storageWorks=true}
 catch{storageWorks=false}
}
function sendMark(index,col,score,output){
 if(!isTeacher){output.textContent='Жаттығу нәтижесі. Ортақ журналға енгізілмеді.';return}
 output.textContent='Ортақ журналға жіберіліп жатыр…';
 window.pediMedLesson.score(names[index],activeLesson?.group,col,score)
 .then(()=>{output.textContent='Ортақ журналға сақталды: '+score+' / 15';})
 .catch(e=>{output.textContent=e.message;});
}
const fmt=x=>Number.isInteger(x)?String(x):x.toFixed(2).replace(/0+$/,'').replace(/\.$/,'');
const totalWeight=()=>15+stages.reduce((sum,stage)=>sum+Number(stage.weight),0);
const calculated=(record)=>{
 let sum=record.oral??0;
 for(const stage of stages){
  const raw=record.scores[stage.id];
  if(typeof raw==='number'&&Number.isFinite(raw))sum+=raw/stage.max*stage.weight
 }
 return Math.round(sum*100)/100
};
const complete=record=>record.oral!==null&&stages.every(stage=>typeof record.scores[stage.id]==='number');

const chooser=document.createElement('div');
chooser.id='student-overlay';chooser.className='grade-overlay';
chooser.setAttribute('role','dialog');chooser.setAttribute('aria-modal','true');chooser.setAttribute('aria-labelledby','choose-heading');
 chooser.innerHTML='<section class="grade-panel small-panel"><div class="grade-head"><div><h2 id="choose-heading">Кезектегі студент</h2><p class="grade-sub">Алдымен студентті таңдаңыз, содан кейін барабан оған кездейсоқ кейс береді.</p></div><button class="grade-close" id="choose-close" type="button">Жабу</button></div><label for="student-select">Студенттің аты-жөні</label><select class="grade-select" id="student-select"></select><p class="grade-note" id="choose-note"></p><p class="grade-note" id="student-level-note"></p><div class="grade-actions"><button id="choose-go" type="button">Барабанға өту</button><button class="secondary" id="choose-journal" type="button">Журналды қарау</button></div></section>';
document.body.appendChild(chooser);
const journal=document.createElement('div');
journal.id='journal-overlay';journal.className='grade-overlay';
journal.setAttribute('role','dialog');journal.setAttribute('aria-modal','true');journal.setAttribute('aria-labelledby','journal-heading');
journal.innerHTML='<section class="grade-panel"><div class="grade-head"><div><h2 id="journal-heading">Мұғалімнің бағалау журналы</h2><p class="grade-sub">8 студент · ауызша жауап 15 балл · жалпы нәтиже 100 балл</p></div><button class="grade-close" id="journal-close" type="button">Жабу</button></div><p class="grade-note" id="weight-note"></p><div class="grade-grid"><table class="grade-table" id="grade-table"><thead></thead><tbody></tbody></table></div><p class="grade-note">Бұл көрсетілімдегі ұпайлар тек осы браузерде сақталады. Нақты бағаларға әсер етпейді.</p><section class="grade-config"><h3>Кезеңдердің салмағы</h3><p class="grade-note">Үй тапсырмасы 15 · чеклист және 3D модель 70 · клиникалық детектив 15. Сабақтың бекітілген шкаласы.</p><div id="grade-config-list"></div><button class="grade-action secondary" id="add-stage" type="button">Кезең қосу</button></section><div class="grade-actions"><button id="export-grades" type="button">Excel үшін CSV жүктеу</button></div><p class="grade-status" id="grade-status" role="status"></p><p class="grade-note" id="storage-note"></p></section>';
document.body.appendChild(journal);
const valuesNote=document.createElement('p');valuesNote.className='grade-note';valuesNote.textContent='Адал азамат құндылықтары: үй тапсырмасы — тәуелсіздік және отаншылдық; клиникалық детектив — әділдік және жауапкершілік, заң және тәртіп; практикалық кезең — бірлік және ынтымақ, еңбекқорлық және кәсіби біліктілік, жасампаздық және жаңашылдық.';
journal.querySelector('#weight-note').after(valuesNote);
const valueStages=[
 ['Үй тапсырмасын сұрау','Пазлдағы тұлға мен рәмізді танып, клиникалық жауапты негіздеу','Тәуелсіздік және отаншылдық'],
 ['Жаңа тақырыпты түсіндіру','Ауыр тыныс белгілерін түсіндіріп, қауіпсіз көмек ретін талдау','Заң және тәртіп'],
 ['Чеклистпен машықтану','Әр қадамды орындап, серіктесіне түсінікті кері байланыс беру','Еңбекқорлық және кәсіби біліктілік'],
 ['Жеке кейсті қорғау','Өз шешімінің себебін айтып, сұраққа жауап беру','Әділдік және жауапкершілік'],
 ['Сергіту сәті','Қысқа ортақ әрекетте бір-бірін қолдау','Бірлік және ынтымақ'],
 ['Клиникалық детектив','Мейіргер әрекетін дәлелмен бағалап, жақсартуды ұсыну','Жасампаздық және жаңашылдық'],
 ['Қорытынды бағалау','Айтылған тармақты ашық көрсетіп, 100 балдық журналға тіркеу','Әділдік және жауапкершілік']
];
const valueSection=document.createElement('details');valueSection.className='grade-config';
const valueHeading=document.createElement('summary');valueHeading.textContent='Сабақ кезеңдеріндегі құндылықтарды ашу';valueHeading.style.cursor='pointer';valueHeading.style.fontWeight='bold';valueSection.appendChild(valueHeading);
const valueGrid=document.createElement('div');valueGrid.className='grade-grid';
const valueTable=document.createElement('table');valueTable.className='grade-table';
const valueHead=document.createElement('thead');const headerRow=document.createElement('tr');
['Кезең','Студент әрекеті','Адал азамат құндылығы'].forEach(label=>{const cell=document.createElement('th');cell.scope='col';cell.textContent=label;headerRow.appendChild(cell)});
valueHead.appendChild(headerRow);valueTable.appendChild(valueHead);
const valueBody=document.createElement('tbody');valueStages.forEach(row=>{const tr=document.createElement('tr');row.forEach(label=>{const cell=document.createElement('td');cell.textContent=label;tr.appendChild(cell)});valueBody.appendChild(tr)});
valueTable.appendChild(valueBody);valueGrid.appendChild(valueTable);valueSection.appendChild(valueGrid);valuesNote.after(valueSection);
const $=id=>document.getElementById(id);
function refreshChooser(){
 const select=$('student-select');select.replaceChildren();
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Студентті таңдаңыз';select.appendChild(placeholder);
 names.forEach((name,index)=>{
  const option=document.createElement('option');option.value=String(index);option.textContent=name;
  option.disabled=records[index].caseId!==null||Boolean(registeredStudent&&name!==registeredStudent.self);
  if(records[index].caseId!==null)option.textContent+=' · кейс берілген';
  select.appendChild(option)
 });
 $('choose-note').textContent='Кейс берілген: '+records.filter(r=>r.caseId!==null).length+' / 8. Әр студентке бір кездейсоқ кейс.';
 $('choose-go').disabled=true
}
function showChooser(){refreshChooser();$('student-level-note').textContent='Студентті таңдағанда жеке ауызша талап көрінеді; негізгі клиникалық кейс өзгермейді.';chooser.classList.add('open');$('student-select').focus()}
function showJournal(){renderJournal();journal.classList.add('open');$('journal-close').focus()}
function closeChooser(){chooser.classList.remove('open');studentIndex=null}
function closeJournal(){journal.classList.remove('open')}
function note(message){$('grade-status').textContent=message}
function restoreGame(){
 records.forEach((record)=>{
  const item=items.find(x=>x.id===record.caseId);
  if(!item)return;
  drawn.add(item.id);item.unlocked=true;item.button.disabled=false;item.button.classList.add('chosen');
  item.wheelBadge.classList.add('done');item.marked=record.marked.slice();item.puzzleAward=record.puzzleAward;item.score=record.oral??0
 });
 refreshGame()
}
function scoreInput(record,stage){
 const input=document.createElement('input');input.type='number';input.min='0';input.max=String(stage.max);
 input.step='any';input.inputMode='decimal';input.placeholder='—';
 input.value=typeof record.scores[stage.id]==='number'?String(record.scores[stage.id]):'';
 input.setAttribute('aria-label',names[records.indexOf(record)]+' — '+stage.name+' нәтижесі, ең көбі '+stage.max);
 if(stage.id==='detective'){
  input.disabled=true;
  input.title='Ұпайды «Клиникалық детектив» бағалау парағында өзгертіңіз.';
  return input
 }
 if(stage.id==='practical'){
  input.disabled=true;input.title='Чек-парақ /60 және 3D /10 бағаларын негізгі электронды журналға енгізіңіз.';
  return input
 }
 input.onchange=()=>{
  const raw=input.value.trim().replace(',','.');
  if(raw==='')delete record.scores[stage.id];
  else{
   const value=Number(raw);
   if(!Number.isFinite(value)||value<0||value>stage.max){
    note('Ұпай 0 мен '+stage.max+' аралығында болуы керек.');input.value=typeof record.scores[stage.id]==='number'?String(record.scores[stage.id]):'';return
   }
   record.scores[stage.id]=value
  }
  note('Нәтиже журналға сақталды.');save();renderJournal()
 };
 return input
}
function renderJournal(){
 const full=totalWeight();
 const detectiveWeight=stages.find(s=>s.id==='detective')?.weight??0;
 $('weight-note').textContent='Теория 15 · чек-парақ 60 · 3D 10 · детектив 15 = 100 балл. Практикалық баға негізгі журналда 60 + 10 болып енгізіледі.';
 $('weight-note').classList.toggle('warn',full!==100||detectiveWeight===0);
 $('storage-note').textContent=activeLesson?'Бағалар таңдалған сабаққа жіберіледі: '+activeLesson.group+' · '+activeLesson.name:isTeacher?'Бағаны жіберу үшін негізгі журналда сабақты ашыңыз.':'Жаттығу режимі. Оқытушының бағалары негізгі журналда сақталады.';
 const table=$('grade-table'),head=table.querySelector('thead'),body=table.querySelector('tbody');
 head.replaceChildren();body.replaceChildren();
 const header=document.createElement('tr');
 ['Студент','Үй тапсырмасы','Детектив ісі','Ауызша /15',...stages.map(s=>s.name+' /'+fmt(s.weight)),'Жалпы /100'].forEach(label=>{
  const th=document.createElement('th');th.scope='col';th.textContent=label;header.appendChild(th)
 });head.appendChild(header);
 records.forEach((record,index)=>{
  const row=document.createElement('tr');
  const name=document.createElement('td');name.textContent=names[index];row.appendChild(name);
  const caseCell=document.createElement('td');caseCell.className='case-cell';caseCell.textContent=record.caseId?record.caseId+'. '+items.find(i=>i.id===record.caseId)?.label:'—';row.appendChild(caseCell);
  const detectiveCell=document.createElement('td');detectiveCell.className='case-cell';detectiveCell.textContent=record.detectiveCaseId?'Іс '+record.detectiveCaseId:'—';row.appendChild(detectiveCell);
  const oral=document.createElement('td');oral.className='oral-grade';oral.textContent=record.oral===null?'—':record.oral+' / 15';row.appendChild(oral);
  stages.forEach(stage=>{const cell=document.createElement('td');cell.appendChild(scoreInput(record,stage));row.appendChild(cell)});
  const total=document.createElement('td');total.className='total';total.textContent=fmt(calculated(record))+' / 100';
  const qualifier=document.createElement('span');qualifier.className='partial';qualifier.textContent=complete(record)&&full===100?'Қорытынды':'Аралық нәтиже';total.appendChild(qualifier);row.appendChild(total);
  body.appendChild(row)
 });
 renderConfig()
}
function renderConfig(){
 const list=$('grade-config-list');list.replaceChildren();
 stages.forEach((stage,index)=>{
  const row=document.createElement('div');row.className='grade-config-row';
  function field(label,type,value,onchange){
   const wrapper=document.createElement('label');wrapper.textContent=label;
   const input=document.createElement('input');input.type=type;input.value=String(value);input.disabled=true;
   if(type==='number'){input.min=label==='Салмағы /100'?'0':'1';input.max='100';input.step='any'}
   if(stage.id==='detective'&&label==='Платформада /')input.disabled=true;
   input.onchange=()=>onchange(input);wrapper.appendChild(input);row.appendChild(wrapper)
  }
  field('Платформа/кезең атауы','text',stage.name,input=>{
   const value=input.value.trim();if(!value){input.value=stage.name;note('Кезең атауын енгізіңіз.');return}
   stage.name=value.slice(0,65);note('Кезең атауы сақталды.');save();renderJournal()
  });
  field('Салмағы /100','number',stage.weight,input=>{
   const value=Number(input.value);if(input.value===''||!Number.isFinite(value)||value<0||value>100){input.value=stage.weight;note('Салмақ 0–100 аралығында болуы керек.');return}
   stage.weight=value;note('Кезең салмағы жаңартылды.');save();renderJournal()
  });
  field('Платформада /','number',stage.max,input=>{
   const value=Number(input.value);
   if(input.value===''||!Number.isFinite(value)||value<=0||records.some(r=>typeof r.scores[stage.id]==='number'&&r.scores[stage.id]>value)){
    input.value=stage.max;note('Ең жоғары ұпай енгізілген нәтижелерден кем болмауы керек.');return
   }
   stage.max=value;note('Платформаның ең жоғары ұпайы жаңартылды.');save();renderJournal()
  });
  const remove=document.createElement('button');remove.type='button';remove.className='grade-remove';remove.textContent='Өшіру';remove.setAttribute('aria-label',stage.name+' кезеңін өшіру');
  remove.disabled=true;
  remove.onclick=()=>{stages.splice(index,1);note('Кезең өшірілді. Қалған кезеңдер 85 балл болуы керек.');save();renderJournal()};
  row.appendChild(remove);list.appendChild(row)
 })
}
function csvExport(){
 const header=['Студент','Үй тапсырмасы','Детектив ісі','Үй тапсырмасы /15',...stages.map(s=>s.name+' (нәтиже /'+fmt(s.max)+', салмағы '+fmt(s.weight)+')'),'Жалпы /100','Күйі'];
 const rows=records.map((record,index)=>[
  names[index],record.caseId?record.caseId+'. '+items.find(i=>i.id===record.caseId)?.label:'',record.detectiveCaseId||'',record.oral??'',
  ...stages.map(s=>record.scores[s.id]??''),fmt(calculated(record)),complete(record)&&totalWeight()===100?'Қорытынды':'Аралық'
 ]);
 const escape=value=>'"'+String(value).replaceAll('"','""')+'"';
 const csv='\ufeff'+[header,...rows].map(row=>row.map(escape).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='master_klass_100_ball_jurnal.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 note('CSV көшірмесі жүктелді.')
}

const oldLaunch=$('game-launch').onclick;
$('game-launch').onclick=()=>{if(drawn.size<items.length)showChooser()};
$('student-select').onchange=()=>{
 const value=$('student-select').value;$('choose-go').disabled=value==='';
 $('student-level-note').textContent=value===''?'Студентті таңдағанда жеке ауызша талап көрінеді.':levelPrompt(levels[Number(value)])
};
$('choose-close').onclick=closeChooser;
$('choose-journal').onclick=()=>{closeChooser();showJournal()};
$('choose-go').onclick=()=>{
 const value=$('student-select').value;
 if(value===''||records[Number(value)]?.caseId!==null)return;
 studentIndex=Number(value);chooser.classList.remove('open');
 $('wheel-student').textContent='Студент: '+names[studentIndex];oldLaunch()
};
const oldSpin=$('spin').onclick;
$('spin').onclick=()=>{
 if(studentIndex===null)return;
 oldSpin();
 if(!chosen)return;
 records[studentIndex].caseId=chosen.id;
 $('puzzle-student').textContent='Студент: '+names[studentIndex];
 save();renderJournal()
};
const oldWheelClose=$('wheel-close').onclick;
$('wheel-close').onclick=()=>{oldWheelClose();studentIndex=null};
items.forEach(item=>{
 const oldOpen=item.originalOpen;
 item.originalOpen=()=>{
  oldOpen();
  const index=records.findIndex(r=>r.caseId===item.id);
  const record=index<0?null:records[index];
  $('student-chip').textContent=record?'Студент: '+names[index]:'';
  $('oral-status').textContent=record?.oral===null?'Бағасы әлі тіркелмеді.':record?'Журналда: '+record.oral+' / 15':'';
  $('save-oral').disabled=!record;
 }
});
$('checks').addEventListener('change',()=>{$('oral-status').textContent='Бағаны тіркеңіз.'});
$('save-oral').onclick=()=>{
 if(!active)return;
 const index=records.findIndex(r=>r.caseId===active.id);if(index<0)return;
 records[index].oral=active.score;
 records[index].marked=Array.from($('checks').querySelectorAll('input')).map(x=>x.checked);
 records[index].puzzleAward=Boolean(active.puzzleAward);
 save();renderJournal();sendMark(index,0,active.score,$('oral-status'))
};
$('journal-open').onclick=showJournal;
$('journal-open').textContent='Жаттығу ұпайлары';
$('journal-close').onclick=closeJournal;
$('add-stage').disabled=true;
$('add-stage').onclick=()=>{
 stages.push({id:'stage-'+Date.now(),name:'Жаңа платформа',weight:0,max:100});
 note('Жаңа кезең қосылды. Барлық кезеңнің салмағын 100 баллға келтіріңіз.');save();renderJournal()
};
$('export-grades').onclick=csvExport;
const oldReset=$('reset').onclick;
$('reset').onclick=()=>{
 if(!window.confirm('Ойынды қайта бастасаңыз, осы браузердегі ойын күйі ғана өшеді; ортақ журналдағы бағалар сақталады. Жалғастырасыз ба?'))return;
 oldReset();records.forEach((_,i)=>records[i]=emptyRecord());studentIndex=null;
 chooser.classList.remove('open');journal.classList.remove('open');save();renderJournal();window.dispatchEvent(new Event('gradebook-reset'))
};
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&chooser.classList.contains('open'))closeChooser();
 else if(event.key==='Escape'&&journal.classList.contains('open'))closeJournal()
});
window.gradebookAPI={
 detectiveState:()=>names.map((name,index)=>({name,index,caseId:records[index].detectiveCaseId,score:records[index].scores.detective??null,rubric:records[index].detectiveRubric.slice(),checks:records[index].detectiveChecks.slice(),stance:records[index].detectiveStance,decisionAward:records[index].detectiveDecision})),
 detectiveWeight:()=>stages.find(s=>s.id==='detective')?.weight??0,
 acceptDetective:(index,stance)=>{
  if(!Number.isInteger(index)||index<0||index>=names.length||records[index].detectiveCaseId===null||!['Келісемін','Толықтырамын','Келіспеймін'].includes(stance))return false;
  records[index].detectiveStance=stance;save();return true
 },
 assignDetective:(index,caseId)=>{
  if(!Number.isInteger(index)||index<0||index>=names.length||!Number.isInteger(caseId)||caseId<1||caseId>8||records[index].detectiveCaseId!==null||records.some(r=>r.detectiveCaseId===caseId))return false;
  records[index].detectiveCaseId=caseId;save();renderJournal();return true
 },
 scoreDetective:(index,score,stance,checks,decisionAward)=>{
  if(!Number.isInteger(index)||index<0||index>=names.length||records[index].detectiveCaseId===null||!Array.isArray(checks)||checks.length!==12||checks.some(x=>typeof x!=='boolean')||typeof decisionAward!=='boolean'||score!==checks.filter(Boolean).length+(decisionAward?3:0))return false;
  records[index].scores.detective=score;
  records[index].detectiveRubric=Array.from({length:4},(_,i)=>checks.slice(i*3,i*3+3).filter(Boolean).length);
  records[index].detectiveDecision=decisionAward;
  records[index].detectiveChecks=checks.slice();
  records[index].detectiveStance=typeof stance==='string'?stance:null;
  save();renderJournal();sendMark(index,3,score,$('detective-cloud-status'));return true
 }
};
const cloudStatus=document.createElement('p');cloudStatus.id='detective-cloud-status';cloudStatus.setAttribute('role','status');cloudStatus.style.cssText='position:fixed;z-index:10000;bottom:8px;left:12px;color:#0b403e;background:#fff;padding:4px 8px;margin:0;border-radius:5px;pointer-events:none';document.body.append(cloudStatus);
restoreGame();save();renderJournal();
})();
