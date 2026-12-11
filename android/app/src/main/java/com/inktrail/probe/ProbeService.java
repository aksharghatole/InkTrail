package com.inktrail.probe;
import android.accessibilityservice.AccessibilityService;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.content.SharedPreferences;
import android.net.Uri;
import java.util.regex.*;
public class ProbeService extends AccessibilityService {
 private static final String BRAVE="com.brave.browser";
 private static final Pattern CH=Pattern.compile("(?i)(?:^|[/_-])(?:chapter|chap|ch)[-_/ ]*(\\d+(?:\\.\\d+)?)(?=$|[/_-])");
 private final android.os.Handler handler=new android.os.Handler(android.os.Looper.getMainLooper());
 private long lastScan=-1000;
 private String lastHost="",lastPath="";
 private boolean scanPending=false;
 private final Runnable scan=()->{scanPending=false;lastScan=android.os.SystemClock.elapsedRealtime();inspect();};
 @Override public void onInterrupt(){handler.removeCallbacks(scan);scanPending=false;}
 @Override public void onDestroy(){handler.removeCallbacks(scan);super.onDestroy();}
 @Override public void onAccessibilityEvent(AccessibilityEvent event){
 if(event.getEventType()!=AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED&&event.getEventType()!=AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED)return;
 if(event.getPackageName()==null||!BRAVE.contentEquals(event.getPackageName()))return;
 if(ApprovedHosts.get(getSharedPreferences("probe",0)).isEmpty())return;
 long delay=Math.max(0,1000-(android.os.SystemClock.elapsedRealtime()-lastScan));
 if(!scanPending){scanPending=true;handler.postDelayed(scan,delay);}
 }
 private void inspect(){
 SharedPreferences p=getSharedPreferences("probe",0);java.util.Set<String> hosts=ApprovedHosts.get(p);if(hosts.isEmpty())return;
 AccessibilityNodeInfo root=getRootInActiveWindow();if(root==null)return;
 try{if(root.getPackageName()==null||!BRAVE.contentEquals(root.getPackageName()))return;
 for(AccessibilityNodeInfo n:root.findAccessibilityNodeInfosByViewId(BRAVE+":id/url_bar")){
 try{CharSequence t=n.getText();if(t==null||n.isFocused())continue;String raw=t.toString().trim();
 Uri u=Uri.parse(raw.contains("://")?raw:"https://"+raw);
 if(!"https".equals(u.getScheme())&&!"http".equals(u.getScheme()))continue;
 String host=u.getHost();if(host==null||u.getUserInfo()!=null)continue;
 host=host.toLowerCase(java.util.Locale.ROOT);if(!hosts.contains(host))continue;
 String path=u.getPath();if(path==null)continue;
 if(host.equals(lastHost)&&path.equals(lastPath)&&!p.getString("result","").isEmpty())continue;
 lastHost=host;lastPath=path;Matcher m=CH.matcher(path);
 String result=m.find()?"Detected chapter: "+m.group(1)+"\nWebsite: "+host:"Approved website detected; chapter pattern not recognized.";
 if(m.reset().find())LibraryStore.record(p,host,path,m.start(),m.group(1));
 if(!result.equals(p.getString("result","")))p.edit().putString("result",result).apply();
 }finally{n.recycle();}
 }
 }finally{root.recycle();}
 }
}
