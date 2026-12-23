const test=require("node:test");
const assert=require("node:assert/strict");
const {canonicalReaderUrl,detect}=require("../extension/core.js");

test("generic reader URLs discard query strings and fragments",()=>{
  const input="https://reader.example/manga/moon/chapter-12?token=private&theme=dark#page";
  assert.equal(canonicalReaderUrl(new URL(input)),"https://reader.example/manga/moon/chapter-12");
  const reading=detect({url:input,title:"Moon Chapter 12"});
  assert.equal(reading.url,"https://reader.example/manga/moon/chapter-12");
  assert.doesNotMatch(reading.url,/[?#]|private|theme/);
});

test("WEBTOON keeps only its two validated resume identifiers",()=>{
  const input="https://www.webtoons.com/en/fantasy/moon/viewer?title_no=123&episode_no=456&token=private#page";
  assert.equal(canonicalReaderUrl(new URL(input)),"https://www.webtoons.com/en/fantasy/moon/viewer?title_no=123&episode_no=456");
  const reading=detect({url:input,title:"Chapter 12"});
  assert.equal(reading.url,"https://www.webtoons.com/en/fantasy/moon/viewer?title_no=123&episode_no=456");
  assert.doesNotMatch(reading.url,/token|private|#|page/);
});

test("ambiguous duplicate WEBTOON identifiers are not retained",()=>{
  const input="https://www.webtoons.com/en/fantasy/moon/viewer?title_no=123&episode_no=456&episode_no=789";
  assert.equal(canonicalReaderUrl(new URL(input)),"https://www.webtoons.com/en/fantasy/moon/viewer");
  assert.equal(detect({url:input,title:"Chapter 12"}),null);
});

test("non-numeric WEBTOON identifiers are not retained",()=>{
  const input="https://www.webtoons.com/en/fantasy/moon/viewer?title_no=moon&episode_no=456";
  assert.equal(canonicalReaderUrl(new URL(input)),"https://www.webtoons.com/en/fantasy/moon/viewer");
  assert.equal(detect({url:input,title:"Chapter 12"}),null);
});
