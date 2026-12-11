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
 @Override public void onInterrupt(){}
 @Override public void onAccessibilityEvent(AccessibilityEvent event){
 if(event.getPackageName()==null||!BRAVE.contentEquals(event.getPackageName()))return;
 SharedPreferences p=getSharedPreferences("probe",0);String host=p.getString("host","");if(host.isEmpty())return;
 AccessibilityNodeInfo root=getRootInActiveWindow();if(root==null)return;
 try{if(!BRAVE.contentEquals(root.getPackageName()))return;
 for(AccessibilityNodeInfo n:root.findAccessibilityNodeInfosByViewId(BRAVE+":id/url_bar")){
 try{CharSequence t=n.getText();if(t==null||n.isFocused())continue;String raw=t.toString().trim();
 Uri u=Uri.parse(raw.contains("://")?raw:"https://"+raw);
 if(!"https".equals(u.getScheme())&&!"http".equals(u.getScheme()))continue;
 if(!host.equalsIgnoreCase(u.getHost())||u.getUserInfo()!=null)continue;
 String path=u.getPath();if(path==null)continue;Matcher m=CH.matcher(path);
 String result=m.find()?"Detected chapter: "+m.group(1)+"\nWebsite: "+host:"Approved website detected; chapter pattern not recognized.";
 if(m.reset().find())LibraryStore.record(p,host,path,m.start(),m.group(1));
 if(!result.equals(p.getString("result","")))p.edit().putString("result",result).apply();
 }finally{n.recycle();}
 }
 }finally{root.recycle();}
 }
}
