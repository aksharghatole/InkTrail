package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
import java.util.*;
public final class LibraryStore {
 static synchronized void record(SharedPreferences p,String host,String path,int marker,String chapter){
  String series=path.substring(0,marker).replaceAll("/+$","");
  if(series.isEmpty())return;
  String key=host+series;
  try{
   JSONObject all=new JSONObject(p.getString("library","{}"));
   JSONObject row=all.optJSONObject(key);
   if(row==null)row=new JSONObject();
   if(path.equals(row.optString("correctedPath")))chapter=row.optString("correctedChapter",chapter);
   if(chapter.equals(row.optString("last"))&&path.equals(row.optString("path")))return;
   JSONArray history=row.optJSONArray("history");if(history==null)history=new JSONArray();
   boolean known=false;for(int i=0;i<history.length();i++)if(chapter.equals(history.optString(i)))known=true;
   if(!known)history.put(chapter);
   String slug=series.substring(series.lastIndexOf('/')+1);
   if(!row.has("title"))row.put("title",slug.replaceAll("[-_]"," "));row.put("host",host);row.put("last",chapter);row.put("path",path);row.put("history",history);row.put("updated",System.currentTimeMillis());
   all.put(key,row);p.edit().putString("library",all.toString()).apply();
  }catch(JSONException ignored){}
 }
 static synchronized boolean rename(SharedPreferences p,String key,String title){
  title=title.trim();if(title.isEmpty()||title.length()>180)return false;
  try{JSONObject all=new JSONObject(p.getString("library","{}"));JSONObject row=all.optJSONObject(key);if(row==null)return false;if(title.equals(row.optString("title")))return true;row.put("title",title);p.edit().putString("library",all.toString()).apply();return true;}catch(JSONException e){return false;}
 }
 static synchronized boolean delete(SharedPreferences p,String key){
  try{JSONObject all=new JSONObject(p.getString("library","{}"));if(all.remove(key)==null)return false;p.edit().putString("library",all.toString()).apply();return true;}catch(JSONException e){return false;}
 }
 static synchronized boolean correct(SharedPreferences p,String key,String chapter){
  chapter=chapter.trim();if(!chapter.matches("[0-9]{1,9}(?:\\.[0-9]{1,6})?"))return false;
  try{JSONObject all=new JSONObject(p.getString("library","{}"));JSONObject row=all.optJSONObject(key);if(row==null)return false;
   String old=row.optString("last");if(old.equals(chapter))return true;
   JSONArray prior=row.optJSONArray("history"),next=new JSONArray();Set<String> seen=new HashSet<>();
   for(int i=0;i<prior.length();i++){String value=prior.optString(i);if(value.equals(old))value=chapter;if(seen.add(value))next.put(value);}
   if(seen.add(chapter))next.put(chapter);
   row.put("history",next);row.put("last",chapter);row.put("correctedPath",row.optString("path"));row.put("correctedChapter",chapter);
   p.edit().putString("library",all.toString()).apply();return true;
  }catch(JSONException e){return false;}
 }
 static synchronized boolean favorite(SharedPreferences p,String key,boolean favorite){
 try{JSONObject all=new JSONObject(p.getString("library","{}"));JSONObject row=all.optJSONObject(key);if(row==null)return false;if(row.optBoolean("favorite")==favorite)return true;row.put("favorite",favorite);p.edit().putString("library",all.toString()).apply();return true;}catch(JSONException e){return false;}
 }
 static final String[] STATUSES={"Reading","Completed","On hold","Planned","Dropped"};
 static String status(JSONObject row){String value=row.optString("status","Reading");return Arrays.asList(STATUSES).contains(value)?value:"Reading";}
 static synchronized boolean setStatus(SharedPreferences p,String key,String value){
 if(!Arrays.asList(STATUSES).contains(value))return false;
 try{JSONObject all=new JSONObject(p.getString("library","{}"));JSONObject row=all.optJSONObject(key);if(row==null)return false;if(status(row).equals(value))return true;row.put("status",value);p.edit().putString("library",all.toString()).apply();return true;}catch(JSONException e){return false;}
 }
 static JSONArray cleanTags(String raw){
 JSONArray out=new JSONArray();Set<String> seen=new HashSet<>();for(String part:raw.split(",")){String tag=java.text.Normalizer.normalize(part.trim(),java.text.Normalizer.Form.NFKC);if(tag.isEmpty()||tag.length()>32||tag.matches(".*[\\p{Cc}\\p{Cf},].*"))continue;if(seen.add(tag.toLowerCase(Locale.ROOT)))out.put(tag);if(out.length()==12)break;}return out;
 }
 static String tags(JSONObject row){JSONArray a=row.optJSONArray("tags");if(a==null)return "";StringBuilder b=new StringBuilder();for(int i=0;i<a.length();i++){if(i>0)b.append(", ");b.append(a.optString(i));}return b.toString();}
 static synchronized boolean setTags(SharedPreferences p,String key,String raw){
 try{JSONObject all=new JSONObject(p.getString("library","{}"));JSONObject row=all.optJSONObject(key);if(row==null)return false;JSONArray next=cleanTags(raw);JSONArray prior=row.optJSONArray("tags");if(next.toString().equals(prior==null?"[]":prior.toString()))return true;row.put("tags",next);p.edit().putString("library",all.toString()).apply();return true;}catch(JSONException e){return false;}
 }
 static List<JSONObject> rows(SharedPreferences p){
  List<JSONObject> rows=new ArrayList<>();
  try{JSONObject all=new JSONObject(p.getString("library","{}"));Iterator<String> keys=all.keys();while(keys.hasNext()){String key=keys.next();JSONObject row=all.optJSONObject(key);if(row!=null){row.put("key",key);rows.add(row);}}}catch(JSONException ignored){}
  rows.sort((a,b)->{int f=Boolean.compare(b.optBoolean("favorite"),a.optBoolean("favorite"));return f!=0?f:Long.compare(b.optLong("updated"),a.optLong("updated"));});return rows;
 }
}
