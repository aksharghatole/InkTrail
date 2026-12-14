package com.inktrail.probe;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;
import java.util.Arrays;
public class GroupProgressTest {
 @Test public void combinesNumericHistoryWithoutUnrelatedSources()throws Exception{
 String id="12345678-1234-1234-1234-123456789abc";
 JSONObject a=new JSONObject().put("groupId",id).put("history",new JSONArray().put("9").put("10.0"));
 JSONObject b=new JSONObject().put("groupId",id).put("history",new JSONArray().put("10").put("10.5"));
 JSONObject c=new JSONObject().put("history",new JSONArray().put("99"));
 assertEquals(Arrays.asList("10.5","10","9"),GroupProgress.chapters(a,Arrays.asList(a,b,c)));
 assertEquals(Arrays.asList("99"),GroupProgress.chapters(c,Arrays.asList(a,b,c)));
 }
}
