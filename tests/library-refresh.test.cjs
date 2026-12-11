const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../extension/library.js"),"utf8");
function harness(){
 const pending=[],renders=[];
 const context=vm.createContext({chrome:{storage:{local:{get:()=>new Promise(resolve=>pending.push(resolve))}}},document:{activeElement:null,addEventListener(){}},setTimeout});
 // Exercise the actual refresh functions without mounting the library DOM.
 const end=source.indexOf("async function send(");
 assert.ok(end>0);
 vm.runInContext(source.slice(0,end)+"\nfunction render(){capture(library)}",Object.assign(context,{capture:value=>renders.push(value)}));
 return {pending,renders,run:code=>vm.runInContext(code,context)};
}
test("older storage response cannot replace a newer library snapshot",async()=>{
 const h=harness(),a=h.run("refresh()"),b=h.run("refresh()");
 h.pending[1]({library:{newer:true}});await b;
 h.pending[0]({library:{older:true}});await a;
 assert.equal(h.renders.length,1);
 assert.equal(h.renders[0].newer,true);
});
test("explicit load supersedes an in-flight background refresh",async()=>{
 const h=harness(),a=h.run("refresh()"),b=h.run("load()");
 h.pending[1]({library:{saved:true}});await b;
 h.pending[0]({library:{stale:true}});await a;
 assert.equal(h.renders.length,1);
 assert.equal(h.renders[0].saved,true);
});
test("refresh defers when an editing field gains focus during storage read",async()=>{
 const h=harness(),a=h.run("refresh()");
 h.run("document.activeElement={matches:()=>true}");
 h.pending[0]({library:{newer:true}});await a;
 assert.equal(h.renders.length,0);
 assert.equal(h.run("refreshPending"),true);
 h.run("document.activeElement=null");
 const b=h.run("refresh()");h.pending[1]({library:{newer:true}});await b;
 assert.equal(h.renders.length,1);
 assert.equal(h.run("refreshPending"),false);
});
