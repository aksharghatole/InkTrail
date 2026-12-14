package com.inktrail.probe;
import java.util.Arrays;
import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;
public class GroupedRowsTest {
 @Test public void retainsFirstMatchingSourceAndIndependentRecords()throws Exception{
 String id="12345678-1234-1234-1234-123456789abc";
 JSONObject a=new JSONObject().put("groupId",id),b=new JSONObject().put("groupId",id),c=new JSONObject(),d=new JSONObject();
 assertEquals(Arrays.asList(a,c,d),GroupedRows.collapse(Arrays.asList(a,b,c,d)));
 assertEquals(Arrays.asList(b,c),GroupedRows.collapse(Arrays.asList(b,c)));
 assertEquals(Arrays.asList(a,b),GroupedRows.members(a,Arrays.asList(a,b,c,d)));
 assertEquals(Arrays.asList(c),GroupedRows.members(c,Arrays.asList(a,b,c,d)));
 }
}
