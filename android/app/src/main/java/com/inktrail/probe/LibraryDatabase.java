package com.inktrail.probe;
import android.content.Context;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.content.ContentValues;
import android.database.Cursor;
import org.json.*;
import java.util.Iterator;
/** Staging database. Not used by live tracking until migration verification is complete. */
final class LibraryDatabase extends SQLiteOpenHelper {
 LibraryDatabase(Context context){super(context,"inktrail-library.db",null,1);}
 @Override public void onCreate(SQLiteDatabase db){
 db.execSQL("CREATE TABLE series (series_key TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL, updated INTEGER NOT NULL, favorite INTEGER NOT NULL)");
 db.execSQL("CREATE INDEX series_order ON series(favorite DESC, updated DESC, series_key)");
 }
 @Override public void onUpgrade(SQLiteDatabase db,int oldVersion,int newVersion){throw new IllegalStateException("Unsupported schema upgrade");}
 void importSnapshot(JSONObject source)throws JSONException{
 SQLiteDatabase db=getWritableDatabase();db.beginTransaction();
 try{db.delete("series",null,null);Iterator<String> keys=source.keys();while(keys.hasNext()){String key=keys.next();JSONObject row=source.getJSONObject(key);ContentValues values=new ContentValues();values.put("series_key",key);values.put("payload",row.toString());values.put("updated",row.optLong("updated"));values.put("favorite",row.optBoolean("favorite")?1:0);db.insertOrThrow("series",null,values);}db.setTransactionSuccessful();}finally{db.endTransaction();}
 }
 JSONObject snapshot()throws JSONException{
 JSONObject result=new JSONObject();try(Cursor cursor=getReadableDatabase().query("series",new String[]{"series_key","payload"},null,null,null,null,"favorite DESC, updated DESC, series_key")){while(cursor.moveToNext())result.put(cursor.getString(0),new JSONObject(cursor.getString(1)));}return result;
 }
 JSONObject get(String key)throws JSONException{
 try(Cursor c=getReadableDatabase().query("series",new String[]{"payload"},"series_key = ?",new String[]{key},null,null,null)){return c.moveToFirst()?new JSONObject(c.getString(0)):null;}
 }
 void put(String key,JSONObject row){
 ContentValues values=new ContentValues();values.put("series_key",key);values.put("payload",row.toString());values.put("updated",row.optLong("updated"));values.put("favorite",row.optBoolean("favorite")?1:0);
 if(getWritableDatabase().insertWithOnConflict("series",null,values,SQLiteDatabase.CONFLICT_REPLACE)==-1)throw new android.database.SQLException("Series write failed");
 }
 boolean remove(String key){return getWritableDatabase().delete("series","series_key = ?",new String[]{key})>0;}
}
