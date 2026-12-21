package com.inktrail.probe;
import android.accessibilityservice.AccessibilityService;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.content.SharedPreferences;
import android.net.Uri;
import java.util.regex.*;
public class ProbeService extends AccessibilityService {
 private static final String BRAVE="com.brave.browser";
 private final android.os.Handler handler=new android.os.Handler(android.os.Looper.getMainLooper());
 private long lastScan=-8000;
 private final ScanThrottle throttle=new ScanThrottle();
 private final ScanMetrics metrics=new ScanMetrics();
 private String lastHost="",lastPath="";
 private boolean scanPending=false;
 private final java.util.concurrent.ExecutorService writer=java.util.concurrent.Executors.newSingleThreadExecutor();
 private final ProbeEventScope.Generation detectionGeneration=new ProbeEventScope.Generation();
 private volatile boolean destroyed=false;
 private boolean writePending=false;
 private final Runnable scan=()->{scanPending=false;lastScan=android.os.SystemClock.elapsedRealtime();long before=detectionGeneration.current();inspect();boolean changed=before!=detectionGeneration.current();throttle.observed(changed);if((getApplicationInfo().flags&android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)!=0)metrics.record(android.os.SystemClock.elapsedRealtime()-lastScan,changed);};
 private void invalidateDetection(){if(writePending||!lastHost.isEmpty()||!lastPath.isEmpty())detectionGeneration.invalidate();writePending=false;lastHost="";lastPath="";}
 @Override public void onInterrupt(){handler.removeCallbacks(scan);scanPending=false;lastScan=-8000;throttle.reset();invalidateDetection();}
 @Override public void onDestroy(){destroyed=true;handler.removeCallbacks(scan);if((getApplicationInfo().flags&android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE)!=0)android.util.Log.d("InkTrailScan",metrics.summary());writer.shutdown();super.onDestroy();}
 @Override public void onAccessibilityEvent(AccessibilityEvent event){
 if(destroyed)return;
 if(event.getEventType()!=AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED&&event.getEventType()!=AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)return;
 // Leaving Brave invalidates pending detections before a delayed scan can run.
 if(ProbeEventScope.leftBrave(event.getPackageName(),event.getEventType()==AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED)){onInterrupt();return;}
 if(event.getPackageName()==null||!BRAVE.contentEquals(event.getPackageName()))return;
 if(ApprovedHosts.get(getSharedPreferences("probe",0)).isEmpty()){onInterrupt();return;}
 boolean windowChanged=event.getEventType()==AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED;
 if(windowChanged){throttle.reset();invalidateDetection();}
 long delay=throttle.delay(android.os.SystemClock.elapsedRealtime(),lastScan,windowChanged);
 if(windowChanged&&scanPending){handler.removeCallbacks(scan);scanPending=false;}
 if(!scanPending){scanPending=true;handler.postDelayed(scan,delay);}
 }
 private void inspect(){
 SharedPreferences p=getSharedPreferences("probe",0);java.util.Set<String> hosts=ApprovedHosts.get(p);if(hosts.isEmpty()){invalidateDetection();return;}
 AccessibilityNodeInfo root=getRootInActiveWindow();if(root==null){invalidateDetection();return;}
 ProbeEventScope.AddressSelection selection=new ProbeEventScope.AddressSelection();
 try{if(root.getPackageName()==null||!BRAVE.contentEquals(root.getPackageName())){invalidateDetection();return;}
 for(AccessibilityNodeInfo n:root.findAccessibilityNodeInfosByViewId(BRAVE+":id/url_bar")){
 try{CharSequence t=n.getText();if(n.isFocused()){selection.block();continue;}if(t==null)continue;String raw=t.toString().trim();
 Uri u=Uri.parse(raw.contains("://")?raw:"https://"+raw);
 if(!"https".equals(u.getScheme())&&!"http".equals(u.getScheme()))continue;
 String host=u.getHost();if(host==null||u.getUserInfo()!=null)continue;
 host=host.toLowerCase(java.util.Locale.ROOT);
 String path=u.getPath();if(path==null)continue;
 selection.add(host,path);
 }finally{n.recycle();}
 }
 if(!selection.usable()||!hosts.contains(selection.host)){invalidateDetection();return;}
 String host=selection.host,path=selection.path;
 if(host.equals(lastHost)&&path.equals(lastPath)&&(!p.getString("result","").isEmpty()||writePending))return;
 lastHost=host;lastPath=path;final String detectedHost=host;final long generation=detectionGeneration.next();writePending=true;ChapterRoute route=ChapterRoute.parse(path);
 String result=route!=null?"Detected chapter: "+route.chapter+"\nWebsite: "+host:"Approved website detected; chapter pattern not recognized.";
 writer.execute(()->{
 if(destroyed||!detectionGeneration.isCurrent(generation))return;
 if(!ApprovedHosts.get(p).contains(detectedHost)){handler.post(()->{if(!destroyed&&detectionGeneration.isCurrent(generation)){lastHost="";lastPath="";writePending=false;}});return;}
 String outcome=result;boolean failed=false;
 try{if(route!=null){LibraryStorage.initialize(this,p);if(destroyed||!detectionGeneration.isCurrent(generation)||!ApprovedHosts.get(p).contains(detectedHost)){handler.post(()->{if(!destroyed&&detectionGeneration.isCurrent(generation)){lastHost="";lastPath="";writePending=false;}});return;}LibraryStore.record(p,detectedHost,path,route.marker,route.chapter);}}
 catch(RuntimeException e){outcome="Library unavailable; chapter not saved.";failed=true;}
 final String message=outcome;final boolean retry=failed;
 handler.post(()->{if(destroyed||!detectionGeneration.isCurrent(generation))return;writePending=false;if(retry){lastHost="";lastPath="";}if(ApprovedHosts.get(p).contains(detectedHost)&&!message.equals(p.getString("result","")))p.edit().putString("result",message).apply();});
 });
 }finally{root.recycle();}
 }
}
