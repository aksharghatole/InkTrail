const test=require("node:test");const assert=require("node:assert/strict");const {detect,canonicalReaderUrl}=require("../extension/core.js");
const fixtures=[
  [
    {
      "url": "https://www.webtoons.com/en/fantasy/blue-moon/ep-17/viewer?title_no=42&episode_no=18&token=secret",
      "title": "Blue Moon Episode 17 | WEBTOON"
    },
    [
      "Blue Moon",
      "17",
      "https://www.webtoons.com/en/fantasy/blue-moon/ep-17/viewer?title_no=42&episode_no=18"
    ]
  ],
  [
    {
      "url": "https://www.webtoons.com/en/fantasy/blue-moon/list?title_no=42",
      "title": "Blue Moon Episode 17 | WEBTOON"
    },
    null
  ],
  [
    {
      "url": "https://mangadex.org/chapter/12345678-1234-1234-1234-123456789abc/4",
      "headings": [
        "Blue Moon",
        "Chapter 8.5"
      ]
    },
    [
      "Blue Moon",
      "8.5",
      "https://mangadex.org/chapter/12345678-1234-1234-1234-123456789abc/4"
    ]
  ],
  [
    {
      "url": "https://mangadex.org/title/12345678-1234-1234-1234-123456789abc",
      "headings": [
        "Blue Moon",
        "Chapter 8.5"
      ]
    },
    null
  ],
  [
    {
      "url": "https://example.org/manga/blue-moon/capitulo-12,5",
      "title": "Blue Moon Capítulo 12,5"
    },
    [
      "Blue Moon",
      "12.5",
      "https://example.org/manga/blue-moon/capitulo-12,5"
    ]
  ],
  [
    {
      "url": "https://example.org/series/blue-moon-chapter-17",
      "title": "Blue Moon Chapter 17",
      "readerImages": 10
    },
    [
      "Blue Moon",
      "17",
      "https://example.org/series/blue-moon-chapter-17"
    ]
  ],
  [
    {
      "url": "https://example.org/manga/blue-moon/chapter-17",
      "title": "Blue Moon Chapter 18"
    },
    null
  ],
  [
    {
      "url": "https://example.org/series/blue-moon-chapter-17",
      "title": "Blue Moon Chapter 17",
      "readerImages": 0
    },
    null
  ],
  [
    {
      "url": "https://example.org/manga/blue-moon/chapter-2",
      "title": "Blue Moon 第2話"
    },
    [
      "Blue Moon",
      "2",
      "https://example.org/manga/blue-moon/chapter-2"
    ]
  ]
];
for(const [input,expected] of fixtures)test(input.url,()=>{const r=detect(input);assert.deepEqual(r?[r.title,r.chapter,r.url]:null,expected);});
test("generic resume URL drops query and hash",()=>assert.equal(canonicalReaderUrl(new URL("https://example.org/read/1?token=123#panel")), "https://example.org/read/1"));

test("MangaDex rejects malformed chapter UUIDs and zero page routes",()=>{for(const path of ["/chapter/"+"-".repeat(36),"/chapter/12345678-1234-1234-1234-123456789abc/0"])assert.equal(detect({url:"https://mangadex.org"+path,headings:["Blue Moon","Chapter 8"]}),null);});
test("Webtoon rejects duplicate, zero and oversized identity parameters",()=>{for(const query of ["title_no=42&episode_no=0","title_no=42&episode_no=18&episode_no=19","title_no=1234567890123456&episode_no=18"])assert.equal(detect({url:"https://www.webtoons.com/en/fantasy/blue-moon/ep-17/viewer?"+query,title:"Blue Moon Episode 17"}),null);});
test("automatic detection rejects credentials and unrepresentable chapter numbers",()=>{assert.equal(detect({url:"https://user:secret@example.org/manga/blue-moon/chapter-2",title:"Blue Moon Chapter 2"}),null);assert.equal(detect({url:"https://example.org/manga/blue-moon/chapter-9999999999999999999999",title:"Blue Moon Chapter 9999999999999999999999"}),null);});

test("localized chapter routes support accents, Italian and episode labels",()=>{
 for(const [segment,label] of [["cap%C3%ADtulo","Capítulo"],["capitolo","Capitolo"],["epis%C3%B3dio","Episódio"],["episodio","Episodio"],["%C3%A9pisode","Épisode"]]){
  const url="https://example.org/manga/blue-moon/"+segment+"-12,5";
  const r=detect({url,title:"Blue Moon "+label+" 12,5"});
  assert.deepEqual(r,{title:"Blue Moon",chapter:"12.5",origin:"https://example.org",url});
  assert.equal(detect({url,title:"Blue Moon "+label+" 13"}),null);
 }
});
test("localized labels alone do not establish reading context",()=>{
 assert.equal(detect({url:"https://example.org/news/episodio-5",title:"News Episodio 5"}),null);
 assert.equal(detect({url:"https://example.org/manga/blue-moon/episodio-list",title:"Blue Moon Manga"}),null);
});

test("chapter-first titles recover the series name without site branding",()=>{
 const url="https://example.org/manga/blue-moon/chapter-12.5";
 for(const title of ["Chapter 12.5: Blue Moon | Reader","Chapter 12.5 - Blue Moon - Example Reader","Chapter 12.5 — Blue Moon","Capítulo 12,5: Blue Moon"]){
  assert.equal(detect({url,title})?.title,"Blue Moon",title);
  assert.equal(detect({url,title})?.chapter,"12.5",title);
 }
});
test("chapter-first detection works on opaque MangaDex routes",()=>{
 const url="https://mangadex.org/chapter/12345678-1234-1234-1234-123456789abc";
 assert.equal(detect({url,title:"Chapter 8: Blue Moon | MangaDex"})?.title,"Blue Moon");
 assert.equal(detect({url,title:"Chapter 8 | MangaDex"}),null);
 assert.equal(detect({url,title:"Chapter 8 Blue Moon"}),null);
 assert.equal(detect({url,title:"Chapter 8: A New Beginning",headings:["Blue Moon"]})?.title,"Blue Moon");
});
test("chapter-first detection preserves conflict checks and rejects non-readers",()=>{
 assert.equal(detect({url:"https://example.org/manga/blue-moon/chapter-12",title:"Chapter 13: Blue Moon"}),null);
 assert.equal(detect({url:"https://example.org/books/chapter-12",title:"Chapter 12: Physics"}),null);
 assert.equal(detect({url:"https://www.webtoons.com/en/fantasy/blue-moon/ep-17/viewer?title_no=42&episode_no=18",title:"Episode 17: A New Beginning"})?.title,"blue moon");
});

test("East Asian chapter labels support Korean and unprefixed CJK numbers",()=>{
 const url="https://manga.example.org/read/opaque";
 for(const [title,name,chapter] of [
  ["푸른 달 제 １２화","푸른 달","12"],
  ["푸른 달 12.5회","푸른 달","12.5"],
  ["青い月 １２話","青い月","12"],
  ["青月第12章","青月","12"],
  ["青月 12.5话","青月","12.5"],
  ["青月 第12回","青月","12"]
 ]){
  const r=detect({url,title,readerImages:10});
  assert.equal(r?.title,name,title);
  assert.equal(r?.chapter,chapter,title);
 }
});
test("volume-only labels are not chapter evidence",()=>{
 const url="https://manga.example.org/read/opaque";
 for(const title of ["青い月 第12巻","青月 第12卷","青月 第12","푸른 달 제12권","푸른 달 12권"]){
  assert.equal(detect({url,title,readerImages:10}),null,title);
 }
});
test("CJK chapter-first titles and conflicting URL numbers",()=>{
 const url="https://example.org/manga/blue-moon/chapter-12";
 assert.equal(detect({url,title:"제12화: 푸른 달 | Reader"})?.title,"푸른 달");
 assert.equal(detect({url,title:"第12話：青い月"})?.title,"青い月");
 assert.equal(detect({url,title:"푸른 달 13화"}),null);
 assert.equal(detect({url:"https://example.org/books/opaque",title:"青月 第12章"}),null);
});
