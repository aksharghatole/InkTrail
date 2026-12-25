const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../extension/content.js"),"utf8");
test("chapter lookup is URL-transition driven, not a 15-second poll",()=>{
 assert.match(source,/if\(lookupUrl!==location\.href\)\{/);
 assert.doesNotMatch(source,/now-lookupAt>=15000/);
 assert.match(source,/let lookupUrl="",assignment=null,rule=null,detectedUrl="",detectedReading=null,trackingAllowed=false/);
});
test("recognized chapter metadata is reused until the URL changes",()=>{
 assert.match(source,/if\(detectedUrl!==location\.href\|\|\(!assignment&&!detectedReading\)\)/);
 assert.match(source,/const r=assignment\|\|detectedReading/);
});
test("unapproved pages are not scanned after manual lookup is denied",()=>{
 assert.ok(source.includes('trackingAllowed=result?.ok===true'));
 assert.ok(source.includes(`if(!trackingAllowed){key="";removeOffer();return;}
   if(detectedUrl!==location.href`));
});
