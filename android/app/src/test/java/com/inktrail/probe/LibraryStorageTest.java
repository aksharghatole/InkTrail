package com.inktrail.probe;
import android.content.SharedPreferences;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import static org.junit.Assert.*;
@RunWith(RobolectricTestRunner.class)
@Config(sdk=28)
public class LibraryStorageTest {
 @Test public void staleRestoreCannotOverwriteNewLibrary()throws Exception{
 SharedPreferences p=RuntimeEnvironment.getApplication().getSharedPreferences("storage-test",0);
 p.edit().clear().putString("result","detected").commit();
 LibraryStorage storage=new LibraryStorage(p);String revision=storage.revision();
 storage.replace(new org.json.JSONObject().put("new",new org.json.JSONObject()));
 assertFalse(storage.restoreIfUnchanged(revision,"{}"));assertTrue(storage.snapshot().has("new"));assertEquals("detected",p.getString("result",""));
 assertTrue(storage.restoreIfUnchanged(storage.revision(),"{}"));assertEquals(0,storage.snapshot().length());assertFalse(p.contains("result"));
 }
}
