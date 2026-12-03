const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises"),os=require("node:os"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright");

 // Wait for the correct extension worker and its Chrome APIs, not simply
 // whichever service worker happens to start first in the browser context.
async function inkTrailWorker(context){
 const deadline=Date.now()+30000;
 let lastError;
 while(Date.now()<deadline){
  for(const worker of context.serviceWorkers()){
   if(!/^chrome-extension:\/\/[a-p]{32}\/background\.js$/.test(worker.url()))continue;
   try{
    if(await worker.evaluate(()=>globalThis.chrome?.runtime?.getManifest?.().name==="InkTrail"&&Boolean(chrome.storage?.local&&chrome.scripting&&chrome.tabs)))return worker;
   }catch(e){lastError=e;}
  }
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 throw new Error("InkTrail background worker APIs did not become ready",{cause:lastError});
}

test("Chromium extension loads, picks elements and imports a reading library",{timeout:120000},async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),"inktrail-browser-"));
 const extension=path.join(temp,"extension");
 const server=http.createServer((req,res)=>{res.writeHead(200,{"Content-Type":"text/html"});res.end('<!doctype html><title>Fixture</title><h1 id="series" style="margin-top:100px">Fixture Moon</h1><p id="chapter">Chapter 12.5</p><div style="height:3000px"></div>')});
 let context;
 try{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const origin="http://127.0.0.1:"+server.address().port,url=origin+"/read/fixture";
  await fs.cp(path.join(__dirname,"../extension"),extension,{recursive:true});
  const manifestPath=path.join(extension,"manifest.json"),manifest=JSON.parse(await fs.readFile(manifestPath,"utf8"));
  // Test-only permission for the local fixture; the shipping manifest is unchanged.
  manifest.host_permissions=["http://127.0.0.1/*"];
  await fs.writeFile(manifestPath,JSON.stringify(manifest));
  context=await chromium.launchPersistentContext(path.join(temp,"profile"),{channel:"chromium",headless:true,args:["--disable-extensions-except="+extension,"--load-extension="+extension]});
  const worker=await inkTrailWorker(context);
  const id=new URL(worker.url()).host;
  const page=await context.newPage();await page.goto(url);
  const tabId=await worker.evaluate(async url=>{const tabs=await chrome.tabs.query({});return tabs.find(t=>t.url===url).id},url);
  await worker.evaluate(tabId=>chrome.scripting.executeScript({target:{tabId},files:["picker.js"]}),tabId);
  await page.locator("#series").click();
  await page.locator("#chapter").click();
  await page.getByText("Draft saved. Reopen InkTrail, test and save the rule.").waitFor();
  const draft=await worker.evaluate(async id=>(await chrome.storage.session.get("picker:"+id))["picker:"+id],tabId);
  assert.equal(draft.rule.titleSelector,"#series");assert.equal(draft.rule.chapterSelector,"#chapter");assert.equal(draft.rule.origin,origin);
  const library=await context.newPage();await library.goto("chrome-extension://"+id+"/library.html");
  await library.getByText("Your library is empty.",{exact:false}).waitFor();
  const key=origin+"|fixture moon";
  const backup={version:1,library:{[key]:{key,title:"Fixture Moon",origin,lastChapter:"12.5",updatedAt:1,chapters:{"12.5":{chapter:"12.5",url,progress:45,completed:false,updatedAt:1}}}}};
  library.on("dialog",d=>d.accept());
  await library.locator("#file").setInputFiles({name:"library.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(backup))});
  await library.getByRole("heading",{name:"Fixture Moon",exact:true}).waitFor();
  const continueLink=library.getByRole("link",{name:"Continue Fixture Moon chapter 12.5",exact:true});
  await continueLink.waitFor();
  assert.equal(await continueLink.getAttribute("href"),url);
  await library.getByText("Chapter history",{exact:true}).click();
  await library.getByRole("button",{name:"Mark read",exact:true}).click();
  await library.getByRole("button",{name:"Mark unread",exact:true}).waitFor();
  await continueLink.waitFor({state:"detached"});
  await library.locator("#continueList").getByText("No unfinished active stories to resume.",{exact:true}).waitFor();
  const stored=await worker.evaluate(async key=>(await chrome.storage.local.get("library")).library[key],key);
  assert.equal(stored.chapters["12.5"].completed,true);
  await library.locator('#search').fill('127.0.0.1');
  await library.getByRole('heading',{name:'Fixture Moon',exact:true}).waitFor();
  await library.locator('#search').fill('no matching title');
  await library.getByText('No matching stories.').waitFor();
  await library.locator('#search').fill('');
  await library.locator('#sort').selectOption('unread');
  await library.locator('#search').fill('no matching title');
  await library.getByText('Showing 0 of', {exact:false}).waitFor();
  await library.locator('#resetFilters').click();
  assert.equal(await library.locator('#search').inputValue(),'');
  assert.equal(await library.locator('#sort').inputValue(),'recent');
  assert.equal(await library.locator('#filter').inputValue(),'');
  await library.getByRole('heading',{name:'Fixture Moon',exact:true}).waitFor();
  const aliasKey=origin+"|fixture moon reader";
  await worker.evaluate(async({key,aliasKey})=>{
   const {library}=await chrome.storage.local.get("library");
   library[aliasKey]={...library[key],key:aliasKey,title:"Fixture Moon Reader"};
   await chrome.storage.local.set({library});
  },{key,aliasKey});
  await library.getByText("Review possible duplicates (1)",{exact:true}).click();
  await library.getByRole("button",{name:"Link duplicate sources",exact:true}).click();
  await library.getByText("Review possible duplicates (0)",{exact:true}).waitFor();
  const linked=await worker.evaluate(async({key,aliasKey})=>{
   const {library}=await chrome.storage.local.get("library");return [library[key],library[aliasKey]];
  },{key,aliasKey});
  assert.ok(linked[0].groupId);
  assert.equal(linked[0].groupId,linked[1].groupId);
  assert.equal(linked[0].chapters["12.5"].completed,true);
  assert.equal(linked[1].chapters["12.5"].completed,true);
  const source=library.locator("#list article").filter({has:library.getByRole("heading",{name:"Fixture Moon",exact:true})});
  const details=source.locator("details").filter({has:library.getByText("Chapter history",{exact:true})});
  if(!await details.evaluate(el=>el.open))await details.locator("summary").click();
  await source.getByRole("button",{name:"Mark range unread",exact:true}).click();
  await source.getByRole("button",{name:"Mark read",exact:true}).waitFor();
  const bulk=await worker.evaluate(async({key,aliasKey})=>{
   const {library}=await chrome.storage.local.get("library");return [library[key],library[aliasKey]];
  },{key,aliasKey});
  assert.equal(bulk[0].chapters["12.5"].manualCompletion,false);
  assert.equal(bulk[1].chapters["12.5"].completed,true);
  const chapterSearch=source.getByRole("searchbox",{name:"Find chapter for Fixture Moon",exact:true});
  await chapterSearch.fill("999");
  await source.getByText("No matching chapters.",{exact:true}).waitFor();
  await chapterSearch.fill("12.5");
  await source.getByRole("link",{name:"Chapter 12.5",exact:true}).waitFor();
  const status=source.getByRole("combobox",{name:"Chapter status for Fixture Moon",exact:true});
  await status.selectOption("read");
  await source.getByText("No matching chapters.",{exact:true}).waitFor();
  await status.selectOption("unread");
  await source.getByRole("link",{name:"Chapter 12.5",exact:true}).waitFor();
  await source.getByRole("button",{name:"Reset chapter filters",exact:true}).click();
  assert.equal(await chapterSearch.inputValue(),"");
  assert.equal(await status.inputValue(),"");
  // Background library writes must not destroy pending edits or interrupt typing.
  const correction=source.getByRole("textbox",{name:"Correct chapter 12.5",exact:true});
  await correction.fill("12.75");
  await worker.evaluate(async key=>{
   const {library}=await chrome.storage.local.get("library");
   library[key].chapters["12.5"].readingSeconds=77;
   await chrome.storage.local.set({library});
  },key);
  assert.equal(await correction.inputValue(),"12.75");
  assert.equal(await correction.evaluate(el=>el===document.activeElement),true);
  await source.getByRole("link",{name:"Chapter 12.5",exact:true}).focus();
  await source.getByText("45% progress · 1m active",{exact:true}).waitFor();
  assert.equal(await correction.inputValue(),"12.75");
  await details.locator("summary").click();
  await correction.waitFor({state:"detached"});
  await details.locator("summary").click();
  await correction.waitFor();
  assert.equal(await correction.inputValue(),"12.75");
  await correction.fill("12.5");
  const tags=source.getByRole("textbox",{name:"Tags for Fixture Moon",exact:true});
  await tags.fill("Fantasy, fantasy, Favorites");
  await source.getByRole("button",{name:"Save tags",exact:true}).click();
  await library.getByText("Saved.",{exact:true}).waitFor();
  assert.equal(await tags.inputValue(),"Fantasy, Favorites");
  await library.getByRole("combobox",{name:"Filter tag",exact:true}).selectOption("fantasy");
  assert.equal(await library.locator("#list article").count(),1);
  await library.getByRole("button",{name:"Reset filters",exact:true}).click();
  assert.equal(await library.locator("#list article").count(),2);
  const favorite=source.getByRole("button",{name:"Favorite Fixture Moon",exact:true});
  await favorite.click();
  await library.locator("#list button[aria-label='Favorite Fixture Moon'][aria-pressed='true']").waitFor();
  await library.getByRole("combobox",{name:"Filter favorites",exact:true}).selectOption("favorites");
  assert.equal(await library.locator("#list article").count(),1);
  await library.getByRole("button",{name:"Reset filters",exact:true}).click();
  await library.getByRole("combobox",{name:"Sort stories",exact:true}).selectOption("favorites");
  assert.equal(await library.locator("#list article h2").first().textContent(),"Fixture Moon");
  await favorite.click();
  await library.locator("#list button[aria-label='Favorite Fixture Moon'][aria-pressed='false']").waitFor();
  await library.getByRole("button",{name:"Reset filters",exact:true}).click();
  const alias=library.locator("#list article").filter({has:library.getByRole("heading",{name:"Fixture Moon Reader",exact:true})});
  assert.equal(await alias.locator(".chapter").count(),0,"collapsed history has no chapter rows");
  await alias.getByText("Chapter history",{exact:true}).click();
  await alias.getByRole("link",{name:"Chapter 12.5",exact:true}).waitFor();
  await alias.getByText("Chapter history",{exact:true}).click();
  await alias.locator(".chapter").waitFor({state:"detached"});
  await worker.evaluate(async({origin,key})=>{
   const {library}=await chrome.storage.local.get("library");
   for(let i=1;i<=30;i++){
    const title="Extra "+String(i).padStart(2,"0"),id=origin+"|"+title.toLowerCase(),chapter="1";
    library[id]={key:id,title,origin,lastChapter:chapter,updatedAt:i,chapters:{[chapter]:{chapter,url:origin+"/manga/extra-"+i+"/chapter-1",progress:0,completed:false,updatedAt:i}}};
   }
   await chrome.storage.local.set({library});
  },{origin,key});
  await library.getByText("Showing 32 of 32 sources · 25 on this page",{exact:true}).waitFor();
  assert.equal(await library.locator("#list article").count(),25);
  await library.getByRole("button",{name:"Next sources",exact:true}).click();
  assert.equal(await library.locator("#list article").count(),7);
  await library.locator("#search").fill("Extra 30");
  assert.equal(await library.locator("#list article").count(),1);
  assert.equal(await library.locator("#sourcePage").textContent(),"Page 1 of 1");
  await worker.evaluate(async()=>{
   const today=localDay(Date.now()),yesterday=dayOffset(today,-1),previous=dayOffset(today,-7);
   await chrome.storage.local.set({readingGoal:20,readingActivity:{[today]:{seconds:1800,stories:{}},[yesterday]:{seconds:600,stories:{}},[previous]:{seconds:900,stories:{}}}});
  });
  const analytics=await context.newPage();await analytics.goto("chrome-extension://"+id+"/analytics.html");
  const period=analytics.getByRole("combobox",{name:"Reading trend period",exact:true});
  await analytics.locator("#periodTrend .trend-row").first().waitFor();
  await period.selectOption("7");
  await analytics.locator("#periodComparison").getByText("Previous 7 days: 15m · 25m more",{exact:false}).waitFor();
  assert.equal(await analytics.locator("#periodTrend .trend-row").count(),1);
  assert.equal(await analytics.locator("#periodStats .stat").filter({hasText:"Goal days"}).locator("strong").textContent(),"1 / 7");
  await period.selectOption("90");
  assert.equal(await analytics.locator("#periodTrend .trend-row").count(),13);
 }finally{if(context)await context.close();await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
});

test("nested reader pane tracks and restores its own scroll position",{timeout:120000},async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),"inktrail-nested-"));
 const extension=path.join(temp,"extension");
 const server=http.createServer((req,res)=>{
  res.writeHead(200,{"Content-Type":"text/html"});
  res.end('<!doctype html><title>Fixture Moon Chapter 12</title><style>body{margin:0;overflow:hidden}.reader,aside{height:400px;overflow:auto;width:350px;display:inline-block;vertical-align:top}img{display:block;width:250px;height:700px}</style><main class="reader" tabindex="0"><h1>Fixture Moon</h1><img alt="panel one"><img alt="panel two"><img alt="panel three"></main><aside tabindex="0"><div style="height:3000px">Comments</div></aside>');
 });
 let context;
 try{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const origin="http://127.0.0.1:"+server.address().port,url=origin+"/manga/moon/chapter-12",key=origin+"|fixture moon";
  await fs.cp(path.join(__dirname,"../extension"),extension,{recursive:true});
  const manifestPath=path.join(extension,"manifest.json"),manifest=JSON.parse(await fs.readFile(manifestPath,"utf8"));
  manifest.host_permissions=["http://127.0.0.1/*"];
  await fs.writeFile(manifestPath,JSON.stringify(manifest));
  context=await chromium.launchPersistentContext(path.join(temp,"profile"),{channel:"chromium",headless:true,args:["--disable-extensions-except="+extension,"--load-extension="+extension]});
  const worker=await inkTrailWorker(context);
  await worker.evaluate(async({origin,url,key})=>{
   await chrome.storage.local.set({library:{[key]:{key,title:"Fixture Moon",origin,lastChapter:"12",updatedAt:1,chapters:{"12":{chapter:"12",url,progress:40,completed:false,updatedAt:1,position:{top:600,range:1700}}}}}});
   await chrome.scripting.registerContentScripts([{id:"site-nested-fixture",matches:["http://127.0.0.1/*"],js:["core.js","rules-core.js","content.js"],runAt:"document_idle"}]);
  },{origin,url,key});
  const page=await context.newPage();await page.goto(url);await page.bringToFront();
  await page.locator(".inktrail-resume-prompt").waitFor({timeout:30000});
  await page.locator("aside").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.locator(".inktrail-resume-prompt").waitFor({state:"detached"});
  assert.ok(await page.locator(".reader").evaluate(el=>el.scrollTop)>500);
  assert.equal(await page.evaluate(()=>window.scrollY),0);
  const restored=await page.locator(".reader").evaluate(el=>el.scrollTop);
  await page.locator("aside").hover();await page.mouse.wheel(0,1000);
  await page.waitForTimeout(12000);
  const stored=await worker.evaluate(async key=>(await chrome.storage.local.get("library")).library[key].chapters["12"],key);
  assert.ok(Math.abs(stored.position.top-restored)<5);
  assert.equal(stored.completed,false);
  await page.locator(".reader").hover();await page.mouse.wheel(0,300);
  await page.waitForTimeout(5000);
  const updated=await worker.evaluate(async key=>(await chrome.storage.local.get("library")).library[key].chapters["12"],key);
  assert.ok(updated.position.top>stored.position.top);
 }finally{if(context)await context.close();await new Promise(resolve=>server.close(resolve));await fs.rm(temp,{recursive:true,force:true})}
});
