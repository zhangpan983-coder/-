const $ = q => document.querySelector(q);
const gallery = $('.gallery'), cards = [...gallery.children];
const filters = [...document.querySelectorAll('[data-cat]')];
const modes = [...document.querySelectorAll('[data-mode]')];
const search = $('input'), dialog = $('dialog'), stage = $('.stage');
const normalize = t => t.normalize('NFKC').toLowerCase().replace(/[·.\s，、-]/g,'');
const index = cards.map(c=>normalize(c.dataset.search));
let visible=[], last;
function update() {
  const active = filters.find(b=>'#'+b.dataset.cat===location.hash) || filters[0];
  const key=active.dataset.cat, query = normalize(search.value);
  filters.forEach(b=>b.setAttribute('aria-pressed',b===active));
  visible = cards.filter((c,i)=>{
    c.hidden = (key!=='all' && c.dataset.category!==key) || !index[i].includes(query);
    return !c.hidden;
  });
  filters.forEach(b=>{
    const count=cards.filter((c,i)=>(b.dataset.cat==='all'||b.dataset.cat===c.dataset.category)&&index[i].includes(query)).length;
    b.querySelector('small').textContent=count;
  });
  $('#count').textContent='显示 '+visible.length+' 件作品';
  $('.empty').hidden=!!visible.length;
  $('#random').disabled=!visible.length;
}
function choose(cat) {
  if (location.hash!=='#'+cat) history.pushState(null,'','#'+cat);
  update();
}
filters.forEach(b=>b.onclick=()=>choose(b.dataset.cat));
window.addEventListener('hashchange',()=>{search.value='';update()});
window.addEventListener('pageshow',update);
search.addEventListener('input',update);
$('#reset').onclick=()=>{search.value='';choose('all');search.focus()};
document.addEventListener('keydown',e=>{
  if (e.key==='/' && !dialog.open && e.target!==search && !e.altKey && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();search.focus();search.select();
  }
});
function setMode(mode) {
  gallery.classList.toggle('list',mode==='list');
  modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
}
modes.forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('#random').onclick=()=>{
  const pool=visible.length>1?visible.filter(c=>c!==last):visible;
  last=pool[Math.floor(Math.random()*pool.length)];
  last?.querySelector('.work').click();
};
function preview(card){
  const work=card.querySelector('.work'), extra=card.querySelector('.extra');
  const title=card.querySelector('h2').textContent;
  $('#dialog-title').textContent=title;
  $('#device').textContent=card.dataset.device;
  $('#open').href=work.href;
  $('#other').hidden=!extra;
  if (extra) {$('#other').textContent=extra.textContent;$('#other').href=extra.href}
  const loading=document.createElement('span');
  loading.textContent='正在加载'+title+'…';
  const frame=document.createElement('iframe');
  frame.title=title+' · 实时预览';
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-pointer-lock');
  frame.setAttribute('allow','fullscreen');
  frame.referrerPolicy='no-referrer';
  frame.onload=()=>{loading.remove();frame.classList.add('loaded')};
  frame.src=work.href;
  stage.replaceChildren(loading,frame);
  dialog.showModal();
  document.documentElement.classList.add('previewing');
}
gallery.addEventListener('click',event=>{
  const btn=event.target.closest('.peek');
  if(btn)preview(btn.closest('article'));
});
$('#close-dialog').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{
  stage.replaceChildren();
  document.documentElement.classList.remove('previewing');
});
update();

const badges = $('#medals'), large = $('.stage-coin video'), toggle = $('#toggle-motion');
const samples=[...badges.querySelectorAll('[data-badge]')];
const shelf=[...document.querySelectorAll('.shelf video')];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing=!reduce, lastHash='', selected=0;
function prepare(video){
  if(video.hasAttribute('src'))return;
  video.muted=true;
  video.preload='auto';
  video.src=video.dataset.src;
}
function playVideo(video,enabled){
  if(enabled) video.play().catch(()=>{});
  else video.pause();
}
for(const v of [...shelf,large]){
  v.addEventListener('loadeddata',()=>v.classList.add('ready'));
  v.addEventListener('error',()=>v.classList.remove('ready'));
}
function shelfMotion(){
  shelf.forEach(video=>playVideo(video,!reduce&&!document.hidden&&!badges.open&&!dialog.open));
}
shelf.forEach(prepare);
shelfMotion();
document.addEventListener('visibilitychange',shelfMotion);
dialog.addEventListener('close',shelfMotion);
dialog.addEventListener('toggle',shelfMotion);
function toggleMovie(){
  playVideo(large,playing && badges.open);
  toggle.textContent=playing?'暂停':'播放';
}
function showBadge(idx){
  selected=(idx+samples.length)%samples.length;
  const button=samples[selected];
  if(!badges.open){
    lastHash=/^#badge-/.test(location.hash)?'':location.hash;
    badges.showModal();
    shelfMotion();
    document.documentElement.classList.add('previewing');
  }
  samples.forEach(b=>b.setAttribute('aria-pressed',b===button));
  $('.medal-name').textContent=button.title;
  large.muted=true;
  large.preload='auto';
  large.classList.remove('ready');
  $('.stage-coin img').src=button.querySelector('img').src;
  large.src='badges/'+button.dataset.badge+'.mp4';
  toggleMovie();
}
function handleBadge(){
  const i=samples.findIndex(b=>'#badge-'+b.dataset.badge===location.hash);
  if(i>=0)showBadge(i);
  else if(badges.open)badges.close();
}
$('.shelf').onclick=()=>showBadge(selected);
samples.forEach((b,i)=>b.onclick=()=>showBadge(i));
toggle.onclick=()=>{playing=!playing;toggleMovie()};
$('#dismiss').onclick=()=>badges.close();
badges.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();showBadge(selected+(e.key==='ArrowLeft'?-1:1));
    samples[selected].focus();
  }
});
badges.addEventListener('click',e=>{if(e.target===badges)badges.close()});
badges.addEventListener('close',()=>{
  large.pause();shelfMotion();
  if(/^#badge-/.test(location.hash))history.replaceState(null,'',location.pathname+location.search+lastHash);
  document.documentElement.classList.remove('previewing');
});
window.addEventListener('hashchange',handleBadge);
handleBadge();
