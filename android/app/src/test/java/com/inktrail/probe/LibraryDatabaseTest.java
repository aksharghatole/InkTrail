package com.inktrail.probe;
import android.content.Context;
import org.json.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class LibraryDatabaseTest {
 Context context; LibraryDatabase db;
 @Before public void setup(){context=RuntimeEnvironment.getApplication();context.deleteDatabase("inktrail-library.db");db=new LibraryDatabase(context);}
 @After public void cleanup(){db.close();context.deleteDatabase("inktrail-library.db");}
 JSONObject sample()throws Exception{return new JSONObject().put("comick.art/comic/example",new JSONObject().put("title","Example").put("last","10.5").put("history",new JSONArray().put("9").put("10.5")).put("favorite",true).put("updated",123).put("tags",new JSONArray().put("Action")).put("status","On hold"));}
 @Test public void roundTripAndReopen()throws Exception{JSONObject source=sample();db.importSnapshot(source);db.close();db=new LibraryDatabase(context);JSONObject actual=db.snapshot();assertEquals(source.length(),actual.length());JSONObject row=actual.getJSONObject("comick.art/comic/example");assertEquals("10.5",row.getString("last"));assertEquals("Example",row.getString("title"));assertEquals("On hold",row.getString("status"));assertTrue(row.getBoolean("favorite"));assertEquals(123,row.getLong("updated"));assertEquals("[\"9\",\"10.5\"]",row.getJSONArray("history").toString());assertEquals("Action",row.getJSONArray("tags").getString(0));}
 @Test public void invalidSnapshotRollsBack()throws Exception{db.importSnapshot(sample());try{db.importSnapshot(new JSONObject().put("invalid",7));fail("Expected invalid snapshot");}catch(JSONException expected){}assertEquals("10.5",db.snapshot().getJSONObject("comick.art/comic/example").getString("last"));}
 @Test public void replacementAndEmptySnapshot()throws Exception{db.importSnapshot(sample());db.importSnapshot(new JSONObject().put("other",new JSONObject().put("title","Other")));assertFalse(db.snapshot().has("comick.art/comic/example"));assertTrue(db.snapshot().has("other"));db.importSnapshot(new JSONObject());assertEquals(0,db.snapshot().length());}
 @Test public void migrationPreservesLegacyAndVerifiesSnapshot()throws Exception{
 android.content.SharedPreferences prefs=context.getSharedPreferences("migration-test",0);String original=sample().toString();prefs.edit().putString("library",original).commit();
 assertTrue(LibraryMigration.stage(prefs,db));assertEquals(original,prefs.getString("library",""));assertTrue(LibraryMigration.equivalent(sample(),db.snapshot()));
 assertTrue(LibraryMigration.stage(prefs,db));assertEquals(1,db.snapshot().length());
 }
 @Test public void malformedLegacyLeavesExistingDatabaseUntouched()throws Exception{
 db.importSnapshot(sample());android.content.SharedPreferences prefs=context.getSharedPreferences("migration-test",0);prefs.edit().putString("library","not json").commit();
 try{LibraryMigration.stage(prefs,db);fail("Expected malformed JSON");}catch(JSONException expected){}
 assertEquals("not json",prefs.getString("library",""));assertTrue(LibraryMigration.equivalent(sample(),db.snapshot()));
 }
 @Test public void equivalenceIgnoresObjectOrderButNotHistoryOrder()throws Exception{
 assertTrue(LibraryMigration.equivalent(new JSONObject("{\"a\":1,\"b\":2}"),new JSONObject("{\"b\":2,\"a\":1}")));
 assertFalse(LibraryMigration.equivalent(new JSONArray("[1,2]"),new JSONArray("[2,1]")));
 assertFalse(LibraryMigration.equivalent(new JSONObject("{\"a\":1}"),new JSONObject("{\"a\":2}")));
 }
 @Test public void individualWritesPreserveOtherSeries()throws Exception{
 db.importSnapshot(sample());String key="comick.art/comic/example";JSONObject before=db.get(key);
 db.put("other",new JSONObject().put("last","1"));db.put("other",new JSONObject().put("last","2"));
 assertEquals("2",db.get("other").getString("last"));assertTrue(LibraryMigration.equivalent(before,db.get(key)));
 assertTrue(db.remove("other"));assertFalse(db.remove("other"));assertNull(db.get("other"));assertEquals(1,db.snapshot().length());
 }
 @Test public void keysAreLiteralAndMissingRowsReturnNull()throws Exception{
 String key="x' OR 1=1 --";db.importSnapshot(sample());assertNull(db.get(key));db.put(key,new JSONObject().put("last","3"));assertEquals("3",db.get(key).getString("last"));assertTrue(db.remove(key));assertEquals(1,db.snapshot().length());
 }
 @Test public void activationDoesNotReimportStaleLegacyOnRestart()throws Exception{
 android.content.SharedPreferences prefs=context.getSharedPreferences("activation-test",0);String original=sample().toString();prefs.edit().clear().putString("library",original).commit();
 assertTrue(SQLiteActivation.activate(prefs,db));assertTrue(prefs.getBoolean(SQLiteActivation.ACTIVE,false));
 db.put("new",new JSONObject().put("last","20"));db.close();db=new LibraryDatabase(context);
 assertTrue(SQLiteActivation.activate(prefs,db));assertEquals("20",db.get("new").getString("last"));assertEquals(original,prefs.getString("library",""));
 }
 @Test public void malformedLegacyNeverActivates()throws Exception{
 android.content.SharedPreferences prefs=context.getSharedPreferences("activation-invalid",0);prefs.edit().clear().putString("library","broken").commit();
 try{SQLiteActivation.activate(prefs,db);fail("Expected invalid legacy");}catch(JSONException expected){}
 assertFalse(prefs.getBoolean(SQLiteActivation.ACTIVE,false));assertEquals("broken",prefs.getString("library",""));
 }
 @Test public void activatedStorageRoutesWritesAndRestoreToDatabase()throws Exception{
 android.content.SharedPreferences prefs=context.getSharedPreferences("dispatch-test",0);String original=sample().toString();prefs.edit().clear().putString("library",original).commit();
 assertTrue(SQLiteActivation.activate(prefs,db));LibraryStorage storage=new LibraryStorage(prefs,db);String before=storage.revision();String cacheBefore=storage.cacheRevision();
 storage.put("new",new JSONObject().put("last","42"));assertEquals("42",storage.get("new").getString("last"));assertNotEquals(cacheBefore,storage.cacheRevision());assertEquals(storage.cacheRevision(),storage.cacheRevision());assertEquals(original,prefs.getString("library",""));assertEquals(1,prefs.getLong("library_revision",0));
 assertFalse(storage.restoreIfUnchanged(before,"{}"));assertTrue(storage.remove("new"));assertTrue(storage.restoreIfUnchanged(storage.revision(),"{}"));assertEquals(0,db.snapshot().length());assertEquals(original,prefs.getString("library",""));
 }
 @Test public void unactivatedBackendIsRejected(){
 android.content.SharedPreferences prefs=context.getSharedPreferences("dispatch-invalid",0);prefs.edit().clear().commit();
 try{new LibraryStorage(prefs,db);fail("Expected activation guard");}catch(IllegalStateException expected){}
 }
 @Test public void activeMarkerWithoutBackendRejectsLegacyFallback(){
 android.content.SharedPreferences prefs=context.getSharedPreferences("missing-backend-test",0);prefs.edit().clear().putBoolean(SQLiteActivation.ACTIVE,true).commit();
 try{new LibraryStorage(prefs);fail("Expected unavailable backend");}catch(IllegalStateException expected){}
 }
 @Test public void missingActiveDatabaseIsNotRecreated(){
 db.close();context.deleteDatabase("inktrail-library.db");
 android.content.SharedPreferences prefs=context.getSharedPreferences("missing-db-test",0);prefs.edit().clear().putBoolean(SQLiteActivation.ACTIVE,true).commit();
 try{LibraryStorage.initialize(context,prefs);fail("Expected missing database");}catch(IllegalStateException expected){}
 assertFalse(context.getDatabasePath("inktrail-library.db").exists());
 }
}
