import {landingArt} from './landing-art.js';
import {staircaseMarkup} from './stairs.js';
import {advanceProgress,routeDistance,facingDirection,walkingVelocity} from './motion.js';
import {questionPlan,icon} from './question-plan.js';
import {landingLayouts,crowdGroupArt,crowdGroupOrder,crowdGroupHeight} from './crowds.js';
import {symbolMarkup,syncSymbols} from './option-symbols.js';
import {initDelivery} from './delivery.js';
// Design Lab only: answers stay in memory, without submission or analytics.
const answers=new Map(),questionRoot=document.querySelector('#questions');
let plan=questionPlan(answers),activeStages=[],disposeWorld=null,previousIds='';
const escapeText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function answerField(question) {
  const {key, options, icons, multi, select, number} = question;
  const label = `aria-labelledby="label-${key}"`;
  const value = answers.get(key);
  if (options) {
    const selected = value || [];
    const buttons = options.map((option, i) => `
      <button type="button" class="word-slip" data-key="${key}" data-value="${i}" aria-pressed="${selected.includes(i)}">
        <span class="slip-icon" aria-hidden="true">${icon(icons[i], true)}</span>
        <span class="slip-label">${option}</span>
      </button>`).join('');
    const help = question.help ? ` aria-describedby="help-${key}"` : '';
    return `<div class="word-slips" role="group" ${label}${help} data-multi="${Boolean(multi)}">${buttons}</div>`;
  }
  const field = `id="field-${key}" data-answer="${key}" ${label}`;
  if (select) {
    const cities = select.map(city => `<option ${value === city ? 'selected' : ''}>${city}</option>`).join('');
    return `<select ${field}><option value="">Şehir seçin</option>${cities}</select>`;
  }
  if (number) return `<input type="number" ${field} min="1" value="${escapeText(value)}" placeholder="TL">`;
  return `<textarea ${field} rows="4" maxlength="3000" placeholder="Kendi kelimelerinle…">${escapeText(value)}</textarea>`;
}

// Opens under a choice question once anything is chosen (question.followUp).
const openedFollowUps=new Set();
const NOTE_WHY='Yol haritanı sana göre hazırlamama yardımcı olur';
// phones: an inviting card that opens the note sheet; once written it shows the note's start
function noteOpener(written){
  const pen='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19ZM14 7l3 3"/></svg>';
  const go='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const excerpt=written.replace(/\s+/g,' ').slice(0,140);   // the card trims it to one line
  return `<span class="note-ico">${pen}</span><span class="note-copy">${written
    ?`<span class="note-title">Notun eklendi</span><span class="note-sub">“${escapeText(excerpt)}” · düzenle</span>`
    :`<span class="note-title">Birkaç cümleyle anlatır mısın?</span><span class="note-sub">Yol haritan sana göre şekillenir · <em>isteğe bağlı</em></span>`}</span><span class="note-go">${go}</span>`;
}
function followUpField(question){
  const f=question.followUp, chosen=answers.get(question.key)||[];
  if(!f||!chosen.length){if(f){openedFollowUps.delete(f.key);answers.delete(f.key);}return '';}
  const enter=!openedFollowUps.has(f.key);openedFollowUps.add(f.key);
  // on phones the field lives in a bottom sheet opened from a small pill (style.css)
  const written=String(answers.get(f.key)||'').trim();
  return `<div class="follow-up${enter?' follow-up-enter':''}">
    <button type="button" class="follow-up-open${written?' has-note':''}" data-sheet-open aria-expanded="false">${noteOpener(written)}</button>
    <div class="follow-up-sheet">
      <label class="follow-up-label" id="label-${f.key}" for="field-${f.key}">${f.title}</label>
      <p class="follow-up-why">${NOTE_WHY}; istersen boş bırakabilirsin.</p>
      <textarea id="field-${f.key}" data-answer="${f.key}" data-writing="true" rows="4" maxlength="3000" placeholder="Kendi kelimelerinle…">${escapeText(answers.get(f.key))}</textarea>
      <button type="button" class="follow-up-done" data-sheet-close>Tamam</button>
    </div>
  </div>`;
}

function questionSection(stage, index) {
  const {question, id} = stage;
  const step = String(index + 1).padStart(2, '0');
  return `<section id="${id}" class="question-section" data-scene="${index+1}">
    <div class="question-sheet">
      <div class="chapter-heading"><span class="chapter-number">${step}</span></div>
      <h2 id="label-${question.key}">${question.title}</h2>${question.help?`<p class="choice-help" id="help-${question.key}">${question.help}</p>`:''}
      <div class="question-block">${answerField(question)}${followUpField(question)}</div>
      <div class="question-actions"><p class="required-note" role="status" aria-live="polite"></p><button class="next-link" data-next="${index+1}">Yola devam et <svg class="button-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button></div>
    </div>
  </section>`;
}

function renderQuestions(anchor){
 const oldTop=anchor?document.getElementById(anchor)?.getBoundingClientRect().top:0;
 plan=questionPlan(answers);for(const s of plan)if(s.when&&!s.when())answers.delete(s.question.key);
 activeStages=plan.filter(s=>!s.when||s.when());
 const markup=activeStages.map(questionSection).join('');
 const ids=activeStages.map(s=>s.id).join(',');if(ids===previousIds){const template=document.createElement('template');template.innerHTML=markup;[...template.content.children].forEach((section,i)=>questionRoot.children[i].innerHTML=section.innerHTML);}else questionRoot.innerHTML=markup;
 document.querySelector('#room').dataset.scene=activeStages.length+1;
 if(anchor&&oldTop!==undefined)window.scrollBy({top:(document.getElementById(anchor)?.getBoundingClientRect().top||0)-oldTop,behavior:'instant'});
 if(ids!==previousIds){disposeWorld?.();previousIds=ids;disposeWorld=mountWorld(activeStages);}
 updateSummary();
}
// Every question needs an answer before the visitor walks on. Trying to pass an open one
// (button, landing click or scrolling past) brings them back to it and the visitor waves.
const isAnswered=s=>{const a=answers.get(s.question.key);return Array.isArray(a)?a.length>0:!!a;};
function firstOpenScene(){const i=activeStages.findIndex(s=>!isAnswered(s));return i<0?Infinity:i+1;}
const sceneSection=n=>document.querySelector(`[data-scene="${n}"]`);
const scrollMode=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
let waveTimer=0,lastNudge=0;
function nudge(scene){
 lastNudge=Date.now();const section=sceneSection(scene);if(!section)return;
 const note=section.querySelector('.required-note');if(note)note.textContent='Devam etmeden önce bir seçenek seçmelisin.';
 if(section.getBoundingClientRect().top>innerHeight*.5||section.getBoundingClientRect().bottom<innerHeight*.3)section.scrollIntoView({behavior:scrollMode()});
 const svg=document.querySelector('#world');svg.classList.remove('waving');void svg.getBoundingClientRect();svg.classList.add('waving');
 clearTimeout(waveTimer);waveTimer=setTimeout(()=>svg.classList.remove('waving'),2600);
}
function goToScene(scene){const open=firstOpenScene();if(scene>open){nudge(open);return;}sceneSection(scene)?.scrollIntoView({behavior:scrollMode()});}
// Scrolling stops at an unanswered question instead of bouncing back. The sections snap
// (scroll-snap in style.css), so the stop is a snap position: the question's own top, or
// lower when the question is taller than the screen, so its button stays reachable.
function scrollLimit(){const open=firstOpenScene(),sec=sceneSection(open);if(open===Infinity||!sec||!sceneSection(open+1))return Infinity;
 const pad=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
 const r=sec.getBoundingClientRect(),top=r.top+scrollY-pad;return Math.max(top,top+r.height-(innerHeight-pad));}
function waveAtLimit(){const open=firstOpenScene();if(Date.now()-lastNudge<2600)return;lastNudge=Date.now();
 const note=sceneSection(open)?.querySelector('.required-note');if(note)note.textContent='Devam etmeden önce bir seçenek seçmelisin.';
 const svg=document.querySelector('#world');svg.classList.remove('waving');void svg.getBoundingClientRect();svg.classList.add('waving');
 clearTimeout(waveTimer);waveTimer=setTimeout(()=>svg.classList.remove('waving'),2600);}
addEventListener('wheel',e=>{if(e.deltaY>0&&scrollY>=scrollLimit()-1){e.preventDefault();waveAtLimit();}},{passive:false});
addEventListener('keydown',e=>{if(['ArrowDown','PageDown','End',' '].includes(e.key)&&!e.target.closest('input,textarea,button,select')&&scrollY>=scrollLimit()-1){e.preventDefault();waveAtLimit();}});
let touchY=0;addEventListener('touchstart',e=>{touchY=e.touches[0].clientY;},{passive:true});
addEventListener('touchmove',e=>{if(touchY-e.touches[0].clientY>0&&scrollY>=scrollLimit()-1){e.preventDefault();waveAtLimit();}},{passive:false});
// anything else that moves the page (scrollbar, a long wheel flick) is held at the limit
addEventListener('scroll',()=>{const limit=scrollLimit();if(scrollY>limit+1){scrollTo({top:limit,behavior:'instant'});waveAtLimit();}},{passive:true});
// Phones: one short swipe moves a whole section. A swipe of 14px or more goes to the next or
// previous section (an open question still stops the visitor). A section taller than the
// screen scrolls normally inside, and pages only from its bottom (onwards) or top (back).
// Fields, dialogs and the note panel keep normal scrolling.
{let start=null,lockUntil=0;
 const snapPad=()=>parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
 const current=()=>{const line=snapPad()+12;let found=null;document.querySelectorAll('[data-scene]').forEach(sec=>{if(sec.getBoundingClientRect().top<=line)found=sec;});return found||sceneSection(0);};
 addEventListener('touchstart',e=>{start=null;
  if(innerWidth>900||e.touches.length>1||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,label,dialog,.bottom-sheet'))return;
  const sec=current(),r=sec.getBoundingClientRect(),pad=snapPad();
  const fits=r.height<=innerHeight-pad+2;
  const down=fits||r.bottom<=innerHeight+2, up=fits||r.top>=pad-2;   // allowed paging directions
  if(!down&&!up)return;
  start={y:e.touches[0].clientY,x:e.touches[0].clientX,scene:Number(sec.dataset.scene),sec,down,up,decided:fits};},{passive:true});
 addEventListener('touchmove',e=>{if(!start)return;
  if(!start.decided){const dy=start.y-e.touches[0].clientY;if(Math.abs(dy)<4)return;
   if(dy>0?!start.down:!start.up){start=null;return;}               // scrolling inside the section
   start.decided=true;}
  if(e.cancelable)e.preventDefault();},{passive:false});
 addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dy=start.y-t.clientY,dx=start.x-t.clientX,from=start.scene,sec=start.sec,start_down=start.down,start_up=start.up;start=null;
  if(Math.abs(dy)<14||Math.abs(dx)>Math.abs(dy)||Date.now()<lockUntil||(dy>0?!start_down:!start_up))return;
  lockUntil=Date.now()+650;
  // half scrolled past (coming back up from the free-scrolling room): first back to its own start
  if(dy<0&&sec.getBoundingClientRect().top<snapPad()-20)sec.scrollIntoView({behavior:scrollMode()});
  else if(dy>0)goToScene(from+1);else sceneSection(from-1)?.scrollIntoView({behavior:scrollMode()});},{passive:true});
 addEventListener('touchcancel',()=>{start=null;},{passive:true});}
// The last section (form, confirmation, footer) is taller than a phone screen. With mandatory
// snapping Safari throws it back to its top after the bounce at the page bottom, so snapping
// is off while the visitor is in it. It comes back only once they are well up into the
// previous section, so the nearest snap point is that section, not the room.
{const root=document.documentElement;
 const freeScroll=()=>{const room=document.querySelector('#room');if(!room)return;
  const pad=parseFloat(getComputedStyle(root).scrollPaddingTop)||0,top=room.getBoundingClientRect().top;
  const prev=room.previousElementSibling?.lastElementChild||sceneSection(Number(room.dataset.scene)-1);
  const back=pad+(prev?.getBoundingClientRect().height||innerHeight)*.6;
  if(top<=pad+24)root.classList.add('free-scroll');else if(top>back)root.classList.remove('free-scroll');};
 addEventListener('scroll',freeScroll,{passive:true});addEventListener('resize',freeScroll);freeScroll();}
let typingTimer=0;
questionRoot.addEventListener('input',e=>{if(e.target.dataset.answer){answers.set(e.target.dataset.answer,e.target.value);updateSummary();}
 if(e.target.dataset.writing){const svg=document.querySelector('#world');svg.classList.add('typing');clearTimeout(typingTimer);typingTimer=setTimeout(()=>svg.classList.remove('typing'),1200);}});
questionRoot.addEventListener('change',e=>{if(e.target.dataset.answer){answers.set(e.target.dataset.answer,e.target.value);updateSummary();}});
// phone bottom sheet for the follow-up note
function closeSheet(box){if(!box?.classList.contains('open'))return;box.classList.remove('open');const b=box.querySelector('[data-sheet-open]'),t=box.querySelector('textarea');b.setAttribute('aria-expanded','false');
 const has=t.value.trim();b.classList.toggle('has-note',!!has);b.innerHTML=noteOpener(has);b.focus({preventScroll:true});}
addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet(document.querySelector('.follow-up.open'));});
questionRoot.addEventListener('click',e=>{
 const opener=e.target.closest('[data-sheet-open]');if(opener){const box=opener.closest('.follow-up');box.classList.add('open');opener.setAttribute('aria-expanded','true');setTimeout(()=>box.querySelector('textarea').focus({preventScroll:true}),260);return;}
 if(e.target.closest('[data-sheet-close]')||e.target.classList?.contains('follow-up')&&e.target.classList.contains('open')){closeSheet(e.target.closest('.follow-up'));return;}
 const next=e.target.closest('[data-next]');if(next){const index=Number(next.dataset.next);if(firstOpenScene()<=index){nudge(index);return;}goToScene(index+1);return;}
 const b=e.target.closest('[data-key]');if(!b)return;
 const q=plan.find(s=>s.question.key===b.dataset.key).question,v=Number(b.dataset.value),old=answers.get(q.key)||[];let values=q.multi?(old.includes(v)?old.filter(x=>x!==v):[...old.filter(x=>x!==q.exclusive),v]):[v];if(v===q.exclusive&&!old.includes(v))values=[v];answers.set(q.key,values);const anchor=b.closest('section').id;renderQuestions(anchor);questionRoot.querySelector(`[data-key="${q.key}"][data-value="${v}"]`)?.focus({preventScroll:true});
});
// Hovering or focusing an option previews its symbol on the landing.
let symbolPreview=null;
const previewSymbol=e=>{const b=e.target.closest?.('.word-slip[data-key]');symbolPreview=b?{key:b.dataset.key,value:Number(b.dataset.value)}:null;syncSymbols(answers,symbolPreview);};
questionRoot.addEventListener('pointerover',previewSymbol);questionRoot.addEventListener('focusin',previewSymbol);
const clearPreview=()=>{symbolPreview=null;syncSymbols(answers);};
questionRoot.addEventListener('pointerleave',clearPreview);questionRoot.addEventListener('focusout',clearPreview);
// The visitor sits at a landing's desk while its question has a choice and they have arrived.
// Scenes mark themselves with data-activity (writing at a desk, reading at a bookcase).
function refreshWriting(){const svg=document.querySelector('#world'),active=new Set();
 for(const el of svg.querySelectorAll('[data-activity]')){if(svg.dataset.stage!==el.dataset.stage||svg.dataset.walking==='true')continue;
  const chosen=answers.get(el.dataset.question)||[];
  // some scenes act per option (therapybridge/doctors stop 1: TUS -> studying, asistanlık -> coat)
  if(el.dataset.optionActivities){const map=JSON.parse(el.dataset.optionActivities);for(const o of chosen)if(map[o])active.add(map[o]);}
  else if(el.dataset.always==='true'||chosen.length)active.add(el.dataset.activity);
  if(el.dataset.joinOption!==undefined&&chosen.includes(Number(el.dataset.joinOption)))active.add('joined');}
 for(const a of ['writing','reading','resting','sitting','cafe','joined','studying'])svg.classList.toggle(a,active.has(a));
 // the coat stays on after stop 1 (doctors: period options 1 and 2 are the asistanlık years)
 svg.classList.toggle('coated',document.documentElement.dataset.variant==='doctors'&&(answers.get('period')||[]).some(o=>o===1||o===2));if(!active.has('writing'))svg.classList.remove('typing');}
function updateSummary(){syncSymbols(answers,symbolPreview);refreshWriting();const root=document.querySelector('#summary');if(!root)return;root.innerHTML='<span class="small-label">YOLCULUĞUNDAN YANINDA KALANLAR</span>';const dl=document.createElement('dl');for(const s of activeStages){const q=s.question,a=answers.get(q.key);if(!a||Array.isArray(a)&&!a.length)continue;const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=q.title;dd.textContent=q.options?a.map(i=>q.options[i]).join(' · '):a;dl.append(dt,dd);
 const f=q.followUp,more=f&&answers.get(f.key);if(more){const fdt=document.createElement('dt'),fdd=document.createElement('dd');fdt.textContent=f.title;fdd.textContent=more;dl.append(fdt,fdd);}}
 if(dl.children.length)root.append(dl);else{const p=document.createElement('p');p.textContent='Seçtiğin cevaplar burada küçük bir not olarak birikecek.';root.append(p);}document.querySelector('#answerCount').textContent=`${answers.size} yanıt`;}
// What the e-mail request sends: each answered question with its answer, as plain text.
function summaryItems(){const items=[];for(const s of activeStages){const q=s.question,a=answers.get(q.key);if(a&&(!Array.isArray(a)||a.length))items.push({question:q.title,answer:q.options?a.map(i=>q.options[i]).join(' · '):String(a)});const f=q.followUp,more=f&&answers.get(f.key);if(more)items.push({question:f.title,answer:more});}return items;}
function mountWorld(stages){
const svg=document.querySelector('#world');svg.innerHTML='<title id="worldTitle">Her soruda ayrı bir durak</title><desc id="worldDesc">Görünür basamakları olan bir yol, aynı ölçekte pastel karakterler ve her soruya ait bir sahne.</desc>';const controller=new AbortController();
const NS='http://www.w3.org/2000/svg';
const el=(tag,attrs={},parent=svg)=>{const node=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));if(tag==='svg')node.setAttribute('style',`width:${attrs.width}px;height:${attrs.height}px;overflow:hidden`);if(parent)parent.append(node);return node;};
const defs=el('defs');
defs.innerHTML=`<filter id="pencil" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="5" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="1.1" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="chalk"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" stitchTiles="stitch" result="noise"/><feComposite in="noise" in2="SourceGraphic" operator="in" result="grain"/><feBlend in="SourceGraphic" in2="grain" mode="soft-light"/></filter><radialGradient id="warmLight"><stop stop-color="#edc786" stop-opacity=".4"/><stop offset="1" stop-color="#edc786" stop-opacity="0"/></radialGradient><linearGradient id="pathFill" x2="1" y2="1"><stop stop-color="#e9d7b9"/><stop offset="1" stop-color="#d9c4a4"/></linearGradient>`;
const art=el('g');
const floorLayer=el('g',{},art),decorLayer=el('g',{},art),crowdLayer=el('g',{},art),roomLayer=el('g',{},art),heroLayer=el('g',{},art);
// Landings zig-zag 360 apart and 245 down, giving the wide, gently sloping flights; the
// entrance sits above the right-hand column so its flight to landing 1 matches the others.
// the last stop keeps the zig-zag, so its flight matches the others
const stops=[[620,185],...stages.map((s,i)=>[i%2?620:260,420+i*245]),[stages.length%2?620:260,420+stages.length*245]];const finalScene=stops.length-1;
function path(d,fill='none',stroke='#8b7c68',width=1.5,parent=decorLayer){return el('path',{d,fill,stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'},parent)}
function text(t,x,y,size=15,parent=decorLayer){const n=el('text',{x,y,'font-family':'Georgia,serif','font-size':size,'font-style':'italic',fill:'#8d7764'},parent);n.textContent=t;return n;}
function platform(x,y,w=200,h=93,index=0){
  const p=[[x,y-h/2],[x+w/2,y],[x,y+h/2],[x-w/2,y]];
  el('ellipse',{cx:x,cy:y+38,rx:w*.6,ry:h*.4,fill:'#8c7252',opacity:'.055'},floorLayer);
  path(`M${x-w/2},${y} L${x},${y+h/2} L${x+w/2},${y} V${y+19} L${x},${y+h/2+19} L${x-w/2},${y+19}Z`,'#d5c3a9','#a8967c',1,floorLayer);
  path(`M${p.map(v=>v.join(',')).join('L')}Z`,['#eadbc4','#e4d6bd','#dce0cc','#e5d3c7','#d9ddcc','#e4d6bd'][index%6],'#a18e73',1.3,floorLayer);
  path(`M${x-w/2+7},${y-1} L${x},${y+h/2-5} L${x+w/2-8},${y-1}`,'none','#faf0db',1.2,floorLayer);
  const color=el('g',{'class':'world-object',opacity:'.12'},decorLayer); color.dataset.stage=index;
  path(`M${x-w/2+5},${y} L${x},${y-h/2+3} L${x+w/2-5},${y} L${x},${y+h/2-3}Z`,['#dbc9a5','#d1a997','#a2b49a','#b7a0aa','#9eaf9c','#bfae91'][index%6],'none',0,color);
}
const landings=stops.map(([x,y],index)=>({
  x,y,width:250,height:118
}));
// Clicking a landing (or anything standing on it) jumps to that stop's question.
const landingAt=(x,y)=>landings.findIndex(l=>{const dx=Math.abs(x-l.x)/(l.width/2),dy=(y-l.y)/(l.height/2);return dx<=1&&dy<=1-dx&&dy>=-(1-dx)-1.6;});
const toWorld=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());};
svg.addEventListener('click',e=>{const {x,y}=toWorld(e),i=landingAt(x,y);if(i>=0)goToScene(i);},{signal:controller.signal});
svg.addEventListener('pointermove',e=>{const {x,y}=toWorld(e);svg.style.cursor=landingAt(x,y)>=0?'pointer':'';},{signal:controller.signal});
landings.forEach((landing,index)=>{
  platform(landing.x,landing.y,landing.width,landing.height,index);
  if(index<finalScene)floorLayer.insertAdjacentHTML('beforeend',staircaseMarkup(landing,landings[index+1]));
});
function plant(x,y,scale=1,parent=decorLayer){const g=el('g',{transform:`translate(${x} ${y}) scale(${scale})`},parent);path('M-14-22 L14-22 L10 3 Q0 10-10 3Z','#c49c80','#8c7665',1.4,g);path('M0-23 Q-3-53 3-82 M0-41 Q-23-50-29-66 M0-54 Q19-66 23-81','none','#748574',1.8,g);for(const [d,c]of[['M-1-44 Q-38-39-29-68 Q-2-71-1-44Z','#8c9f88'],['M1-58 Q34-57 25-87 Q1-83 1-58Z','#9bad90'],['M2-73 Q-13-100 5-112 Q25-93 2-73Z','#aeb994']])path(d,c,'#819078',1,g);}
function tree(x,y,scale=1){const g=el('g',{transform:`translate(${x} ${y}) scale(${scale})`},decorLayer);el('ellipse',{cx:5,cy:0,rx:40,ry:13,fill:'#8e9276',opacity:'.1'},g);path('M0 0 Q4-48-3-105 M1-38 L-25-66 M0-59 L22-87','none','#877b62',3,g);const blobs=[[-27,-84,34,48],[-4,-120,32,46],[22,-99,35,49],[-12,-73,39,33]];for(const [cx,cy,rx,ry]of blobs){el('ellipse',{cx,cy,rx,ry,fill:'#abb49a',stroke:'#87937b','stroke-width':'.8',opacity:'.8'},g);}path('M-30-92 L-14-88 M11-130 L21-120 M-8-61 L6-66','none','#7d8c75',.9,g);}
function visitor(x,y){
 const g=el('g',{transform:`translate(${x} ${y})`,class:'main-person'},heroLayer);
 el('ellipse',{cx:0,cy:1,rx:13,ry:4,fill:'#6f7164',opacity:'.12'},g);
 const facing=el('g',{class:'visitor-facing'},g);
 el('image',{href:new URL('./assets/visitor-idle-pastel.png',import.meta.url).href,x:-34,y:-91,width:68,height:102,class:'idle-pose'},facing);
 // waving pose (visitor-wave.png, 133x200): head top 18 px, feet 177 px -> 81.3 units tall like idle
 el('image',{href:new URL('./assets/visitor-wave.png',import.meta.url).href,x:-34,y:-90.5,width:68,height:102.3,class:'wave-pose'},facing);
 // reading pose: sized so the head matches the idle pose, feet on the same spot
 el('image',{href:new URL('./assets/visitor-reading.png',import.meta.url).href,x:-15.7,y:-85.8,width:31.4,height:85.6,class:'reading-pose'},facing);
 // therapybridge/doctors: once an asistanlık option is chosen the visitor wears the white coat from
 // the coat stand for the rest of the journey. Canva drawings (exported at 1024x1536, saved at 512x768),
 // scaled by the head: the body is 88 units tall (8% over the idle pose's 81.5, whose head is drawn larger)
 if(document.documentElement.dataset.variant==='doctors'){
  el('image',{href:new URL('./assets/visitor-coat.png',import.meta.url).href,x:-35.5,y:-98.1,width:71.5,height:107.2,class:'coat-pose'},facing);
  el('image',{href:new URL('./assets/visitor-coat-wave.png',import.meta.url).href,x:-34.2,y:-95.2,width:68.4,height:102.6,class:'coat-wave'},facing);
  el('image',{href:new URL('./assets/visitor-coat-reading.png',import.meta.url).href,x:-22.8,y:-90.2,width:46.9,height:93,class:'coat-reading'},facing);}
 const crop=el('svg',{x:-43,y:-84,width:86,height:86,viewBox:'0 0 443.5 443.5',overflow:'hidden',class:'walk-pose'},facing);
 el('image',{href:new URL('./assets/walker-pastel.png',import.meta.url).href,width:1774,height:887,class:'base-walk'},crop);
 // doctors: the same walk in the white coat (walker-coat.png, Canva, frames aligned to the original grid)
 if(document.documentElement.dataset.variant==='doctors')el('image',{href:new URL('./assets/walker-coat.png',import.meta.url).href,width:1774,height:887,class:'coat-walk'},crop);
 return g;
}
// A quiet entrance, with a hand-drawn open doorway.
const entrance=el('g',{transform:'translate(625 133)'},decorLayer);
path('M-59 34 V-68 Q-59-124 0-124 Q59-124 59-68 V34 L48 40 V-66 Q48-111 0-111 Q-48-111-48-66 V40Z','#d8bea0','#a28b70',1.2,entrance);
path('M-48 38 V-66 Q-48-111 0-111 Q48-111 48-66 V38Z','#b8b9a4','#9e927c',1,entrance);
path('M-43 34 V-65 Q-43-105 0-105 L-2 9Z','#e6d8c1','#a28b70',1,entrance);
path('M2 8 L44 33 M-2-102 L-3 9','none','#8d816d',1,entrance);
// Trees outside the landings: crayon drawings (assets/symbols/tree-*.png), about 2.3-2.6 m tall.
const treeArt=[['tree-round',112,89/164],['tree-cypress',124,48/182]];
function crayonTree(x,y,i){const [src,h,aspect]=treeArt[i%treeArt.length],w=h*aspect,g=el('g',{class:'crayon-tree'},decorLayer);
 el('ellipse',{cx:x,cy:y+1,rx:w*.42,ry:6,fill:'#8e9276',opacity:'.1'},g);
 el('image',{href:new URL(`./assets/symbols/${src}.png`,import.meta.url).href,x:x-w/2,y:y-h,width:w,height:h},g);}
// the user preferred the earlier drawn trees (tree()); crayonTree() stays available
tree(790,250,.8);tree(138,407,.7);tree(749,663,.83);tree(145,900,.72);tree(755,1129,.74);
// Little resting objects keep the world lived in.
function bench(x,y){const g=el('g',{transform:`translate(${x} ${y})`},decorLayer);path('M-34-13 L18-39 L46-23 L-7 4Z','#bca184','#8e7a63',1,g);path('M-29-9 V12 M-4 5 V23 M41-22 V-1','none','#877b66',3,g);path('M-34-21 L19-47 L19-40 L-34-14Z','#c7ae90','#8e7a63',1,g);}
// the old fixed benches sat behind the landing scenes; no longer placed

const crowdGroups=stages.map(({id},index)=>{
 const [x,y]=stops[index+1],mirror=x>445?-1:1;
 const layout=landingLayouts[id]||landingLayouts.default,art=layout.art||crowdGroupOrder[index%crowdGroupOrder.length];
 const group=el('g',{transform:`translate(${x} ${y})`,'data-crowd':id},crowdLayer);
 if(!layout.group)return {group,members:[],stage:index+1};   // a landing without a crowd (doctors stop 1)
 const h=crowdGroupHeight[art]||88,w=h*crowdGroupArt[art],cy=layout.group[1];
 // everyone's feet stay on the landing: the floor is the diamond |x|/125+|y|/59 <= 1 (landing 250x118),
 // with a 10-unit margin, so at depth cy the group's outer edge may reach this far from the centre
 const reach=Math.min(112,125*(1-Math.abs(cy)/59)-10),cx=mirror*Math.max(-(reach-w/2),Math.min(layout.group[0],reach-w/2));
 el('ellipse',{cx,cy:cy+1,rx:w*.46,ry:5,fill:'#6f7164',opacity:'.12'},group);
 el('image',{href:new URL(`./assets/symbols/${art}.png`,import.meta.url).href,x:cx-w/2,y:cy-h,width:w,height:h,
  ...(mirror<0?{transform:`translate(${2*cx} 0) scale(-1 1)`}:{})},group);
 for(const {art:a,at:[ex,ey],h:eh,aspect,foot}of layout.extras||[]){const ew=eh*aspect,fx=mirror*ex,fy=ey;
  el('ellipse',{cx:fx,cy:fy+1,rx:ew*.4,ry:3.5,fill:'#6f7164',opacity:'.12'},group);
  el('image',{href:new URL(`./assets/symbols/${a}.png`,import.meta.url).href,x:fx-foot*ew,y:fy-eh,width:ew,height:eh,
   ...(mirror<0?{transform:`translate(${2*fx} 0) scale(-1 1)`}:{})},group);}
 return {group,members:[],stage:index+1};
});
// The last stop: an open therapy corner like the other landings, no walls (therapy-wait.png /
// therapy-seated.png, 181x127 px). The therapist waits in the right armchair; on arrival the
// visitor takes the left one. Scale check: the seated therapist spans ~93 px head to floor and
// is drawn at 70 units, the same as the people sitting in the café.
const ROOM={k:.75,floor:[93,100],chair:[55,100],size:[181,127]};
const [roomX,roomY]=stops[finalScene],roomX0=roomX-ROOM.floor[0]*ROOM.k,roomY0=roomY-ROOM.floor[1]*ROOM.k;
const room=el('g',{class:'room-scene','data-stage':'room','data-activity':'sitting','data-always':'true'},roomLayer);
el('ellipse',{cx:roomX,cy:roomY+8,rx:ROOM.size[0]*ROOM.k*.52,ry:ROOM.size[1]*ROOM.k*.17,fill:'#8c7252',opacity:'.08'},room);
for(const [name,src] of [['room-wait','therapy-wait'],['room-seated','therapy-seated']])el('image',{class:name,href:new URL(`./assets/symbols/${src}.png`,import.meta.url).href,x:roomX0,y:roomY0,width:ROOM.size[0]*ROOM.k,height:ROOM.size[1]*ROOM.k},room);
// The entrance: the visitor waits on a bench (bench-sitting.png / bench-empty.png, 139x131 px,
// seated head to floor ~128 px = 59 units) and gets up when the journey starts.
const BENCH={k:.46,feet:[70,128],at:[-55,16],seat:[95,125],size:[139,131]};
const benchX0=stops[0][0]+BENCH.at[0]-BENCH.feet[0]*BENCH.k,benchY0=stops[0][1]+BENCH.at[1]-BENCH.feet[1]*BENCH.k;
const benchScene=el('g',{class:'entrance-bench','data-stage':'start','data-activity':'resting','data-always':'true'},decorLayer);
el('ellipse',{cx:stops[0][0]+BENCH.at[0],cy:stops[0][1]+BENCH.at[1]+1,rx:BENCH.size[0]*BENCH.k*.42,ry:5,fill:'#6f7164',opacity:'.12'},benchScene);
for(const name of ['bench-empty','bench-sitting'])el('image',{class:name,href:new URL(`./assets/symbols/${name}.png`,import.meta.url).href,x:benchX0,y:benchY0,width:BENCH.size[0]*BENCH.k,height:BENCH.size[1]*BENCH.k},benchScene);
const hero=visitor(...stops[0]);
const heroHalo=el('ellipse',{cx:0,cy:1,rx:21,ry:9,fill:'none',stroke:'#ad7474','stroke-width':'.8',opacity:'.5'},null);hero.prepend(heroHalo);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections=[...document.querySelectorAll('[data-scene]')];
const captions=['İlk adımı buraya gelerek attın bile.',...stages.map(s=>s.caption),'Bu kez, yolun devamını birlikte konuşabiliriz.'];
// Mount the individual dioramas once; scroll only changes their visibility.
const topicObjects=stages.map((stage,index)=>{
 const [x,y]=stops[index+1];
 const symbols=symbolMarkup(stage.id,stage.question,x>445?'right':'left');
 const group=el('g',{transform:symbols?`translate(${x} ${y})`:`translate(${x+40} ${y-19}) scale(.96)`,class:'topic-vignette',opacity:0},decorLayer);
 group.innerHTML=symbols??landingArt(stage.id);
 return group;
});
// One crayon plant per landing, standing on that landing's floor; the designs take turns.
// Sizes follow real life against the visitor (about 170 cm = 81.7 units): big plants stand
// on the floor at full height, small ones only ever appear on a side table or plant stand.
// Spots come from landingLayouts (outer frame, mirrored on landings right of the path).
const CM=81.7/170;
const plantArt=[
 ['plant-monstera',110],       // floor: monstera in a big pot
 ['plant-cactus-table',80],    // small cactus on a ~55 cm side table
 ['plant-olive',140],          // floor: young olive tree
 ['plant-snake',90],           // floor: snake plant
 ['plant-fern-stand',115],     // small fern on a ~70 cm plant stand
].map(([src,cm])=>[src,Math.round(cm*CM)]);
const plantGroups=[];
function pottedPlant([x,y],i){const [src,h]=plantArt[i%plantArt.length],g=el('g',{class:'landing-plant'},decorLayer);plantGroups.push({g,stage:i});
 el('ellipse',{cx:x,cy:y+1,rx:h*.24,ry:4,fill:'#6f7164',opacity:'.13'},g);
 el('image',{href:new URL(`./assets/symbols/${src}.png`,import.meta.url).href,x:x-h/2,y:y-h,width:h,height:h,preserveAspectRatio:'xMidYMax meet'},g);}
pottedPlant([stops[0][0]+70,stops[0][1]+10],4);   // fern on its stand, right of the door
stages.forEach(({id},index)=>{const spot=(landingLayouts[id]||landingLayouts.default).plant;if(!spot)return;const [x,y]=stops[index+1],mirror=x>445?-1:1;pottedPlant([x+mirror*spot[0],y+spot[1]],index+1);});
const cameraTargets=[[-5,0,910,1260],...stops.slice(1,-1).map(([x,y])=>[x-240,y-280,480,500]),[stops[finalScene][0]-240,stops[finalScene][1]-260,480,480]];
const route=stops.map((p,i)=>i===0?[benchX0+BENCH.seat[0]*BENCH.k,benchY0+BENCH.seat[1]*BENCH.k]:i===finalScene?[roomX0+ROOM.chair[0]*ROOM.k,roomY0+ROOM.chair[1]*ROOM.k]:p);
const mobile=()=>innerWidth<=900;
let positions=[];
let mobileLandingHeight=285;
function measure(){
 positions=sections.map(sec=>({sec,top:sec.getBoundingClientRect().top+scrollY}));
 const bounds=svg.getBoundingClientRect();
 if(bounds.width)mobileLandingHeight=Math.max(152,Math.min(260,365*bounds.height/bounds.width));
}
measure();const observer=new ResizeObserver(measure);observer.observe(questionRoot);
let scene=0,previousScene=-1,scrollQueued=false,frame=0,lastTime=0,gaitDistance=0,lastWalkFrame=-1,heroProgress=0,heroProgressTarget=0,walkVelocity=0,travelDirection=0,visitorFacing=1,chasing=false;
let heroPos=[...stops[0]],camera=[...cameraTargets[0]],cameraTarget=[...camera];
document.querySelector('.map-nav').innerHTML=[['intro','Başlangıç'],...stages.map(s=>[s.id,s.label]),['room','Onur’un odası']].map(([id,label])=>`<a href="#${id}" aria-label="${label}"><span></span></a>`).join('');document.querySelector('#room').dataset.scene=finalScene;const navigation=[...document.querySelectorAll('.map-nav a')];
// Everything on a landing (people, scene objects, plant) shares one fade: full while the
// visitor is there, see-through once they move on, half-way on the opening overview.
function landingOpacity(stage){return stage===scene?'1':scene===0?'.54':'.22';}
function readScroll(){
 if(controller.signal.aborted)return;scrollQueued=false;const threshold=mobile()?innerHeight*.4:innerHeight*.45;
 let found=sections[0];for(const item of positions)if(item.top-scrollY<=threshold)found=item.sec;
 scene=Number(found.dataset.scene);heroProgressTarget=scene;
 chasing=Math.abs(scene-heroProgress)>1.4;
 if(scene!==previousScene){
  for(const {group,members,stage}of crowdGroups){
   const focus=scene===stage;
   group.style.opacity=landingOpacity(stage);
   if(focus||stage===previousScene){
    for(const {node,partX,partY}of members){
     node.style.transition=reducedMotion?'none':'translate 1.2s cubic-bezier(.2,.65,.3,1)';
     node.style.translate=focus?`${partX}px ${partY}px`:'0px 0px';
    }
   }
  }
  topicObjects.forEach((g,i)=>g.style.opacity=landingOpacity(i+1));plantGroups.forEach(({g,stage})=>g.style.opacity=landingOpacity(stage));roomLayer.style.opacity=scene===finalScene?'1':'.2';
  document.querySelectorAll('.world-object').forEach(n=>n.style.opacity=Number(n.dataset.stage)===scene?'.55':'.15');
  previousScene=scene;svg.dataset.stage=scene===0?'start':scene===finalScene?'room':stages[scene-1].id;refreshWriting();document.querySelector('#sceneCount').textContent=scene===0?'\u00a0':scene===finalScene?`${scene}. durak / ${finalScene}`:`${scene}. durak / ${finalScene}`;document.querySelector('#sceneCaption').textContent=captions[scene];
  navigation.forEach((a,i)=>{a.classList.toggle('active',i===scene);if(i===scene)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});
  document.querySelector('#progressBar').style.width=`${scene/finalScene*100}%`;(document.querySelector('#progressLabel')||{}).textContent=scene===0?'Kendine ayırdığın küçük bir zaman':scene===finalScene?'Yolun devamı senin seçimin':'Kendi hızında devam et';
 }
 if(!frame){lastTime=0;frame=requestAnimationFrame(animate);}
}
function animate(now){
 if(controller.signal.aborted)return;frame=0;const dt=lastTime?Math.min((now-lastTime)/1000,.04):1/60;lastTime=now;
 const old=[...heroPos];
 {const direction=Math.sign(heroProgressTarget-heroProgress);if(direction&&direction!==travelDirection){walkVelocity=0;travelDirection=direction;}const before=walkVelocity;const gap=routeDistance(heroProgress,heroProgressTarget,route);walkVelocity=chasing?Math.min(900,Math.max(165,gap/1.5)):walkingVelocity(walkVelocity,gap,dt);heroProgress=advanceProgress(heroProgress,heroProgressTarget,dt,route,(before+walkVelocity)/2);}
 const leg=Math.min(finalScene-1,Math.floor(heroProgress)),part=Math.min(1,heroProgress-leg);heroPos=route[leg].map((v,i)=>v+(route[leg+1][i]-v)*part);
 const remaining=Math.abs(heroProgressTarget-heroProgress),walking=remaining>.001;
 const distance=Math.hypot(heroPos[0]-old[0],heroPos[1]-old[1]);
 if(walking&&reducedMotion){
  // reduced motion: the camera keeps its size and calmly follows, no zooming out
  cameraTarget=[heroPos[0]-camera[2]/2,heroPos[1]-camera[3]*.62,camera[2],camera[3]];
 }else if(walking){
  const size=mobile()?[460,Math.min(275,mobileLandingHeight*1.25)]:[670,700];
  cameraTarget=[heroPos[0]-size[0]/2,heroPos[1]-(mobile()?size[1]*.62:390),...size];
 }else{
  cameraTarget=[...cameraTargets[scene]];
  if(mobile())cameraTarget=scene===0?[370,28,500,285]:scene===finalScene?[stops[finalScene][0]-182.5,stops[finalScene][1]-mobileLandingHeight*.8,365,mobileLandingHeight]:[route[scene][0]-182.5,route[scene][1]-mobileLandingHeight*.75,365,mobileLandingHeight];
 }
 const ease=1-Math.exp(-dt*3.2);camera=camera.map((v,i)=>v+(cameraTarget[i]-v)*ease);
 camera[0]=Math.min(heroPos[0]-camera[2]*.12,Math.max(heroPos[0]-camera[2]*.88,camera[0]));camera[1]=Math.min(heroPos[1]-camera[3]*.18,Math.max(heroPos[1]-camera[3]*.85,camera[1]));svg.setAttribute('viewBox',camera.join(' '));hero.setAttribute('transform',`translate(${heroPos[0]} ${heroPos[1]}) scale(1)`);
 hero.classList.toggle('walking',walking);if(svg.dataset.walking!==String(walking)){svg.dataset.walking=String(walking);refreshWriting();}gaitDistance+=walking?Math.min(distance,165*dt):0;const gait=Math.floor(gaitDistance/16)%8;if(walking&&gait!==lastWalkFrame){hero.querySelector('.walk-pose').setAttribute('viewBox',`${gait%4*443.5} ${Math.floor(gait/4)*443.5} 443.5 443.5`);lastWalkFrame=gait;}visitorFacing=facingDirection(old,heroPos,visitorFacing);hero.querySelector('.visitor-facing').setAttribute('transform',`scale(${visitorFacing} 1)`);if(!walking)walkVelocity=0;
 
 if(remaining>.0001||camera.slice(2).some((v,i)=>Math.abs(v-cameraTarget[i+2])>.12)||Math.hypot(camera[0]-cameraTarget[0],camera[1]-cameraTarget[1])>.5&&scene!==0)frame=requestAnimationFrame(animate);else{hero.classList.remove('walking');lastTime=0;}
}
addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(readScroll);}},{passive:true,signal:controller.signal});
addEventListener('resize',()=>{measure();readScroll();},{signal:controller.signal});addEventListener('pageshow',readScroll,{signal:controller.signal});addEventListener('load',readScroll,{signal:controller.signal});readScroll();heroProgress=heroProgressTarget;const initial=route[scene];heroPos=[...initial];camera=[...cameraTargets[scene]];return ()=>{controller.abort();observer.disconnect();if(frame)cancelAnimationFrame(frame);};
}
renderQuestions();
initDelivery({answers,summaryItems,onChange:updateSummary});
const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)').matches;const dialog=document.querySelector('#infoDialog');
const content={
 about:['Bu alan hakkında','<p>therapybridge, Uzman Psikolojik Danışman Onur Güzel tarafından, yetişkinlerin ve genç yetişkinlerin terapiye başlarken karşılaştıkları engelleri kaldırmak için gönüllü olarak hayata geçirildi.</p><p>Terapiye başlamak çoğu zaman terapinin kendisinden daha zor geliyor. “Bana iyi gelir mi?”, “Nereden başlayacağım?”, “Ne anlatacağım?” gibi sorular ilk adımı aylarca erteletebiliyor. Bu alan, o ilk adımı biraz daha hafifletmek için hazırlandı.</p><p>Platformun amacı, terapiden önce oluşabilecek soru işaretlerini birlikte cevaplamak ve kişiye özel bir yol haritasıyla nereden başlanabileceğini göstermek.</p><p>Bu alanın ilkeleri:</p><ul class="letter-list"><li><b>Gizlilik:</b> Burada paylaşılan her şey gizli kalır ve 72 saat sonra silinir.</li><li><b>Yargısızlık:</b> Hiçbir soru, hiçbir kaygı küçük ya da yersiz değildir.</li><li><b>Bilimsellik:</b> Hazırlanan yol haritaları ve paylaşılan her şey bilimsel bilgiye ve mesleki etik ilkelere dayanır.</li></ul><p>Bu alan terapinin yerini tutmaz ve teşhis koymaz; yalnızca terapiye giden yolda bir köprü olmak ister. İntihar ya da kendine zarar verme düşüncen varsa veya acil bir durumdaysan lütfen hemen <a href="tel:112">112</a>\'yi ara.</p><p class="letter-close">Eğer bu yazıyı okuyorsan engelleri aşmaya başlamışız demektir. İyi ki buradasın.</p><p class="letter-sign">therapybridge adına,<span>Onur</span></p>'],
 privacy:['Bu yolculuk sana ait.','<p>Cevaplarını yalnızca bir psikolog veya psikolojik danışman okur ve yalnızca sana özel yol haritanı hazırlamak için kullanır. Verilerin Türkiye\'deki sunucularda şifreli tutulur, yurt dışına aktarılmaz ve 72 saat sonra silinir.</p><p>Ayrıntılar: <a href="aydinlatma-metni.html" target="_blank" rel="noopener">Aydınlatma Metni</a> · <a href="acik-riza-metni.html" target="_blank" rel="noopener">Açık Rıza Metni</a></p>'],
 appointment:['Birlikte bir sonraki adım.','<p>Burada Onur Güzel ile görüşme planlayabileceğin alan yer alacak.</p><p>Bu bir tasarım önizlemesi. Henüz randevu oluşturulmuyor ve herhangi bir bilgi gönderilmiyor. Görüşme yöntemi ve takvim, bir sonraki aşamada netleşecek.</p>']
};
document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>{const [title,body]=content[button.dataset.dialog];document.querySelector('#dialogTitle').textContent=title;document.querySelector('#dialogBody').innerHTML=body;dialog.showModal();}));
document.querySelectorAll('.dialog-close,.dialog-done').forEach(b=>b.addEventListener('click',()=>dialog.close()));
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
document.querySelector('.restart').addEventListener('click',()=>document.querySelector('#intro').scrollIntoView({behavior:reducedMotion?'instant':'smooth'}));

// Header: once the page scrolls past it, it slides in from the top and stays fixed
// (body.header-pinned also moves the sticky map down below it, see style.css).
{const header=document.querySelector('.header');let pinned=false;
 const syncHeader=()=>{const on=scrollY>header.offsetHeight+40;if(on===pinned)return;pinned=on;document.body.classList.toggle('header-pinned',on);};
 addEventListener('scroll',syncHeader,{passive:true});syncHeader();}


// Intro on phones: the notes become two pills (bottom sheet) and the research text folds.
{const sheet=document.querySelector('#noteSheet'),titles={'note-free':'Ücretsiz ve gönüllü','note-readers':'Uzman değerlendirmesi','note-science':'Bilimsel kanıt'};
 const openNote=id=>{const ids=id==='all'?['note-free','note-readers','note-science']:[id];
  sheet.querySelector('#noteSheetTitle').textContent=id==='all'?'Bu yolculuk hakkında':titles[id];
  sheet.querySelector('.sheet-text').innerHTML='';for(const n of ids){if(ids.length>1){const h=document.createElement('h3');h.className='sheet-sub';h.textContent=titles[n];sheet.querySelector('.sheet-text').append(h);}const p=document.createElement('p');p.textContent=document.getElementById(n).textContent;sheet.querySelector('.sheet-text').append(p);}
  sheet.showModal();};
 document.querySelectorAll('[data-note]').forEach(b=>b.addEventListener('click',()=>openNote(b.dataset.note)));
 addEventListener('open-note',e=>openNote(e.detail));
 sheet.querySelector('.sheet-done').addEventListener('click',()=>sheet.close());
 sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close();});
 const more=document.querySelector('.read-more'),copy=document.querySelector('.intro-copy.second');
 more?.addEventListener('click',()=>{const open=copy.classList.toggle('expanded');more.setAttribute('aria-expanded',String(open));more.textContent=open?'Daha az göster':'Devamını oku';});}
