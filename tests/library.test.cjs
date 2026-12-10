const test=require("node:test");const assert=require("node:assert/strict");const {keyFor,mergeEntry,editLibrary,validateBackup,combineLibraries}=require("../extension/core.js");
const reading={title:"Blue Moon",origin:"https://example.org",url:"https://example.org/manga/blue-moon/chapter-2",chapter:"2",progress:45,completed:false};
const key=keyFor(reading);const seed=()=>({[key]:mergeEntry(null,reading,1)});
test("corrected chapter survives repeated automatic tracking",()=>{const l=editLibrary(seed(),{key,op:"correct",chapter:"2",newChapter:"2.5"},2);const s=mergeEntry(l[key],reading,3);assert.deepEqual(Object.keys(s.chapters),["2.5"]);assert.equal(s.lastChapter,"2.5")});
test("manual completion overrides auto detection",()=>{const l=editLibrary(seed(),{key,op:"complete",chapter:"2",completed:false},2);const s=mergeEntry(l[key],{...reading,completed:true,progress:100},3);assert.equal(s.chapters["2"].completed,false)});
test("chapter correction does not overwrite collision",()=>{const l=seed();l[key]=mergeEntry(l[key],{...reading,chapter:"3"},2);assert.throws(()=>editLibrary(l,{key,op:"correct",chapter:"2",newChapter:"3"},3),/exists/)});
test("last chapter deletion removes empty series",()=>assert.deepEqual(editLibrary(seed(),{key,op:"deleteChapter",chapter:"2"},2),{}));
test("series status persists",()=>{const l=editLibrary(seed(),{key,op:"status",status:"paused"},2);assert.equal(mergeEntry(l[key],reading,3).status,"paused")});
test("backup rejects malicious URL",()=>{const l=seed();l[key].chapters["2"].url="javascript:alert(1)";assert.throws(()=>validateBackup({version:1,library:l}))});
test("backup strips private query parameters",()=>{const l=seed();l[key].chapters["2"].url+="?token=secret";assert.equal(validateBackup({version:1,library:l})[key].chapters["2"].url,reading.url)});
test("merge preserves furthest progress",()=>{const l=seed(),incoming={[key]:mergeEntry(null,{...reading,progress:95,completed:true},2)};assert.equal(combineLibraries(l,incoming)[key].chapters["2"].progress,95)});
test("backup preserves correction and manual status",()=>{let l=editLibrary(seed(),{key,op:"correct",chapter:"2",newChapter:"2.5"},2);l=editLibrary(l,{key,op:"complete",chapter:"2.5",completed:true},3);const s=validateBackup({version:1,library:l})[key];assert.equal(s.corrections[reading.url],"2.5");assert.equal(s.chapters["2.5"].manualCompletion,true)});

test("known chapter with changed title reuses the original source and preserves progress",()=>{
 const {stableReadingSource}=require("../extension/core.js"),l=seed();
 const alias={...reading,title:"Blue Moon Official Reader",progress:80};
 const result=stableReadingSource(l,alias);
 assert.equal(result.key,key);
 assert.equal(result.reading.title,"Blue Moon");
 assert.equal(mergeEntry(l[result.key],result.reading,3).chapters["2"].progress,80);
});
test("source matching is conservative about origin, chapter and ambiguity",()=>{
 const {stableReadingSource}=require("../extension/core.js"),l=seed();
 for(const alias of [
  {...reading,title:"Another",chapter:"3"},
  {...reading,title:"Another",url:reading.url.replace("chapter-2","chapter-3")},
  {...reading,title:"Another",origin:"https://elsewhere.org",url:"https://elsewhere.org/chapter-2"}
 ])assert.equal(stableReadingSource(l,alias).key,keyFor(alias));
 const alias={...reading,title:"Another"},other={...reading,title:"Second"};
 l[keyFor(other)]=mergeEntry(null,other,2);
 assert.equal(stableReadingSource(l,alias).key,keyFor(alias));
 assert.equal(stableReadingSource(l,other).key,keyFor(other));
});
test("pagination and exact chapter corrections retain the known source",()=>{
 const {stableReadingSource}=require("../extension/core.js");
 const l=seed(),alias={...reading,title:"Blue Moon Reader",url:reading.url+"/page/4"};
 assert.equal(stableReadingSource(l,alias).key,key);
 const corrected=editLibrary(l,{key,op:"correct",chapter:"2",newChapter:"2.5"},2);
 const found=stableReadingSource(corrected,{...reading,title:"Blue Moon Reader"});
 assert.equal(found.key,key);
 assert.equal(mergeEntry(corrected[key],found.reading,3).lastChapter,"2.5");
});

test("bulk completion changes only existing chapters inside the inclusive range",()=>{
 const l=seed();
 for(const chapter of ["2.5","4"])l[key]=mergeEntry(l[key],{...reading,chapter,url:reading.url+"/"+chapter,seconds:7},3);
 const before=l[key],result=editLibrary(l,{key,op:"completeRange",from:"2",to:"2.5",completed:true},4)[key];
 assert.equal(result.chapters["2"].manualCompletion,true);
 assert.equal(result.chapters["2.5"].completed,true);
 assert.deepEqual(result.chapters["4"],before.chapters["4"]);
 assert.equal(result.chapters["2.5"].readingSeconds,before.chapters["2.5"].readingSeconds);
 assert.equal(result.lastChapter,before.lastChapter);
 assert.equal(result.updatedAt,before.updatedAt);
 assert.equal(before.chapters["2"].completed,false);
 assert.deepEqual(Object.keys(result.chapters),Object.keys(before.chapters));
});
test("bulk unread persists through automatic tracking and backup",()=>{
 let l=editLibrary(seed(),{key,op:"completeRange",from:"0",to:"9",completed:false},2);
 l[key]=mergeEntry(l[key],{...reading,completed:true,progress:100},3);
 assert.equal(l[key].chapters["2"].completed,false);
 assert.equal(validateBackup({version:1,library:l})[key].chapters["2"].manualCompletion,false);
});
test("bulk range rejects invalid or empty selections and affects only one source",()=>{
 const l=seed(),alias={...reading,title:"Other Moon"},other=keyFor(alias);
 l[other]=mergeEntry(null,alias,1);
 for(const [from,to] of [["3","1"],["","2"],["1e0","3"],["9","10"]])assert.throws(()=>editLibrary(l,{key,op:"completeRange",from,to,completed:true},3));
 assert.throws(()=>editLibrary(l,{key,op:"completeRange",from:"1",to:"3",completed:"yes"},3));
 const linked=editLibrary(l,{key,op:"link",target:other},3);
 const result=editLibrary(linked,{key,op:"completeRange",from:"1",to:"3",completed:true},4);
 assert.deepEqual(result[other],linked[other]);
});

test("chapter history pages sort numerically and clamp pages",()=>{
 const {chapterHistoryPage}=require("../extension/core.js"),chapters={};
 for(let i=1;i<=105;i++)chapters[i]={chapter:String(i),completed:i%2===0,updatedAt:i};
 const first=chapterHistoryPage(chapters);
 assert.equal(first.rows.length,50);assert.equal(first.rows[0].chapter,"105");assert.equal(first.pages,3);
 const last=chapterHistoryPage(chapters,{page:99,sort:"ascending"});
 assert.equal(last.page,3);assert.deepEqual(last.rows.map(c=>c.chapter),["101","102","103","104","105"]);
});
test("history search, decimal chapter numbers and status filters compose",()=>{
 const {chapterHistoryPage}=require("../extension/core.js"),chapters={"2":{chapter:"2",completed:true,updatedAt:3},"2.5":{chapter:"2.5",completed:false,updatedAt:1},"12.5":{chapter:"12.5",completed:true,updatedAt:2}};
 assert.deepEqual(chapterHistoryPage(chapters,{query:"２.５",status:"unread"}).rows.map(c=>c.chapter),["2.5"]);
 assert.deepEqual(chapterHistoryPage(chapters,{sort:"recent"}).rows.map(c=>c.chapter),["2","12.5","2.5"]);
 assert.equal(chapterHistoryPage(chapters,{query:"99",page:9}).page,1);
 assert.equal(chapterHistoryPage(chapters,{query:"99"}).total,0);
});

test("source pagination bounds rendered cards and clamps the last page",()=>{
 const {sourceListPage}=require("../extension/core.js"),entries=Array.from({length:53},(_,i)=>i);
 assert.equal(sourceListPage(entries).rows.length,25);
 assert.deepEqual(sourceListPage(entries,2).rows,entries.slice(25,50));
 assert.deepEqual(sourceListPage(entries,99),{rows:[50,51,52],total:53,pages:3,page:3});
 assert.deepEqual(sourceListPage([],2),{rows:[],total:0,pages:1,page:1});
});

test("custom tags normalize and survive automatic tracking and backup",()=>{
 const {normalizeTags}=require("../extension/core.js");
 assert.deepEqual(normalizeTags(["  Fantasy ","fantasy","ＳＦ","Slow   Burn",""]),["Fantasy","SF","Slow Burn"]);
 const l=editLibrary(seed(),{key,op:"tags",tags:["Fantasy","Favorites"]},2);
 assert.deepEqual(mergeEntry(l[key],reading,3).tags,["Fantasy","Favorites"]);
 assert.deepEqual(validateBackup({version:1,library:l})[key].tags,["Fantasy","Favorites"]);
 assert.equal(l[key].updatedAt,1);
 assert.deepEqual(l[key].chapters,seed()[key].chapters);
});
test("tag import preserves explicit local labels and intentional clears",()=>{
 const tagged=editLibrary(seed(),{key,op:"tags",tags:["Imported"]},2);
 assert.deepEqual(combineLibraries(seed(),tagged)[key].tags,["Imported"]);
 const local=editLibrary(seed(),{key,op:"tags",tags:["Local"]},3);
 assert.deepEqual(combineLibraries(local,tagged)[key].tags,["Local"]);
 const cleared=editLibrary(local,{key,op:"tags",tags:[]},4);
 assert.deepEqual(combineLibraries(cleared,tagged)[key].tags,[]);
 assert.equal(Object.hasOwn(validateBackup({version:1,library:seed()})[key],"tags"),false);
});
test("invalid or oversized tags are rejected",()=>{
 const {normalizeTags}=require("../extension/core.js");
 for(const value of ["tag",[null],["x".repeat(33)],["a,b"],["a\u0000b"],Array.from({length:13},(_,i)=>"tag"+i)])assert.throws(()=>normalizeTags(value));
 const l=seed();l[key].tags=["x".repeat(33)];
 assert.throws(()=>validateBackup({version:1,library:l}),/Tags/);
});

test("favorites are explicit source-local preferences, not reading events",()=>{
 const l=seed(),other={...reading,title:"Another Moon"},otherKey=keyFor(other);
 l[otherKey]=mergeEntry(null,other,2);
 const linked=editLibrary(l,{key,op:"link",target:otherKey},3);
 const result=editLibrary(linked,{key,op:"favorite",favorite:true},4);
 assert.equal(result[key].favorite,true);
 assert.equal(result[key].updatedAt,linked[key].updatedAt);
 assert.deepEqual(result[key].chapters,linked[key].chapters);
 assert.deepEqual(result[otherKey],linked[otherKey]);
 assert.equal(mergeEntry(result[key],reading,5).favorite,true);
 assert.equal(validateBackup({version:1,library:result})[key].favorite,true);
});
test("backup merge retains local favorite removal and imports new preferences",()=>{
 const marked=editLibrary(seed(),{key,op:"favorite",favorite:true},2);
 const cleared=editLibrary(marked,{key,op:"favorite",favorite:false},3);
 assert.equal(combineLibraries(seed(),marked)[key].favorite,true);
 assert.equal(combineLibraries(cleared,marked)[key].favorite,false);
 assert.equal(Object.hasOwn(validateBackup({version:1,library:seed()})[key],"favorite"),false);
 assert.throws(()=>editLibrary(seed(),{key,op:"favorite",favorite:"true"},3),/favorite/);
 const bad=seed();bad[key].favorite=1;
 assert.throws(()=>validateBackup({version:1,library:bad}),/favorite/);
});

test("continue reading uses recent unfinished chapters from active sources only",()=>{
 const {continueReading,groupedLibrary}=require("../extension/core.js");
 const l=seed();
 const add=(title,fields,time,status)=>{const r={...reading,title,...fields},k=keyFor(r);l[k]={...mergeEntry(null,r,time),status};return k};
 const recent=add("Recent",{chapter:"3",url:reading.origin+"/recent/chapter-3"},9,"reading");
 add("Paused",{progress:80},10,"paused");
 add("Planned",{progress:80},11,"planned");
 add("Done",{completed:true,progress:100},12,"reading");
 add("Untouched",{progress:0},13,"reading");
 add("Timed",{progress:0,seconds:10},8,"reading");
 const rows=continueReading(groupedLibrary(l));
 assert.deepEqual(rows.map(r=>r.title),["Recent","Timed","Blue Moon"]);
 assert.equal(rows[0].key,recent);
 assert.equal(rows[0].chapter.chapter,"3");
});
test("continue reading deduplicates linked sources and respects unified completion",()=>{
 const {continueReading,groupedLibrary}=require("../extension/core.js");
 const alias={...reading,title:"Blue Moon Reader"},other=keyFor(alias);
 const l={...seed(),[other]:mergeEntry(null,alias,5)};
 const linked=editLibrary(l,{key,op:"link",target:other},6);
 const rows=continueReading(groupedLibrary(linked));
 assert.equal(rows.length,1);assert.equal(rows[0].key,other);
 const done=editLibrary(linked,{key,op:"complete",chapter:"2",completed:true},7);
 assert.deepEqual(continueReading(groupedLibrary(done)),[]);
});
test("continue reading caps results and avoids stale earlier chapters after finishing latest",()=>{
 const {continueReading,groupedLibrary}=require("../extension/core.js");
 const l=seed();
 l[key]=mergeEntry(l[key],{...reading,chapter:"3",url:reading.origin+"/chapter-3",progress:100,completed:true},2);
 for(let i=0;i<10;i++){
  const r={...reading,title:"Story "+i},k=keyFor(r);l[k]=mergeEntry(null,r,i+10);
 }
 const rows=continueReading(groupedLibrary(l));
 assert.equal(rows.length,8);assert.equal(rows[0].title,"Story 9");
 assert.ok(rows.every(r=>r.title!=="Blue Moon"));
});

test("known unread counts exclude chapters completed on linked sources",()=>{
 const {knownUnreadCount,groupedLibrary}=require("../extension/core.js");
 const alias={...reading,title:"Other Moon",completed:true},other=keyFor(alias);
 const l=seed();l[other]=mergeEntry(null,alias,2);
 l[key]=mergeEntry(l[key],{...reading,chapter:"3",url:reading.url.replace("chapter-2","chapter-3")},3);
 const linked=editLibrary(l,{key,op:"link",target:other},4);
 const group=groupedLibrary(linked)[0];
 assert.equal(knownUnreadCount(linked[key],group),1);
 assert.equal(knownUnreadCount(linked[other],group),0);
});

test("reading queue chooses lowest known unread chapter and excludes paused stories and linked completions",()=>{
 const {readingQueue,groupedLibrary}=require("../extension/core.js");
 const l=seed();
 l[key]=mergeEntry(l[key],{...reading,chapter:"3",url:reading.url.replace("chapter-2","chapter-3")},3);
 const alias={...reading,title:"Alias",completed:true},other=keyFor(alias);
 l[other]=mergeEntry(null,alias,4);
 const paused={...reading,title:"Paused"},pk=keyFor(paused);
 l[pk]={...mergeEntry(null,paused,1),status:"paused"};
 const linked=editLibrary(l,{key,op:"link",target:other},5);
 const rows=readingQueue(groupedLibrary(linked));
 assert.equal(rows.length,1);assert.equal(rows[0].chapter.chapter,"3");
});
