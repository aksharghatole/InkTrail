package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
import java.util.*;
final class LocalBackup {
 static String exportData(SharedPreferences p)throws JSONException{
  return new JSONObject().put("format","inktrail-android").put("version",1).put("library",new JSONObject(p.getString("library","{}"))).toString(2);
 }
 static JSONObject validate(String raw)throws JSONException{
  JSONObject doc=new JSONObject(raw);if(!"inktrail-android".equals(doc.optString("format"))||doc.optInt("version")!=1)throw new JSONException("Unsupported backup");
  JSONObject source=doc.getJSONObject("library"),out=new JSONObject();if(source.length()>10000)throw new JSONException("Too many series");
  Iterator<String> keys=source.keys();while(keys.hasNext()){
   String key=keys.next();JSONObject row=source.getJSONObject(key);String host=row.getString("host"),path=row.getString("path"),title=row.getString("title"),last=row.getString("last");
   if(!ApprovedHosts.valid(host)||!key.startsWith(host+"/")||!path.startsWith("/")||path.length()>4096||key.length()>4096||!path.startsWith(key.substring(host.length()))||title.trim().isEmpty()||title.length()>512||!chapter(last))throw new JSONException("Invalid series");
   JSONArray history=row.getJSONArray("history");if(history.length()>20000)throw new JSONException("Too many chapters");
   JSONArray clean=new JSONArray();Set<String> seen=new HashSet<>();for(int i=0;i<history.length();i++){String n=history.getString(i);if(!chapter(n))throw new JSONException("Invalid chapter");if(seen.add(n))clean.put(n);}
   if(seen.add(last))clean.put(last);
   JSONObject item=new JSONObject().put("host",host).put("path",path).put("title",title).put("last",last).put("history",clean).put("updated",Math.max(0,row.optLong("updated")));
   item.put("tags",LibraryStore.cleanTags(LibraryStore.tags(row)));
   item.put("status",LibraryStore.status(row));
   item.put("favorite",row.optBoolean("favorite",false));
   String cp=row.optString("correctedPath"),cn=row.optString("correctedChapter");if(cp.startsWith("/")&&cp.length()<=4096&&chapter(cn)){item.put("correctedPath",cp);item.put("correctedChapter",cn);}
   out.put(key,item);
  }return out;
 }
 static boolean chapter(String n){return n.matches("[0-9]{1,18}(?:\\.[0-9]{1,12})?");}
}
