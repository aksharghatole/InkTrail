package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
/** Storage boundary with explicit database backend injection. */
final class LibraryStorage {
 private final SharedPreferences prefs;
 private final LibraryDatabase db;
 private static SharedPreferences livePrefs;
 private static LibraryDatabase liveDb;
 static void initialize(android.content.Context context,SharedPreferences prefs){
 synchronized(LibraryStore.class){
 if(livePrefs==prefs&&liveDb!=null)return;
 if(prefs.getBoolean(SQLiteActivation.ACTIVE,false)&&!context.getDatabasePath("inktrail-library.db").isFile())throw new IllegalStateException("Active library database missing");
 LibraryDatabase candidate=new LibraryDatabase(context.getApplicationContext());
 try{if(!SQLiteActivation.activate(prefs,candidate))throw new IllegalStateException("Library migration failed");livePrefs=prefs;liveDb=candidate;}
 catch(JSONException|RuntimeException e){candidate.close();throw new IllegalStateException("Library storage unavailable",e);}
 }
 }
 private static LibraryDatabase backend(SharedPreferences prefs){synchronized(LibraryStore.class){if(livePrefs==prefs&&liveDb!=null)return liveDb;if(prefs.getBoolean(SQLiteActivation.ACTIVE,false))throw new IllegalStateException("Active library backend unavailable");return null;}}
 LibraryStorage(SharedPreferences prefs){this(prefs,backend(prefs));}
 LibraryStorage(SharedPreferences prefs,LibraryDatabase db){this.prefs=prefs;this.db=db;if(db!=null&&!prefs.getBoolean(SQLiteActivation.ACTIVE,false))throw new IllegalStateException("Database not activated");}
 String revision(){if(db==null)return prefs.getString("library","{}");try{return db.snapshot().toString();}catch(JSONException e){throw new IllegalStateException("Cannot read library",e);}}
 String cacheRevision(){return db==null?revision():"sqlite:"+prefs.getLong("library_revision",0);}
 JSONObject snapshot()throws JSONException{return db==null?new JSONObject(revision()):db.snapshot();}
 private void changed(){prefs.edit().putLong("library_revision",prefs.getLong("library_revision",0)+1).apply();}
 boolean restoreIfUnchanged(String expected,String payload){synchronized(LibraryStore.class){if(!expected.equals(revision()))return false;if(db==null){prefs.edit().putString("library",payload).remove("result").apply();return true;}try{db.importSnapshot(new JSONObject(payload));changed();prefs.edit().remove("result").apply();return true;}catch(JSONException|android.database.SQLException e){return false;}}}
 void replace(JSONObject all){if(db==null){prefs.edit().putString("library",all.toString()).apply();return;}try{db.importSnapshot(all);changed();}catch(JSONException e){throw new IllegalArgumentException("Invalid snapshot",e);}}
 JSONObject get(String key)throws JSONException{return db==null?snapshot().optJSONObject(key):db.get(key);}
 void put(String key,JSONObject row)throws JSONException{if(db!=null){db.put(key,row);changed();return;}JSONObject all=snapshot();all.put(key,row);replace(all);}
 boolean remove(String key)throws JSONException{if(db!=null){boolean removed=db.remove(key);if(removed)changed();return removed;}JSONObject all=snapshot();if(all.remove(key)==null)return false;replace(all);return true;}
}
