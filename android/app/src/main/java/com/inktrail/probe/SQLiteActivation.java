package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
/** Activation protocol. Call under the same lock as library mutations. */
final class SQLiteActivation {
 static final String ACTIVE="library_sqlite_active_v1";
 static boolean activate(SharedPreferences prefs,LibraryDatabase db)throws JSONException{
 synchronized(LibraryStore.class){
 // Once active, never reimport the potentially stale legacy snapshot.
 if(prefs.getBoolean(ACTIVE,false)){db.snapshot();return true;}
 if(!LibraryMigration.stage(prefs,db))return false;
 if(prefs.edit().putBoolean(ACTIVE,true).commit())return true;
 // A failed commit may still change the in-memory preference.
 prefs.edit().remove(ACTIVE).commit();
 return false;
 }
 }
}
