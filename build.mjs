import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));

const repo = 'https://github.com/zhangpan983-coder/-/tree/zp-collection';
const archive = 'https://github.com/zhangpan983-coder/-/archive/refs/heads/zp-collection.zip';
const labels = {all:'全部',roam:'场景漫游',game:'互动游戏',web:'创意网站'};
const works = JSON.parse(readFileSync('projects.json','utf8'));
const cover = id => 'covers/'+id+(existsSync('dist/covers/'+id+'.png')?'.png':'.jpg');
const ids=new Set(), urls=new Set();
for (const w of works) {
  if (!/^[a-z0-9-]+$/.test(w.id) || ids.has(w.id) || !existsSync('dist/'+cover(w.id))) throw Error('Check ID and cover: '+w.id);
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
     <div class="cover"><img src="${cover(id)}" alt="" ${i<3?'fetchpriority="high"':'loading="lazy"'}></div>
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
const badges = ["草莓粉汽水玻璃","霜感蓝光","酸铬银","霓虹粉黑曜","液态玻璃","冰蓝珍珠","霓虹街机","霓虹绿","彩虹光环"];
const badgeID = i=>String(i+1).padStart(2,'0');
const thumb = i=>`<span class="coin"><img src="icons/${badgeID(i)}.png" alt=""><video muted loop playsinline preload="none" data-src="badges/${badgeID(i)}.mp4" aria-hidden="true"></video></span>`;
const choices=badges.map((name,i)=>`<button type="button" data-badge="${badgeID(i)}" aria-label="${name}" title="${name}" aria-pressed="false"><img src="icons/${badgeID(i)}.png" alt=""></button>`).join('');
const html=readFileSync('template.html','utf8').replaceAll('{{REPO}}',repo).replace('{{FILTERS}}',()=>filters).replace('{{CARDS}}',()=>cards).replace('{{COINS}}',[0,2,1].map(thumb).join('')).replace('{{CHOICES}}',choices);
writeFileSync('dist/index.html',html);

const lines=[
  '<a name="catalog"></a>','',
  '<div align="center">','',
  '<a href="dist/badges/avatar.png"><img src="dist/icons/profile.png" width="94" alt="ZP 流银头像"></a>','',
  '# ZP　·　可以玩的作品集','',
  '**[下载作品集 ZIP]('+archive+')**　　'+works.length+' 件作品　/　'+urls.size+' 个体验入口','',
  '从羊村出发，在江南造一座园子，或骑着岩羊冲下雪坡。','',
  Object.keys(labels).slice(1).map(c=>'**['+labels[c]+' · '+byCat(c).length+'](#'+c+')**').join('　　'),'',
  badges.map((name,i)=>`<a href="dist/badges/${badgeID(i)}.mp4"><img src="dist/icons/${badgeID(i)}.png" width="56" alt="${name}" title="${name}"></a>`).join(' '),'',
  '<sub>点击圆徽看动态材质，点击封面直接进入作品。</sub>','',
  '<sub>完整解压 ZIP 后，双击 <code>dist/index.html</code> 即可离线浏览合集。打开具体网站或游戏需要联网。</sub>','',
  '</div>',''
];
const rows = (items,cols)=>{
  lines.push('<table>','<tr>');
  items.forEach((w,i)=>{
    if(i && i%cols===0)lines.push('</tr>','<tr>');
    const url=esc(w.url),title=esc(w.title);
    lines.push(`<td width="${Math.floor(100/cols)}%" valign="top">`,
      `<a href="${url}"><img src="dist/${cover(w.id)}" width="100%" alt="${title}"></a>`,
      `<p><strong><a href="${url}">${title}</a></strong>　<sub>${esc(w.tag)}</sub></p>`,
      `<p>${esc(w.description)}</p>`,
      '<sub>'+esc(w.device)+(w.extra?`　<a href="${esc(w.extra.url)}">${esc(w.extra.label)}</a>`:'')+'</sub>','</td>');
  });
  lines.push('</tr>','</table>','');
};
for (const c of Object.keys(labels).slice(1)){
  const group=byCat(c);
  lines.push('<a name="'+c+'"></a>','','## '+labels[c]+'　·　'+group.length,'');
  if(group.length===5){rows(group.slice(0,3),3);rows(group.slice(3),2)}
  else rows(group,group.length===4?2:3);
}
lines.push('---','','<details>','<summary>作品清单与更新方式</summary>','',
  '本仓库收录作品目录、实景预览和 ZP 圆徽。各作品沿用原有体验链接。','',
  '1. 在 [projects.json](projects.json) 中添加条目。分类使用 '+Object.keys(labels).slice(1).map(c=>c+'（'+labels[c]+'）').join('、')+'。',
  '2. 将同名 JPG 或 PNG 封面放入 [dist/covers](dist/covers)，文件名使用作品的 id。',
  '3. 运行 `node build.mjs`，同步生成 README 和 [离线浏览页](dist/index.html)。','',
  '</details>','',
  '<p align="center"><sub>ZP PLAYGROUND　·　<a href="#catalog">返回目录</a></sub></p>','');
writeFileSync('README.md',lines.join('\n'));
console.log(works.length+' works / '+urls.size+' destinations');
