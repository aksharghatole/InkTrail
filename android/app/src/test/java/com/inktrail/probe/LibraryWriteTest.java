package com.inktrail.probe;
import android.content.SharedPreferences;
import org.junit.Test;
import java.lang.reflect.Proxy;
import static org.junit.Assert.*;
public class LibraryWriteTest {
 @Test public void unchangedEditsNeverRequestEditor(){
 String data="{\"comick.art/comic/example\":{\"title\":\"Example\",\"favorite\":true,\"status\":\"On hold\",\"tags\":[\"Action\"]}}";
 SharedPreferences prefs=(SharedPreferences)Proxy.newProxyInstance(SharedPreferences.class.getClassLoader(),new Class[]{SharedPreferences.class},(proxy,method,args)->{
 if(method.getName().equals("getString"))return data;
 if(method.getName().equals("getBoolean")&&SQLiteActivation.ACTIVE.equals(args[0]))return false;
 throw new AssertionError("Unexpected preference operation: "+method.getName());
 });
 String key="comick.art/comic/example";
 assertTrue(LibraryStore.rename(prefs,key," Example "));
 assertTrue(LibraryStore.favorite(prefs,key,true));
 assertTrue(LibraryStore.setStatus(prefs,key,"On hold"));
 assertTrue(LibraryStore.setTags(prefs,key,"Action, action"));
 }
}
