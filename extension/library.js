const $=id=>document.getElementById(id);
let library={},busy=false,sourcePage=1,refreshPending=false,readGeneration=0;
const drafts=new Map(),groupPages=new Map();
const opened=new Set(),catalogOpened=new Set(),historyViews=new Map(),groupOpened=new Set(),linkOpened=new Set();
const statuses=["reading","completed","paused","planned","dropped"];
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function button(text,fn,cls="secondary"){const b=node("button",text,cls);b.disabled=busy;b.addEventListener("click",fn);return b}
function link(url,text){const a=node("a",text);try{const u=new URL(url);if(["http:","https:"].includes(u.protocol)){a.href=u.href;a.target="_blank";a.rel="noopener noreferrer"}}catch{}return a}
// Drafts are tab-local and keyed by the actual source/field, not display labels.
function draftField(field,key,initial){
 const id=JSON.stringify(key),base=String(initial??"");
 field.dataset.draft=id;
 field.value=drafts.get(id)?.value??base;
 const remember=()=>{
  if(field.value===base)drafts.delete(id);
  else drafts.set(id,{value:field.value,base});
 };
 field.addEventListener("input",remember);field.addEventListener("change",remember);
 return id;
}
function clearDrafts(ids){for(const id of ids)drafts.delete(id)}
function pruneDrafts(){
 const groups=new Set(Object.values(library).map(s=>s.groupId?"group:"+s.groupId:null));
 for(const [id] of drafts){
  const [kind,key,chapter]=JSON.parse(id);
  if(kind==="group"?!groups.has(key):!Object.hasOwn(library,key)||(kind==="chapter"&&!Object.hasOwn(library[key].chapters,chapter)))drafts.delete(id);
 }
}
function editingField(){return document.activeElement?.matches("#list input,#list select,#list button,#groups input,#groups button")===true}
async function load(){
 const generation=++readGeneration;
 const {library:next={}}=await chrome.storage.local.get("library");
 if(generation!==readGeneration)return;
 library=next;
 pruneDrafts();refreshPending=false;render();
}
async function refresh(){
 if(busy||editingField()){refreshPending=true;return}
 const generation=++readGeneration;
 const {library:next={}}=await chrome.storage.local.get("library");
 if(generation!==readGeneration)return;
 // Focus or a save can start while the asynchronous storage read is pending.
 if(busy||editingField()){refreshPending=true;return}
 library=next;pruneDrafts();refreshPending=false;render();
}
document.addEventListener("focusout",()=>{
 if(refreshPending)setTimeout(()=>{if(refreshPending&&!busy&&!editingField())refresh().catch(()=>{})},0);
});
async function send(message,discard=[]){
 if(busy)return;busy=true;$("notice").textContent="Saving…";render();
 try{const r=await chrome.runtime.sendMessage(message);if(!r?.ok)throw Error(r?.error||"Could not save");clearDrafts(discard);await load();$("notice").textContent="Saved."}
 catch(e){$("notice").textContent=e.message}finally{busy=false;render();if(refreshPending&&!editingField())refresh().catch(()=>{})}
}
const edit=(key,op,fields={},discard=[])=>send({type:"libraryEdit",action:{key,op,...fields}},discard);
// Mount expensive sections only while open; remember expansion across refreshes.
function lazyDetails(label,key,state,build){
 const detail=node("details"),body=node("div");
 detail.append(node("summary",label),body);
 detail.open=state.has(key);
 let mounted=false;
 function sync(){
  if(detail.open){
   state.add(key);
   if(!mounted){build(body);mounted=true;}
  }else{
   state.delete(key);body.replaceChildren();mounted=false;
  }
 }
 detail.ontoggle=()=>{if(detail.isConnected)sync()};
 if(detail.open)sync();
 return detail;
}
let duplicateLibrary=null,duplicatePairs=[];
function renderDuplicates(){
 if(duplicateLibrary!==library){duplicatePairs=duplicateSourcePairs(library);duplicateLibrary=library;}
 const pairs=duplicatePairs;
 $("duplicateSummary").textContent="Review possible duplicates ("+pairs.length+(pairs.length===100?"+":"")+")";
 const list=$("duplicateList");list.replaceChildren();
 if(!$("duplicates").open)return;
 if(!pairs.length){list.append(node("p","No matching chapter routes found.","empty"));return;}
 for(const pair of pairs){
  const [a,b]=pair.keys.map(key=>library[key]),card=node("article"),actions=node("div",undefined,"actions");
  card.append(node("h2",a.title+" / "+b.title),node("small",new URL(a.origin).hostname+" · "+pair.shared+" shared chapter"+(pair.shared===1?"":"s")));
  actions.append(link(a.chapters[a.lastChapter].url,"Open "+a.title),link(b.chapters[b.lastChapter].url,"Open "+b.title),
   button("Link duplicate sources",()=>{if(confirm("Link these sources and their existing groups? Both histories are retained and you can unlink them later."))edit(a.key,"link",{target:b.key})}));
  card.append(actions);list.append(card);
 }
}
function renderQueue(groups){
 const list=$("queueList");list.replaceChildren();
 const items=readingQueue(groups);
 if(!items.length){list.append(node("p","No known unread chapters in reading or planned stories.","empty"));return}
 for(const item of items){
  const card=node("div",undefined,"continue-card");
  card.append(node("strong",item.title),node("small",new URL(item.origin).hostname+" · "+item.status+(item.favorite?" · Favorite":"")),link(item.chapter.url,"Open queued chapter "+item.chapter.chapter));
  list.append(card);
 }
}
function renderContinue(groups){
 const list=$("continueList"),items=continueReading(groups);
 list.replaceChildren();
 if(!items.length){list.append(node("p","No unfinished active stories to resume.","empty"));return}
 for(const item of items){
  const card=node("div",undefined,"continue-card"),c=item.chapter;
  card.append(node("strong",item.title),node("small",new URL(item.origin).hostname+" · Chapter "+c.chapter),node("small",progressLabel(c)+" · "+formatReadingTime(c.readingSeconds)+" active"));
  const bar=node("progress");bar.max=100;bar.value=c.progress;bar.setAttribute("aria-label","Resume progress for "+item.title);
  const resume=link(c.url,"Continue chapter "+c.chapter);resume.setAttribute("aria-label","Continue "+item.title+" chapter "+c.chapter);
  card.append(bar,resume);list.append(card);
 }
}
let derivedLibrary=null,derivedGroups=[],derivedCounts=new Map(),derivedSources=[];
function render(){
 renderDuplicates();
 if(derivedLibrary!==library){
  derivedGroups=groupedLibrary(library);derivedCounts=new Map();derivedSources=Object.values(library);
  for(const g of derivedGroups)for(const source of g.sources)derivedCounts.set(source.key,knownUnreadCount(source,g));
  const groups=derivedGroups,all=derivedSources,chapters=groups.flatMap(g=>g.chapters);
  $("stats").replaceChildren(...[["Stories",groups.length],["Sources",all.length],["Favorites",all.filter(s=>s.favorite===true).length],["Unique chapters",chapters.length],["Chapters read",chapters.filter(c=>c.completed).length],["Active reading",formatReadingTime(all.flatMap(s=>Object.values(s.chapters)).reduce((n,c)=>n+(c.readingSeconds||0),0))]].map(([label,count])=>{const n=node("div",undefined,"stat");n.append(node("strong",count),node("span",label));return n}));
  renderContinue(groups);
  renderQueue(groups);
  derivedLibrary=library;
 }
 const sort=$("sort").value,groups=derivedGroups,unread=s=>derivedCounts.get(s.key)||0;
 const compare=(a,b)=>sort==="title"?a.title.localeCompare(b.title):sort==="unread"?unread(b)-unread(a)||b.updatedAt-a.updatedAt:sort==="oldest"?a.updatedAt-b.updatedAt||a.title.localeCompare(b.title):sort==="favorites"?Number(b.favorite===true)-Number(a.favorite===true)||b.updatedAt-a.updatedAt:b.updatedAt-a.updatedAt;
 const all=[...derivedSources].sort(compare);
 const q=$("search").value.trim().toLowerCase(),filter=$("filter").value;
 const website=$("websiteFilter"),selectedWebsite=website.value;
 const sites=[...new Set(all.map(s=>new URL(s.origin).hostname))].sort();
 const defaultSite=node("option","All websites");defaultSite.value="";
 website.replaceChildren(defaultSite);
 for(const site of sites){const option=node("option",site);option.value=site;website.append(option)}
 website.value=sites.includes(selectedWebsite)?selectedWebsite:"";
 const tagSelect=$("tagFilter"),selectedTag=tagSelect.value,tagOptions=new Map();
 for(const s of all)for(const label of s.tags||[])if(!tagOptions.has(label.toLowerCase()))tagOptions.set(label.toLowerCase(),label);
 const tagOption=node("option","All tags");tagOption.value="";tagSelect.replaceChildren(tagOption);
 for(const [value,label] of [...tagOptions].sort((a,b)=>a[1].localeCompare(b[1]))){const o=node("option",label);o.value=value;tagSelect.append(o)}
 tagSelect.value=tagOptions.has(selectedTag)?selectedTag:"";
 const backlogOnly=$("backlogFilter").value==="unread",tag=tagSelect.value,favoriteOnly=$("favoriteFilter").value==="favorites";
 const entries=all.filter(s=>(s.title.toLowerCase().includes(q)||(s.groupTitle||"").toLowerCase().includes(q)||new URL(s.origin).hostname.toLowerCase().includes(q)||(s.tags||[]).some(t=>t.toLowerCase().includes(q)))&&(!filter||(s.status||"reading")===filter)&&(!tag||(s.tags||[]).some(t=>t.toLowerCase()===tag))&&(!favoriteOnly||s.favorite===true)&&(!backlogOnly||unread(s)>0)&&(!website.value||new URL(s.origin).hostname===website.value));
 const page=sourceListPage(entries,sourcePage);sourcePage=page.page;
 const visible=new Set(page.rows.map(s=>s.key));
 $("sourcePrev").disabled=busy||page.page<=1;$("sourceNext").disabled=busy||page.page>=page.pages;
 $("sourcePage").textContent="Page "+page.page+" of "+page.pages;
 $("groups").replaceChildren();
 for(const g of groups.filter(g=>g.sources.length>1&&g.sources.some(s=>visible.has(s.key)))){
  const card=node("article",undefined,"group-card");
  card.append(node("h2",g.title),node("p",g.sources.length+" linked sources · "+g.chapters.length+" unique chapters · "+g.readCount+" read · Highest tracked: "+g.chapters[0]?.chapter),node("small","Aliases: "+g.aliases.join(" / ")));
  const resume=node("div",undefined,"actions");resume.append(link(g.last.url,"Resume last opened chapter "+g.last.chapter));
  for(const s of g.sources)resume.append(link(s.chapters[s.lastChapter].url,new URL(s.origin).hostname+" · "+s.lastChapter));
  const name=node("input");const nameDraft=draftField(name,["group",g.id],g.title);name.maxLength=180;name.disabled=busy;name.setAttribute("aria-label","Linked story name");resume.append(name,button("Rename story",()=>edit(g.sources[0].key,"renameGroup",{title:name.value},[nameDraft])));
  card.append(resume);
  const detail=lazyDetails("Unified chapter history",g.id,groupOpened,body=>{
   let page=groupPages.get(g.id)||1;
   const navigation=node("div",undefined,"actions link-controls"),count=node("small"),rows=node("div");
   const prev=button("Previous unified chapters",()=>{page--;draw()}),next=button("Next unified chapters",()=>{page++;draw()});
   count.setAttribute("role","status");navigation.append(prev,count,next);body.append(navigation,rows);
   function draw(){
    const pages=Math.max(1,Math.ceil(g.chapters.length/50));page=Math.max(1,Math.min(pages,page));groupPages.set(g.id,page);
    prev.disabled=busy||page<=1;next.disabled=busy||page>=pages;count.textContent="Page "+page+" of "+pages;
    rows.replaceChildren();
    for(const c of g.chapters.slice((page-1)*50,page*50)){
     const row=node("div",undefined,"chapter");row.append(node("strong","Chapter "+c.chapter+" · "+(c.completed?"Read":c.progress+"% progress")));
     const links=node("div",undefined,"actions");for(const source of c.links)links.append(link(source.url,new URL(source.origin).hostname+" · "+source.title));row.append(links);rows.append(row);
    }
   }
   draw();
  });
  card.append(detail);$("groups").append(card);
 }
 $("matchCount").textContent=`Showing ${entries.length} of ${all.length} sources · ${page.rows.length} on this page`;
 $("list").replaceChildren();if(!entries.length){$("list").append(node("p",all.length?"No matching stories.":"Your library is empty. Enable tracking on a reading site to begin.","empty"));return}
 for(const s of page.rows){
  const article=node("article"),head=node("div",undefined,"series-head"),info=node("div"),actions=node("div",undefined,"actions");
  info.append(node("h2",s.title),node("small",new URL(s.origin).hostname+" · "+Object.keys(s.chapters).length+" chapters · "+unread(s)+" known unread · Last: "+s.lastChapter));
  const select=node("select");select.setAttribute("aria-label","Status for "+s.title);for(const status of statuses){const o=node("option",status);o.value=status;select.append(o)}select.value=s.status||"reading";select.disabled=busy;select.onchange=()=>edit(s.key,"status",{status:select.value});
  const favorite=button(s.favorite===true?"★ Favorite":"☆ Favorite",()=>edit(s.key,"favorite",{favorite:s.favorite!==true}));
  favorite.setAttribute("aria-label","Favorite "+s.title);favorite.setAttribute("aria-pressed",String(s.favorite===true));
  actions.append(favorite,select,link(s.chapters[s.lastChapter].url,"Resume"),button("Delete series",()=>{if(confirm("Delete this series and its chapter history? Tracking can add it again."))edit(s.key,"deleteSeries")},"danger"));head.append(info,actions);article.append(head);
  const linking=node("div",undefined,"actions link-controls");
  if(s.groupId)linking.append(node("small","Linked to: "+s.groupTitle),button("Unlink source",()=>edit(s.key,"unlink")));
  article.append(linking);
  const tags=node("div",undefined,"actions link-controls"),tagField=node("input");
  const tagDraft=draftField(tagField,["tags",s.key],(s.tags||[]).join(", "));
  tagField.setAttribute("aria-label","Tags for "+s.title);tagField.placeholder="Tags, separated by commas";tagField.maxLength=512;tagField.disabled=busy;
  tags.append(node("small","Tags:"),tagField,button("Save tags",()=>{
   try{const labels=normalizeTags(tagField.value.split(","));edit(s.key,"tags",{tags:labels},[tagDraft])}catch(e){$("notice").textContent=e.message}
  }));
  article.append(tags);
  if(all.some(t=>t.key!==s.key&&!(s.groupId&&t.groupId===s.groupId))){
   article.append(lazyDetails("Link another reading source",s.key,linkOpened,body=>{
    const candidates=all.filter(t=>t.key!==s.key&&!(s.groupId&&t.groupId===s.groupId)).sort((a,b)=>Number(titleIdentity(b.title)===titleIdentity(s.title))-Number(titleIdentity(a.title)===titleIdentity(s.title))||a.title.localeCompare(b.title));
    const controls=node("div",undefined,"actions link-controls"),picker=node("select");picker.setAttribute("aria-label","Link another source to "+s.title);picker.disabled=busy;
    const empty=node("option","Choose another source");empty.value="";picker.append(empty);
    for(const t of candidates){const o=node("option",(titleIdentity(t.title)===titleIdentity(s.title)?"Suggested · ":"")+t.title+" ("+new URL(t.origin).hostname+")");o.value=t.key;picker.append(o)}
    const linkDraft=draftField(picker,["link",s.key],"");if(!picker.value)picker.value="";
    controls.append(picker,button("Link stories",()=>{if(picker.value&&confirm("Link these stories and their existing groups? Original source histories are kept."))edit(s.key,"link",{target:picker.value},[linkDraft])}));
    body.append(controls);
   }));
  }
  const catalog=node("details");catalog.open=catalogOpened.has(s.key);catalog.ontoggle=()=>{if(catalog.open)catalogOpened.add(s.key);else catalogOpened.delete(s.key)};catalog.append(node("summary","External catalog references"));
  catalog.append(node("small","Optional local references. No account sync. Reference chapters do not change tracked progress."));
  for(const [provider,label] of [["anilist","AniList"],["mal","MyAnimeList"]]){
   const ref=s.catalog?.[provider],row=node("div",undefined,"actions link-controls"),id=node("input"),progress=node("input");
   const idDraft=draftField(id,["catalog",s.key,provider,"id"],ref?.id||"");id.placeholder=label+" manga ID or URL";id.setAttribute("aria-label",label+" manga ID or URL for "+s.title);id.maxLength=300;id.disabled=busy;
   const progressDraft=draftField(progress,["catalog",s.key,provider,"progress"],ref?.progress??"");progress.placeholder="Reference chapter";progress.inputMode="decimal";progress.setAttribute("aria-label",label+" reference chapter for "+s.title);progress.maxLength=16;progress.disabled=busy;
   row.append(link(catalogSearch(provider,s.title),"Find on "+label),id,progress,button("Save "+label,()=>edit(s.key,"catalog",{provider,input:id.value,progress:progress.value},[idDraft,progressDraft])));
   if(ref&&catalogUrl(provider,ref.id))row.append(link(catalogUrl(provider,ref.id),"Open "+label),button("Remove "+label,()=>edit(s.key,"catalog",{provider,input:""},[idDraft,progressDraft])));
   catalog.append(row);
  }
  article.append(catalog);
  const details=lazyDetails("Chapter history",s.key,opened,body=>{
  const range=node("div",undefined,"actions link-controls"),from=node("input"),to=node("input");
  const numbers=Object.keys(s.chapters).sort((a,b)=>Number(a)-Number(b));
  const fromDraft=draftField(from,["range",s.key,"from"],numbers[0]),toDraft=draftField(to,["range",s.key,"to"],numbers.at(-1));
  for(const [field,label] of [[from,"First chapter"],[to,"Last chapter"]]){
   field.type="text";field.inputMode="decimal";field.maxLength=32;field.setAttribute("aria-label",label+" for "+s.title);field.disabled=busy;field.style.width="100px";
  }
  function applyRange(completed){
   const start=from.value.trim(),end=to.value.trim();
   try{
    const ids=chapterRangeIds(s.chapters,start,end);
    if(!ids.length)throw Error("No tracked chapters in this range");
    if(confirm("Mark "+ids.length+" tracked chapter(s) of "+s.title+" as "+(completed?"read":"unread")+"? Only this source changes."))edit(s.key,"completeRange",{from:start,to:end,completed});
   }catch(e){$("notice").textContent=e.message}
  }
  range.append(node("small","Mark tracked chapters in range:"),from,to,button("Mark range read",()=>applyRange(true)),button("Mark range unread",()=>applyRange(false)));
  body.append(range);
  const view=historyViews.get(s.key)||{query:"",status:"",sort:"descending",page:1};
  historyViews.set(s.key,view);
  const filters=node("div",undefined,"actions link-controls"),query=node("input"),statusFilter=node("select"),chapterSort=node("select"),navigation=node("div",undefined,"actions link-controls"),rows=node("div"),count=node("small");
  query.type="search";query.placeholder="Find chapter number";query.value=view.query;query.setAttribute("aria-label","Find chapter for "+s.title);
  for(const [control,label,options] of [[statusFilter,"Chapter status",[["","All chapters"],["read","Read"],["unread","Unread"]]],[chapterSort,"Chapter order",[["descending","Newest number first"],["ascending","Oldest number first"],["recent","Recently opened"]]]]){
   control.setAttribute("aria-label",label+" for "+s.title);
   for(const [value,text] of options){const o=node("option",text);o.value=value;control.append(o)}
  }
  statusFilter.value=view.status;chapterSort.value=view.sort;
  const prev=button("Previous chapters",()=>{view.page--;renderRows()}),next=button("Next chapters",()=>{view.page++;renderRows()});
  count.setAttribute("role","status");navigation.append(prev,count,next);
  filters.append(query,statusFilter,chapterSort,button("Reset chapter filters",()=>{view.query=query.value="";view.status=statusFilter.value="";view.sort=chapterSort.value="descending";view.page=1;renderRows()}));
  body.append(filters,navigation,rows);
  query.oninput=()=>{view.query=query.value;view.page=1;renderRows()};
  statusFilter.onchange=()=>{view.status=statusFilter.value;view.page=1;renderRows()};
  chapterSort.onchange=()=>{view.sort=chapterSort.value;view.page=1;renderRows()};
  function renderRows(){
   const result=chapterHistoryPage(s.chapters,view);view.page=result.page;
   prev.disabled=busy||result.page<=1;next.disabled=busy||result.page>=result.pages;
   count.textContent=result.total+" matching chapters · Page "+result.page+" of "+result.pages;
   rows.replaceChildren();
   if(!result.total)rows.append(node("p","No matching chapters.","empty"));
   for(const c of result.rows){
   const row=node("div",undefined,"chapter"),label=node("div"),controls=node("div",undefined,"chapter-actions");label.append(link(c.url,"Chapter "+c.chapter),node("div",(c.completed?"Read":c.progress+"% progress")+" · "+formatReadingTime(c.readingSeconds)+" active"));
   const bar=node("progress");bar.max=100;bar.value=c.progress;bar.setAttribute("aria-label","Chapter progress");label.append(bar);
   controls.append(button(c.completed?"Mark unread":"Mark read",()=>edit(s.key,"complete",{chapter:c.chapter,completed:!c.completed})));
   const field=node("input");field.type="text";field.inputMode="decimal";const correctionDraft=draftField(field,["chapter",s.key,c.chapter],c.chapter);field.setAttribute("aria-label","Correct chapter "+c.chapter);field.disabled=busy;
   controls.append(field,button("Correct",()=>edit(s.key,"correct",{chapter:c.chapter,newChapter:field.value},[correctionDraft])),button("Delete",()=>{if(confirm("Delete chapter "+c.chapter+"? Tracking can add it again."))edit(s.key,"deleteChapter",{chapter:c.chapter})},"danger"));
   row.append(label,controls);rows.append(row);
   }
  }
  renderRows();
  });
  article.append(details);$("list").append(article)
 }
}
$("duplicates").ontoggle=renderDuplicates;
// Keep dashboard visibility for this browser tab without changing library data.
try{
 const saved=sessionStorage.getItem("inktrail-dashboard-open");
 if(saved!==null)$("readingDashboard").open=saved==="true";
}catch{}
$("readingDashboard").ontoggle=()=>{try{sessionStorage.setItem("inktrail-dashboard-open",String($("readingDashboard").open))}catch{}};
function resetSourcePage(){sourcePage=1;render()}
$("search").oninput=resetSourcePage;$("filter").onchange=resetSourcePage;$("tagFilter").onchange=resetSourcePage;$("favoriteFilter").onchange=resetSourcePage;$("sort").onchange=resetSourcePage;$("backlogFilter").onchange=resetSourcePage;$("websiteFilter").onchange=resetSourcePage;
$("sourcePrev").onclick=()=>{sourcePage--;render()};$("sourceNext").onclick=()=>{sourcePage++;render()};
$("resetFilters").onclick=()=>{$("search").value="";$("filter").value="";$("tagFilter").value="";$("favoriteFilter").value="";$("sort").value="recent";$("backlogFilter").value="";$("websiteFilter").value="";resetSourcePage()};
$("export").onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,library},null,2)],{type:"application/json"}));const a=node("a");a.href=url;a.download="inktrail-library.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$("import").onclick=()=>$("file").click();
$("file").onchange=async()=>{const file=$("file").files[0];$("file").value="";if(!file)return;if(file.size>10*1024*1024){$("notice").textContent="Backup exceeds 10 MB.";return}try{const data=JSON.parse(await file.text());if(confirm("Merge this backup into your library? Existing series are retained."))await send({type:"libraryImport",data})}catch(e){$("notice").textContent="Invalid backup: "+e.message}};
chrome.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&changes.library)refresh().catch(()=>{})});
load().catch(e=>$("notice").textContent=e.message);
