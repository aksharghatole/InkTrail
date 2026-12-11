package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
import java.util.Iterator;
/** Explicit staging operation; never changes the authoritative preferences. */
final class LibraryMigration {
 static boolean stage(SharedPreferences prefs,LibraryDatabase db)throws JSONException{
 String original=prefs.getString("library","{}");
 JSONObject source=new JSONObject(original);
 db.importSnapshot(source);
 return equivalent(source,db.snapshot())&&original.equals(prefs.getString("library","{}"));
 }
 static boolean equivalent(Object a,Object b)throws JSONException{
 if(a instanceof JSONObject&&b instanceof JSONObject){
 JSONObject x=(JSONObject)a,y=(JSONObject)b;if(x.length()!=y.length())return false;
 Iterator<String> keys=x.keys();while(keys.hasNext()){String key=keys.next();if(!y.has(key)||!equivalent(x.get(key),y.get(key)))return false;}return true;
 }
 if(a instanceof JSONArray&&b instanceof JSONArray){
 JSONArray x=(JSONArray)a,y=(JSONArray)b;if(x.length()!=y.length())return false;
 for(int i=0;i<x.length();i++)if(!equivalent(x.get(i),y.get(i)))return false;return true;
 }
 return a==null?b==null:a.equals(b);
 }
}
