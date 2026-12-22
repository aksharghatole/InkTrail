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

 @Test public void linkedSourceDisplayKeepsEachRestoredAlternativeTitle()throws Exception{
 String id="12345678-1234-1234-1234-123456789abc";
 JSONObject a=new JSONObject().put("groupId",id).put("title","Moon Story").put("host","a.org").put("aliases",MangaAliases.clean("月の物語"));
 JSONObject b=new JSONObject().put("groupId",id).put("title","Lunar Tale").put("host","b.org").put("aliases",MangaAliases.clean("月の物語"));
 JSONObject archive=new JSONObject().put("format","inktrail-android").put("version",1).put("library",new JSONObject().put("a.org/moon",a.put("path","/moon/chapter-1").put("last","1").put("history",new org.json.JSONArray().put("1"))).put("b.org/lunar",b.put("path","/lunar/chapter-1").put("last","1").put("history",new org.json.JSONArray().put("1"))));
 JSONObject restored=LocalBackup.validate(archive.toString());
 JSONObject first=restored.getJSONObject("a.org/moon"),second=restored.getJSONObject("b.org/lunar");
 assertEquals(Arrays.asList(first,second),GroupedRows.members(first,Arrays.asList(first,second)));
 assertEquals("月の物語",MangaAliases.text(first));
 assertEquals("月の物語",MangaAliases.text(second));
 assertEquals("Moon Story",first.getString("title"));
 assertEquals("Lunar Tale",second.getString("title"));
 }
}
