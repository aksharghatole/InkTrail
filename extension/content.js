(()=>{
 if(globalThis.__inkTrailRunning)return;
 globalThis.__inkTrailRunning=true;
 let lookupUrl="",assignment=null,rule=null,detectedUrl="",detectedReading=null,trackingAllowed=false;
 let key="",lastTime=performance.now(),active=false,visibleSeconds=0,pending=0,lastSaved="",busy=false,offer=null,offerUntil=0,interacted=false,scrollEvidence=false,lastActivity=performance.now();
 let preserveResume=false,target=null,lastTop=0,inputUntil=0,targetChanged=false,waitingForMovement=false,endReachedAt=null,lastRange=0;
 const removeOffer=()=>{offer?.remove();offer=null;offerUntil=0};
 function current(){
  if(rule&&ruleApplies(rule,location.href)){
   try{return parseRuleReading(rule,location.href,document.querySelector(rule.titleSelector)?.textContent,document.querySelector(rule.chapterSelector)?.textContent)}catch{return null;}
  }
  return detect({url:location.href,title:document.title,headings:[...document.querySelectorAll("h1,h2")].slice(0,8).map(x=>x.textContent),readerImages:document.querySelectorAll("main img,article img,.reader img,.reading-content img").length});
 }
 const rootElement=()=>document.scrollingElement||document.documentElement;
 function scrollable(el){
  return el?.nodeType===1&&el.clientHeight>100&&el.scrollHeight-el.clientHeight>100&&/^(auto|scroll|overlay)$/.test(getComputedStyle(el).overflowY);
 }
 function scrollTarget(){
  const root=rootElement();
  const candidates=[...document.querySelectorAll(".reader,.reading-content,[data-reader],main,article")].slice(0,100)
   .filter(el=>el!==root&&scrollable(el)&&!el.closest("aside,nav,[role=navigation],.comments,.sidebar,[role=complementary]")&&el.querySelectorAll("img").length>=2);
  // Prefer the innermost qualifying reader when containers are nested.
  const leaves=candidates.filter(el=>!candidates.some(other=>other!==el&&el.contains(other)));
  return leaves.length===1?leaves[0]:leaves.length>1?null:root;
 }
 function position(el=target){
  if(!el)return null;
  const range=Math.max(0,el.scrollHeight-(el===rootElement()?innerHeight:el.clientHeight));
  return {top:Math.max(0,Math.min(range,el.scrollTop)),range};
 }
 function readerInput(path){
  if(!target||scrollTarget()!==target)return false;
  if(target!==rootElement()&&!path.includes(target))return false;
  for(const el of path){
   if(el===target||el===rootElement())break;
   if(scrollable(el)||el?.matches?.("input,textarea,select,button,[contenteditable]:not([contenteditable=false]),[role=textbox],aside,nav,.comments,.sidebar,[role=complementary],[role=navigation]"))return false;
  }
  return true;
 }
 function showOffer(pos,identity){
  if(interacted||key!==identity||!pos||pos.top<150)return;
  const host=document.createElement("div");host.className="inktrail-resume-prompt";host.style.cssText="position:fixed;right:16px;bottom:16px;z-index:2147483647";
  const shadow=host.attachShadow({mode:"closed"}),box=document.createElement("div"),label=document.createElement("span"),go=document.createElement("button"),dismiss=document.createElement("button");
  box.style.cssText="display:flex;align-items:center;gap:8px;padding:12px;background:#24202d;color:#fff;border:1px solid #ab8bc5;border-radius:12px;font:14px system-ui;box-shadow:0 4px 20px #0005";
  label.textContent="InkTrail · Continue from "+Math.round(pos.top/Math.max(1,pos.range)*100)+"%?";
  go.textContent="Resume";dismiss.textContent="Start here";
  for(const b of [go,dismiss])b.style.cssText="font:inherit;background:#e4c7fa;color:#231a2c;border:0;border-radius:6px;padding:8px;cursor:pointer";
  const offeredTarget=target,offeredUrl=location.href;
  go.onclick=()=>{
   if(key===identity&&location.href===offeredUrl&&target===offeredTarget&&scrollTarget()===offeredTarget){
    const p=position(),top=resumeOffset(pos,p.range);
    if(target===rootElement())window.scrollTo({top,behavior:"instant"});
    else target.scrollTo({top,behavior:"instant"});
    preserveResume=false;lastTop=position().top;lastRange=position().range;inputUntil=0;interacted=true;scrollEvidence=false;endReachedAt=null;
   }
   removeOffer();
  };
  dismiss.onclick=()=>{
   if(key===identity&&location.href===offeredUrl&&target===offeredTarget&&scrollTarget()===offeredTarget){preserveResume=false;interacted=true;}
   removeOffer();
  };
  box.append(label,go,dismiss);shadow.append(box);document.documentElement.append(host);offer=host;offerUntil=performance.now()+30000;
 }
 for(const event of ["pointerdown","keydown","wheel","touchmove"]){
  addEventListener(event,e=>{
   if(!e.isTrusted)return;
   lastActivity=performance.now();
   const path=e.composedPath();
   if(offer&&path.includes(offer))return;
   const scrolling=event==="wheel"||event==="touchmove"||(event==="keydown"&&["ArrowDown","ArrowUp","PageDown","PageUp"," ","End","Home"].includes(e.key));
   if(scrolling&&readerInput(path)){inputUntil=performance.now()+4000;if(offer)removeOffer();}
   if(!offer&&readerInput(path))interacted=true;
  },{passive:true,capture:true});
 }
 async function tick(){
  if(busy)return;busy=true;
  try{
   const now=performance.now(),eligible=document.visibilityState==="visible"&&document.hasFocus()&&now-lastActivity<120000;
   const delta=sessionDelta(lastTime,now,eligible&&active);lastTime=now;active=eligible;
   // An unfocused or suspended tab cannot accumulate near-end dwell.
   // Require new trusted downward movement after any timing interruption.
   if(!eligible||delta===0){endReachedAt=null;inputUntil=0;}
   if(!eligible)return;
   if(lookupUrl!==location.href){
    const requested=location.href;
    const result=await chrome.runtime.sendMessage({type:"manualLookup"});
    if(location.href!==requested)return;
    lookupUrl=requested;trackingAllowed=result?.ok===true;assignment=trackingAllowed?result.assignment:null;rule=trackingAllowed?result.rule:null;detectedUrl=trackingAllowed&&!assignment?"":requested;detectedReading=null;
    if(!trackingAllowed){key="";removeOffer();return;}
   }
   if(!trackingAllowed){key="";removeOffer();return;}\n   if(detectedUrl!==location.href||(!assignment&&!detectedReading)){detectedUrl=location.href;detectedReading=current();}
   const r=assignment||detectedReading;
   if(!r){key="";visibleSeconds=0;pending=0;removeOffer();return;}
   const next=chapterRoute(r.url)+"|"+r.title+"|"+r.chapter;
   const labels=[...document.querySelectorAll("[aria-label*=page i],.page-counter,.page-number,.reader-pagination,[data-page-counter]")].slice(0,20).flatMap(e=>[e.getAttribute("aria-label"),e.textContent?.slice(0,100)]).filter(Boolean);
   const page=readerPage(location.href,labels);
   const resolved=scrollTarget();
   if(key!==next){
    key=next;preserveResume=false;visibleSeconds=0;pending=0;lastSaved="";interacted=false;scrollEvidence=false;target=resolved;targetChanged=false;waitingForMovement=false;inputUntil=0;lastTop=position()?.top||0;lastRange=position()?.range||0;endReachedAt=null;removeOffer();
    const requested=location.href;
    const lookup=await chrome.runtime.sendMessage({type:"resumeLookup",reading:{...r,progress:0}});
    if(location.href!==requested){key="";return;}
    if(!page&&lookup?.ok&&!lookup.completed&&lookup.position?.top>=150){
     // A restored or lazy-loading document can be at a different offset.
     // Do not replace its saved resume point without a deliberate choice or
     // trusted movement, even when the prompt is not shown or expires.
     preserveResume=true;
     if(target&&scrollTarget()===target&&position().top<150)showOffer(lookup.position,next);
    }
    return;
   }
   if(target!==resolved){
    target=resolved;targetChanged=true;waitingForMovement=true;scrollEvidence=false;inputUntil=0;lastTop=position()?.top||0;lastRange=position()?.range||0;endReachedAt=null;removeOffer();
    // Never carry the previous pane's unsaved time or save signature into a new layout.
    pending=0;visibleSeconds=0;lastSaved="";
   }
   if(!page&&!target)return;
   const p=position();
   if(p){
    // A changed layout invalidates earlier end-of-chapter evidence.
    if(p.range!==lastRange||p.range<=100||p.top/p.range<0.9)endReachedAt=null;
    if(p.top!==lastTop&&inputUntil>0&&now<=inputUntil){
     scrollEvidence=true;waitingForMovement=false;preserveResume=false;inputUntil=0;
     if(p.top>lastTop&&p.range>100&&p.top/p.range>=0.9&&p.range===lastRange&&endReachedAt===null)endReachedAt=now;
    }
    lastTop=p.top;lastRange=p.range;
   }
   if(page)endReachedAt=null;
   // A newly mounted pane may start at zero while loading. Preserve the
   // stored position until trusted reading input moves the replacement pane.
   if(!page&&waitingForMovement)return;
   visibleSeconds+=delta;pending=Math.min(15,pending+delta);
   if(offer&&now>=offerUntil)removeOffer();
   if(offer)return;
   const hold=!page&&preserveResume;
   const progress=hold?0:page?pageProgress(page):p.range>100?Math.round(p.top/p.range*100):0;
   const completed=!hold&&!page&&!targetChanged&&visibleSeconds>=30&&progress>=90&&scrollEvidence&&endReachedAt!==null&&now-endReachedAt>=6000;
   const signature=next+"|"+(hold?"preserved":page?JSON.stringify(page):Math.round(p.top/20)+"/"+Math.round(p.range/20))+"|"+progress+"|"+completed;
   if(visibleSeconds<10||(signature===lastSaved&&pending<10))return;
   const result=await chrome.runtime.sendMessage({type:"reading",reading:{...r,progress,completed,...(hold?{}:page?{page}:{position:p}),seconds:pending}});
   if(result?.ok){lastSaved=signature;pending=0;}
  }catch{}finally{busy=false;}
 }
 function interrupt(){active=false;lastTime=performance.now();endReachedAt=null;inputUntil=0}
 document.addEventListener("visibilitychange",interrupt);
 addEventListener("blur",interrupt);
 setInterval(tick,2000);tick();
})();
