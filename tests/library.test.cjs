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
