package com.inktrail.probe;
import android.content.SharedPreferences;
import org.json.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk=28)
public class MangaGroupsTest {
 @Test public void linkAndUnlinkPreserveSourceProgress()throws Exception{
 SharedPreferences p=RuntimeEnvironment.getApplication().getSharedPreferences("groups-test",0);p.edit().clear().commit();
 LibraryStorage s=new LibraryStorage(p);s.put("a",new JSONObject().put("host","a.org").put("last","10"));s.put("b",new JSONObject().put("host","b.org").put("last","20"));
 assertTrue(MangaGroups.link(p,"a","b"));String id=s.get("a").getString("groupId");assertTrue(MangaGroups.validId(id));assertEquals(id,s.get("b").getString("groupId"));assertEquals("10",s.get("a").getString("last"));assertEquals("20",s.get("b").getString("last"));
 assertTrue(MangaGroups.unlink(p,"a"));assertFalse(s.get("a").has("groupId"));assertFalse(s.get("b").has("groupId"));
 }
}
