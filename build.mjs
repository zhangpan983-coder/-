import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));

const repo = 'https://github.com/zhangpan983-coder/-/tree/zp-collection';
const live = 'https://zp-collection.zhangpan983.chatgpt.site/';
const labels = {all:'全部',roam:'场景漫游',game:'互动游戏',web:'创意网站'};
const works = JSON.parse(readFileSync('projects.json','utf8'));
const ids=new Set(), urls=new Set();
for (const w of works) {
  if (!/^[a-z0-9-]+$/.test(w.id) || ids.has(w.id) || !existsSync('dist/covers/'+w.id+'.jpg')) throw Error('Check ID and cover: '+w.id);
  ids.add(w.id);
  if (!['roam','game','web'].includes(w.category) || !w.title || !w.description || !w.tag || !w.device) throw Error('Incomplete work: '+w.id);
  for(const url of w.extra ? [w.url,w.extra.url] : [w.url]) {
    const dest = new URL(url);
    if (dest.protocol!=='https:' || dest.username || dest.password || urls.has(dest.href)) throw Error('Check URL: '+w.id);
    urls.add(dest.href);
  }
}
const esc = x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const byCat = c=>works.filter(w=>c==='all'||w.category===c);
const filters = Object.entries(labels).map(([c,name])=>
  `<button data-cat="${c}" aria-pressed="${c==='all'}">${c==='all'?'':icon(c)}${name}<small>${byCat(c).length}</small></button>`).join('');
const cards = works.map((w,i)=>{
  const {id,title,category:c,tag,description,device,keywords,url,extra}=w;
  const haystack = [id,title,labels[c],tag,description,device,keywords,extra?.label].join(' ');
  return `
   <article data-id="${id}" data-category="${c}" data-device="${esc(device)}" data-search="${esc(haystack)}">
    <a class="work" href="${esc(url)}" target="_blank" rel="noopener" aria-label="打开${esc(title)}">
     <div class="cover"><img src="covers/${id}.jpg" alt="" ${i<3?'fetchpriority="high"':'loading="lazy"'}></div>
     <div class="caption">
      <h2>${esc(title)}</h2>
      <div class="meta">${icon(c)}${labels[c]}<i></i>${esc(tag)}</div>
      <p>${esc(description)}</p>
     </div>
    </a>
    ${extra?`<a class="extra" href="${esc(extra.url)}" target="_blank" rel="noopener" aria-label="${esc(extra.label)}">原园漫游</a>`:''}
    <button class="peek" aria-label="预览${esc(title)}" aria-haspopup="dialog">${icon('eye')}<span>预览</span></button>
   </article>`
}).join('');
const html=readFileSync('template.html','utf8').replaceAll('{{REPO}}',repo).replaceAll('{{LIVE}}',live).replace('{{FILTERS}}',()=>filters).replace('{{CARDS}}',()=>cards);
writeFileSync('dist/index.html',html);

const lines=[
  '# ZP · 可以玩的作品集','',
  '**[打开互动作品集]('+live+')**　·　'+works.length+' 件作品　·　'+urls.size+' 个体验入口','',
  '选一张封面直接进入作品，也可以在[合集首页]('+live+')按类别筛选、搜索或预览。','',
  Object.keys(labels).slice(1).map(c=>'['+labels[c]+' · '+byCat(c).length+']('+live+'#'+c+')').join('　/　'),''
];
for (const c of Object.keys(labels).slice(1)) {
  lines.push('## '+labels[c],'','| 实景预览 | 作品 | 体验 |','|:---:|:---|:---|');
  for (const w of byCat(c)) {
    const preview = `<a href="${esc(w.url)}"><img src="dist/covers/${w.id}.jpg" width="220" alt="${esc(w.title)}"></a>`;
    const name = `**[${esc(w.title)}](${w.url})**<br>${esc(w.tag)}` + (w.extra?`<br>[${esc(w.extra.label)}](${w.extra.url})`:'');
    lines.push(`| ${preview} | ${name} | ${esc(w.description)}<br><sub>${esc(w.device)}</sub> |`);
  }
  lines.push('');
}
lines.push('## 维护合集','','本分支仅存放目录、预览截图和合集网页。各作品保留独立的发布地址。','','1. 按 [projects.json](projects.json) 中已有条目的格式添加作品。分类用 '+Object.keys(labels).slice(1).map(c=>c+'（'+labels[c]+'）').join('、')+'。','2. 将同名的 JPG 实景截图放入 [dist/covers](dist/covers) 目录，文件名使用作品的 id。','3. 用 Node.js 执行 `node build.mjs`，同步生成目录 README 和网页。打开 [dist/index.html](dist/index.html) 即可本地浏览。线上合集通过 Sites 单独发布。','');
writeFileSync('README.md',lines.join('\n'));
console.log(works.length+' works / '+urls.size+' destinations');
