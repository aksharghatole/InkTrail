package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
import java.util.*;
/** Explicit, reversible grouping; source records remain independent. */
final class MangaGroups {
 static boolean validId(String id){return id.matches("[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}");}
 static boolean link(SharedPreferences prefs,String first,String second)throws JSONException{
 synchronized(LibraryStore.class){
 if(first.equals(second))return false;
 LibraryStorage storage=new LibraryStorage(prefs);JSONObject all=storage.snapshot(),a=all.optJSONObject(first),b=all.optJSONObject(second);
 if(a==null||b==null||a.optString("host").equalsIgnoreCase(b.optString("host")))return false;
 String left=a.optString("groupId"),right=b.optString("groupId");
 if(validId(left)&&left.equals(right))return true;
 String id=validId(left)?left:validId(right)?right:UUID.randomUUID().toString();
 if(validId(right)&&!right.equals(id)){Iterator<String> keys=all.keys();while(keys.hasNext()){JSONObject row=all.getJSONObject(keys.next());if(right.equals(row.optString("groupId")))row.put("groupId",id);}}
 a.put("groupId",id);b.put("groupId",id);storage.replace(all);return true;
 }}
 static boolean unlink(SharedPreferences prefs,String key)throws JSONException{
 synchronized(LibraryStore.class){LibraryStorage storage=new LibraryStorage(prefs);JSONObject all=storage.snapshot(),row=all.optJSONObject(key);if(row==null||!validId(row.optString("groupId")))return false;String id=row.optString("groupId");row.remove("groupId");JSONObject remaining=null;int count=0;Iterator<String> keys=all.keys();while(keys.hasNext()){JSONObject item=all.getJSONObject(keys.next());if(id.equals(item.optString("groupId"))){remaining=item;count++;}}if(count==1)remaining.remove("groupId");storage.replace(all);return true;}
 }
}
