const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../extension/content.js"),"utf8");
const core=require("../extension/core.js");
function pane(top=0,range=1600){
 return {nodeType:1,clientHeight:400,scrollHeight:400+range,scrollTop:top,closest:()=>null,contains:()=>false,querySelectorAll:()=>[{},{}],scrollTo({top}){this.scrollTop=top}};
}
async function fixture(initial=[pane(200)]){
 let now=0,tick,candidates=initial,title="Moon Chapter 12",focused=true;
 const writes=[],events={};
 const root={scrollHeight:3000,scrollTop:0,append(){}};
 const location={href:"https://manga.example.org/manga/moon/chapter-12"};
 const document={get title(){return title},visibilityState:"visible",hasFocus:()=>focused,scrollingElement:root,documentElement:root,
 querySelectorAll(selector){return selector===".reader,.reading-content,[data-reader],main,article"?candidates:[]},addEventListener:(name,fn)=>events[name]=fn};
 const context={...core,document,location,performance:{now:()=>now},innerHeight:1000,getComputedStyle:()=>({overflowY:"auto"}),window:{scrollTo({top}){root.scrollTop=top}},addEventListener:(name,fn)=>events[name]=fn,setInterval:fn=>tick=fn,chrome:{runtime:{sendMessage:async msg=>{
  if(msg.type==="manualLookup"||msg.type==="resumeLookup")return {ok:true};
  if(msg.type==="reading"){writes.push(msg.reading);return {ok:true};}
  throw Error("Unexpected message");
 }}}};
 vm.runInNewContext(source,context);
 await new Promise(resolve=>setImmediate(resolve));
 return {writes,root,keyInput(el,container,key){events.keydown({isTrusted:true,key,composedPath:()=>[el,container,root]})},blur(){focused=false;events.blur()},focus(){focused=true},hide(){document.visibilityState="hidden";events.visibilitychange()},show(){document.visibilityState="visible";events.visibilitychange()},async suspend(seconds){now+=seconds*1000;await tick()},setCandidates(value){candidates=value},navigate(chapter){location.href="https://manga.example.org/manga/moon/chapter-"+chapter;title="Moon Chapter "+chapter},
 scroll(el,top,trusted=true){events.wheel({isTrusted:trusted,composedPath:()=>[el,root]});el.scrollTop=top},
 async advance(seconds){for(let i=0;i<seconds;i+=2){now+=2000;await tick();}}};
}
test("replacement pane does not overwrite progress until trusted scrolling moves it",async()=>{
 const first=pane(600),f=await fixture([first]);await f.advance(12);
 assert.equal(f.writes.at(-1).position.top,600);
 const count=f.writes.length,next=pane();
 f.setCandidates([next]);await f.advance(20);
 assert.equal(f.writes.length,count);
 f.scroll(next,800,false);await f.advance(10);assert.equal(f.writes.length,count);
 f.scroll(next,1600);await f.advance(32);
 assert.equal(f.writes.at(-1).position.top,1600);
 assert.equal(f.writes.at(-1).completed,false);
});
test("ambiguous reader candidates preserve saved position",async()=>{
 const first=pane(500),f=await fixture([first]);await f.advance(12);
 const count=f.writes.length,other=pane();
 f.setCandidates([first,other]);await f.advance(16);assert.equal(f.writes.length,count);
 f.setCandidates([first]);await f.advance(12);assert.equal(f.writes.length,count);
 f.scroll(first,700);await f.advance(12);assert.equal(f.writes.at(-1).position.top,700);
});
test("same-pane lazy loading records expanded scroll range",async()=>{
 const reader=pane(600),f=await fixture([reader]);await f.advance(12);
 assert.equal(f.writes.at(-1).position.range,1600);
 reader.scrollHeight+=800;await f.advance(4);
 assert.equal(f.writes.at(-1).position.range,2400);
 assert.equal(f.writes.at(-1).progress,25);
});
test("SPA chapter change resets replacement guard and starts a fresh session",async()=>{
 const first=pane(400),f=await fixture([first]);await f.advance(12);
 const next=pane();f.setCandidates([next]);await f.advance(12);
 assert.equal(f.writes.at(-1).chapter,"12");
 f.navigate(13);await f.advance(14);
 assert.equal(f.writes.at(-1).chapter,"13");
 assert.equal(f.writes.at(-1).position.top,0);
 assert.equal(f.writes.at(-1).completed,false);
});
test("document-root readers retain tracking and trusted completion",async()=>{
 const f=await fixture([]);f.scroll(f.root,1900);await f.advance(32);
 assert.equal(f.writes.at(-1).position.top,1900);
 assert.equal(f.writes.at(-1).completed,true);
});

test("early trusted scroll followed by a programmatic jump does not complete a chapter",async()=>{
 const reader=pane(),f=await fixture([reader]);
 f.scroll(reader,300);await f.advance(12);
 f.scroll(reader,1600,false);await f.advance(26);
 assert.equal(f.writes.at(-1).progress,100);
 assert.equal(f.writes.at(-1).completed,false);
});
test("trusted arrival near the end must remain stable for six seconds",async()=>{
 const reader=pane(),f=await fixture([reader]);await f.advance(30);
 f.scroll(reader,1500);await f.advance(2);
 assert.equal(f.writes.at(-1).completed,false);
 await f.advance(6);
 assert.equal(f.writes.at(-1).completed,true);
});
test("lazy-loading expansion invalidates earlier end evidence",async()=>{
 const reader=pane(),f=await fixture([reader]);await f.advance(20);
 f.scroll(reader,1600);await f.advance(4);
 reader.scrollHeight+=800;await f.advance(12);
 f.scroll(reader,2400,false);await f.advance(12);
 assert.equal(f.writes.at(-1).completed,false);
 f.scroll(reader,2200);await f.advance(2);
 f.scroll(reader,2400);await f.advance(8);
 assert.equal(f.writes.at(-1).completed,true);
});

test("background time after near-end arrival cannot complete a chapter",async()=>{
 const reader=pane(),f=await fixture([reader]);await f.advance(30);
 f.scroll(reader,1500);await f.advance(2);
 assert.equal(f.writes.at(-1).completed,false);
 f.blur();await f.advance(20);f.focus();await f.advance(12);
 assert.equal(f.writes.at(-1).completed,false);
 f.scroll(reader,1600);await f.advance(2);await f.advance(6);
 assert.equal(f.writes.at(-1).completed,true);
});
test("visibility interruption clears near-end evidence even between ticks",async()=>{
 const reader=pane(),f=await fixture([reader]);await f.advance(30);
 f.scroll(reader,1500);await f.advance(2);
 f.hide();f.show();await f.advance(12);
 assert.equal(f.writes.at(-1).completed,false);
 f.scroll(reader,1600);await f.advance(8);
 assert.equal(f.writes.at(-1).completed,true);
});
test("suspended timer gap cannot satisfy the end-of-chapter dwell",async()=>{
 const reader=pane(),f=await fixture([reader]);await f.advance(30);
 f.scroll(reader,1500);await f.advance(2);
 await f.suspend(20);await f.advance(12);
 assert.equal(f.writes.at(-1).completed,false);
 f.scroll(reader,1600);await f.advance(8);
 assert.equal(f.writes.at(-1).completed,true);
});

test("typing in a reader form cannot authorize automatic completion",async()=>{
 const reader=pane(),f=await fixture([reader]);await f.advance(30);
 const field={matches:()=>true};
 f.keyInput(field,reader,"End");reader.scrollTop=1500;
 await f.advance(10);
 assert.equal(f.writes.at(-1).completed,false);
 f.scroll(reader,1600);await f.advance(8);
 assert.equal(f.writes.at(-1).completed,true);
});
test("sidebar input cannot authorize root reader completion",async()=>{
 const f=await fixture([]);await f.advance(30);
 const sidebar={matches:()=>true};
 f.keyInput(sidebar,f.root,"End");f.root.scrollTop=1900;
 await f.advance(10);
 assert.equal(f.writes.at(-1).completed,false);
 f.scroll(f.root,2000);await f.advance(8);
 assert.equal(f.writes.at(-1).completed,true);
});
