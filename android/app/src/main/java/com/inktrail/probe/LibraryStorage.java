package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
/** Storage boundary; preferences remain authoritative until verified activation. */
final class LibraryStorage {
 private final SharedPreferences prefs;
 LibraryStorage(SharedPreferences prefs){this.prefs=prefs;}
 JSONObject snapshot()throws JSONException{return new JSONObject(prefs.getString("library","{}"));}
 void replace(JSONObject all){prefs.edit().putString("library",all.toString()).apply();}
}
