const test=require("node:test"),assert=require("node:assert/strict");const {localDay,dayOffset,recordActivity,activitySummary,topStories}=require("../extension/analytics-core.js");
const now=new Date(2026,10,26,12).getTime(),today=localDay(now);
test("local date matches calendar",()=>assert.equal(today,"2026-11-26"));
test("offset handles month and year boundaries",()=>assert.equal(dayOffset("2026-01-01",-1),"2025-12-31"));
test("activity increments time and story with capped interval",()=>{const a=recordActivity({}, "a",100,now);assert.equal(a[today].seconds,15);assert.equal(a[today].stories.a,15);assert.equal(recordActivity(a,"a",5,now)[today].seconds,20)});
test("zero and invalid durations ignored",()=>{const a={};assert.equal(recordActivity(a,"a",0,now),a);assert.equal(recordActivity(a,"a",NaN,now),a)});
test("old activity pruned",()=>{const a=recordActivity({"2020-01-01":{seconds:60,stories:{}}},"a",10,now);assert.equal(a["2020-01-01"],undefined)});
test("rolling totals and streaks preserve yesterday streak",()=>{const a=Object.fromEntries([1,2,3,8,9].map(i=>[dayOffset(today,-i),{seconds:60}]));const s=activitySummary(a,today);assert.equal(s.current,3);assert.equal(s.longest,3);assert.equal(s.week,180);assert.equal(s.month,300)});
test("sub-minute days do not count as streaks",()=>assert.equal(activitySummary({[today]:{seconds:59}},today).current,0));
test("calendar ends today and has 84 days",()=>{const s=activitySummary({},today,30);assert.equal(s.calendar.length,84);assert.equal(s.calendar.at(-1).day,today);assert.equal(s.goal,1800)});
test("linked sources aggregate and deleted stories excluded",()=>{const a={[today]:{seconds:100,stories:{a:20,b:30,c:50}}},l={a:{title:"Moon",groupId:"g",groupTitle:"Moon"},b:{title:"Moon 2",groupId:"g",groupTitle:"Moon"}};assert.deepEqual(topStories(a,l,today),[{title:"Moon",seconds:50}])});
test("older story activity excluded from ranking",()=>assert.deepEqual(topStories({[dayOffset(today,-30)]:{stories:{a:50}}},{a:{title:"Moon"}},today),[]));

test("period insights compare equal calendar windows and include inactive days",()=>{
 const {periodInsights}=require("../extension/analytics-core.js");
 const a={[today]:{seconds:1800},[dayOffset(today,-2)]:{seconds:60},[dayOffset(today,-7)]:{seconds:600},[dayOffset(today,1)]:{seconds:9999}};
 const p=periodInsights(a,today,7,20);
 assert.equal(p.total,1860);assert.equal(p.previous,600);assert.equal(p.average,1860/7);
 assert.equal(p.activeDays,2);assert.equal(p.goalDays,1);assert.deepEqual(p.best,{day:today,seconds:1800});
 assert.equal(p.buckets.length,1);assert.equal(p.buckets[0].days,7);
});
test("weekly bins cover the selected period once including partial oldest bin",()=>{
 const {periodInsights}=require("../extension/analytics-core.js");
 const date="2026-01-03",a={};
 for(let i=0;i<30;i++)a[dayOffset(date,-i)]={seconds:120};
 const p=periodInsights(a,date,30,2);
 assert.equal(p.buckets.length,5);assert.equal(p.buckets[0].days,2);
 assert.equal(p.buckets[0].start,dayOffset(date,-29));assert.equal(p.buckets.at(-1).end,date);
 assert.equal(p.buckets.reduce((n,r)=>n+r.total,0),p.total);
 assert.ok(p.buckets.every(r=>r.average===120));assert.equal(p.goalDays,30);
});
test("empty trends and invalid periods are handled safely",()=>{
 const {periodInsights}=require("../extension/analytics-core.js");
 const p=periodInsights({},today,90);
 assert.equal(p.best,null);assert.equal(p.total,0);assert.equal(p.buckets.length,13);
 assert.equal(p.buckets.reduce((n,r)=>n+r.days,0),90);
 assert.throws(()=>periodInsights({},today,365),/period/);
});

test("activity CSV exports selected dates including inactive days without private story details",()=>{
 const {activityCsv}=require("../extension/analytics-core.js");
 const date="2026-01-03",csv=activityCsv({[date]:{seconds:120,stories:{"private story":120}},"2026-01-04":{seconds:900}},date,7,2);
 const rows=csv.trim().split("\r\n");
 assert.equal(rows.length,8);
 assert.equal(rows[1],"2025-12-28,0,0.00,0,0");
 assert.equal(rows.at(-1),"2026-01-03,120,2.00,1,1");
 assert.ok(!csv.includes("private story"));
 assert.throws(()=>activityCsv({},date,8,2),/period/);
});
