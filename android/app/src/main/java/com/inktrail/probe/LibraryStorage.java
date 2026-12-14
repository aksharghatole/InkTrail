package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
/** Storage boundary; preferences remain authoritative until verified activation. */
final class LibraryStorage {
 private final SharedPreferences prefs;
 LibraryStorage(SharedPreferences prefs){this.prefs=prefs;}
 String revision(){return prefs.getString("library","{}");}
 JSONObject snapshot()throws JSONException{return new JSONObject(revision());}
 boolean restoreIfUnchanged(String expected,String payload){synchronized(LibraryStore.class){if(!expected.equals(revision()))return false;prefs.edit().putString("library",payload).remove("result").apply();return true;}}
 void replace(JSONObject all){prefs.edit().putString("library",all.toString()).apply();}
 JSONObject get(String key)throws JSONException{return snapshot().optJSONObject(key);}
 void put(String key,JSONObject row)throws JSONException{JSONObject all=snapshot();all.put(key,row);replace(all);}
 boolean remove(String key)throws JSONException{JSONObject all=snapshot();if(all.remove(key)==null)return false;replace(all);return true;}
}
