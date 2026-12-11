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
}
