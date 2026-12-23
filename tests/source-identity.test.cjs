const test=require("node:test");
const assert=require("node:assert/strict");
const {keyFor,stableReadingSource}=require("../extension/core.js");

const origin="https://reader.example";
const url=origin+"/manga/blue-moon/chapter-12";
const source=(title,sourceUrl=url)=>({
  key:keyFor({origin,title}),
  title,
  origin,
  chapters:{"12":{chapter:"12",url:sourceUrl}}
});
const reading=(title="Blue Moon (Official)")=>({
  title,
  origin,
  url,
  chapter:"12",
  progress:0
});

test("reuses a unique same-origin chapter route after a title correction",()=>{
  const existing=source("Blue Moon");
  const result=stableReadingSource({[existing.key]:existing},reading());
  assert.equal(result.key,existing.key);
  assert.equal(result.reading.title,"Blue Moon");
});

test("does not guess when the same chapter route belongs to multiple sources",()=>{
  const first=source("Blue Moon");
  const second=source("Blue Moon Fan Translation");
  const result=stableReadingSource({[first.key]:first,[second.key]:second},reading());
  assert.equal(result.key,keyFor(reading()));
  assert.equal(result.reading.title,"Blue Moon (Official)");
});

test("does not reuse a chapter route from another origin",()=>{
  const other=source("Blue Moon","https://other.example/manga/blue-moon/chapter-12");
  const result=stableReadingSource({[other.key]:other},reading());
  assert.equal(result.key,keyFor(reading()));
  assert.equal(result.reading.title,"Blue Moon (Official)");
});
