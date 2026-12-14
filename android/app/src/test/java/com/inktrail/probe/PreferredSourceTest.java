package com.inktrail.probe;
import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;
import java.util.Arrays;
public class PreferredSourceTest {
 @Test public void preferenceMustStillBelongToGroup()throws Exception{
 String id="12345678-1234-1234-1234-123456789abc";
 JSONObject a=new JSONObject().put("key","a").put("groupId",id),b=new JSONObject().put("key","b").put("groupId",id),c=new JSONObject().put("key","c");
 assertSame(b,PreferredSource.resolve(a,Arrays.asList(a,b,c),"b"));
 assertSame(a,PreferredSource.resolve(a,Arrays.asList(a,b,c),"c"));
 assertSame(a,PreferredSource.resolve(a,Arrays.asList(a,c),"b"));
 }
}
