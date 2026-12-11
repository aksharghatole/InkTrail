package com.inktrail.probe;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;
public class LocalBackupTest {
 JSONObject row()throws Exception{return new JSONObject().put("host","comick.art").put("title","Example").put("path","/comic/example/chapter-10").put("last","10").put("history",new JSONArray().put("9").put("10").put("10")).put("favorite",true).put("status","On hold").put("tags",new JSONArray().put("Action").put("action"));}
 String doc(JSONObject row)throws Exception{return new JSONObject().put("format","inktrail-android").put("version",1).put("library",new JSONObject().put("comick.art/comic/example",row)).toString();}
 @Test public void preservesMetadataAndDeduplicates()throws Exception{JSONObject result=LocalBackup.validate(doc(row())).getJSONObject("comick.art/comic/example");assertEquals(2,result.getJSONArray("history").length());assertTrue(result.getBoolean("favorite"));assertEquals("On hold",result.getString("status"));assertEquals(1,result.getJSONArray("tags").length());}
 @Test(expected=JSONException.class) public void rejectsOtherSeries()throws Exception{LocalBackup.validate(doc(row().put("path","/comic/example2/chapter-10")));}
 @Test(expected=JSONException.class) public void rejectsBadHost()throws Exception{LocalBackup.validate(doc(row().put("host","evil.example")));}
 @Test(expected=JSONException.class) public void rejectsBadChapter()throws Exception{LocalBackup.validate(doc(row().put("last","unknown")));}
 @Test(expected=JSONException.class) public void rejectsWrongFormat()throws Exception{LocalBackup.validate("{}");}
 @Test public void dropsUnrelatedCorrection()throws Exception{JSONObject result=LocalBackup.validate(doc(row().put("correctedPath","/other/chapter-2").put("correctedChapter","2"))).getJSONObject("comick.art/comic/example");assertFalse(result.has("correctedPath"));}
}
