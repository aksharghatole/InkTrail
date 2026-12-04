const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../extension/content.js"),"utf8");
const {detect,chapterRoute,readerPage,pageProgress,resumeOffset,sessionDelta,mergeEntry}=require("../extension/core.js");
async function fixture(){
 let now=0,tick,host,removed=0;const buttons=[];
 const events={},writes=[];
 const root={scrollHeight:2000,scrollTop:0,append(n){host=n;}};
 const location={href:"https://manga.example.org/manga/moon/chapter-12"};
 const node=()=>({style:{},append(){},attachShadow(){return node()},remove(){removed++}});
 const document={title:"Moon Chapter 12",visibilityState:"visible",hasFocus:()=>true,scrollingElement:root,documentElement:root,querySelectorAll:()=>[],createElement:tag=>{const n=node();if(tag==="button")buttons.push(n);return n},addEventListener(){}};
 const context={document,location,performance:{now:()=>now},innerHeight:1000,window:{scrollTo({top}){root.scrollTop=top}},addEventListener:(name,fn)=>events[name]=fn,setInterval:fn=>tick=fn,detect,chapterRoute,readerPage,pageProgress,resumeOffset,sessionDelta,chrome:{runtime:{sendMessage:async msg=>{
  if(msg.type==="manualLookup")return {ok:true};
  if(msg.type==="resumeLookup")return {ok:true,position:{top:950,range:1000},completed:false};
  if(msg.type==="reading"){writes.push(msg.reading);return {ok:true};}
  throw Error("Unexpected message");
 }}}};
 vm.runInNewContext(source,context);
 await new Promise(resolve=>setImmediate(resolve));
 assert.ok(host,"resume prompt should appear");
 return {writes,root,events,buttons,get host(){return host},get removed(){return removed},async advance(seconds){for(let i=0;i<seconds;i+=2){now+=2000;await tick();}}};
}
test("expired resume prompt records time without replacing the saved position",async()=>{
 const f=await fixture();
 await f.advance(28);
 assert.equal(f.writes.length,0);
 await f.advance(2);
 assert.equal(f.removed,1);
 assert.ok(f.writes.length>0);
 assert.equal(f.writes[0].position,undefined);
 assert.equal(f.writes[0].progress,0);
 assert.equal(f.writes[0].completed,false);
 assert.ok(f.writes[0].seconds>0);
 await f.advance(20);
 assert.ok(f.writes.every(r=>r.position===undefined));
 const initial=mergeEntry(null,{...f.writes[0],position:{top:950,range:1000},progress:95,seconds:0},1);
 const merged=f.writes.reduce((s,r,i)=>mergeEntry(s,r,i+2),initial);
 assert.equal(merged.chapters["12"].position.top,950);
 assert.equal(merged.chapters["12"].progress,95);
 assert.ok(merged.chapters["12"].readingSeconds>0);
});
test("scrolling outside the resume prompt dismisses it and records progress",async()=>{
 const f=await fixture();
 f.events.wheel({isTrusted:true,composedPath:()=>[f.root]});
 f.root.scrollTop=400;
 await f.advance(10);
 assert.equal(f.removed,1);
 assert.equal(f.writes.at(-1).position.top,400);
});
test("untrusted and prompt-internal scrolls do not dismiss the offer",async()=>{
 const f=await fixture();
 f.events.wheel({isTrusted:false,composedPath:()=>[f.root]});
 f.events.wheel({isTrusted:true,composedPath:()=>[f.host]});
 await f.advance(12);
 assert.equal(f.removed,0);
 assert.equal(f.writes.length,0);
});

test("confirming a near-end resume position does not mark the chapter complete",async()=>{
 const f=await fixture();
 f.buttons[0].onclick();await f.advance(36);
 assert.equal(f.writes.at(-1).position.top,950);
 assert.equal(f.writes.at(-1).completed,false);
});

test("programmatic movement after expiry does not overwrite saved position",async()=>{
 const f=await fixture();
 await f.advance(32);
 f.root.scrollTop=800;
 await f.advance(12);
 assert.ok(f.writes.every(r=>r.position===undefined&&r.progress===0&&!r.completed));
});
test("scroll intent without movement keeps the saved resume position",async()=>{
 const f=await fixture();
 f.events.wheel({isTrusted:true,composedPath:()=>[f.root]});
 await f.advance(12);
 assert.equal(f.removed,1);
 assert.ok(f.writes.length>0);
 assert.ok(f.writes.every(r=>r.position===undefined));
});
test("trusted reader movement after expiry releases the saved position",async()=>{
 const f=await fixture();
 await f.advance(32);
 f.events.wheel({isTrusted:true,composedPath:()=>[f.root]});
 f.root.scrollTop=200;
 await f.advance(2);
 assert.equal(f.writes.at(-1).position.top,200);
 assert.equal(f.writes.at(-1).progress,20);
});
test("Start here explicitly replaces the saved position",async()=>{
 const f=await fixture();
 f.buttons[1].onclick();
 await f.advance(12);
 assert.equal(f.writes.at(-1).position.top,0);
 assert.equal(f.writes.at(-1).completed,false);
});
