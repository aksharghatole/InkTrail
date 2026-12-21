package com.inktrail.probe;
import org.junit.Test;
import static org.junit.Assert.*;
import org.json.JSONObject;
import java.util.Arrays;
public class LibrarySearchIndexTest {
 @Test public void combinesFiltersAndPreservesOrder() throws Exception {
  JSONObject a=new JSONObject("{\\"title\\":\\"Moon\\",\\"host\\":\\"example.org\\",\\"favorite\\":true,\\"status\\":\\"Reading\\",\\"tags\\":[\\"Fantasy\\"]}");
  JSONObject b=new JSONObject("{\\"title\\":\\"Moon Two\\",\\"host\\":\\"other.org\\",\\"status\\":\\"Completed\\"}");
  LibrarySearchIndex index=new LibrarySearchIndex(Arrays.asList(a,b));
  assertEquals(Arrays.asList(a,b),index.match("MOON",null,false));
  assertEquals(Arrays.asList(a),index.match("fantasy","Reading",true));
  assertEquals(Arrays.asList(b),index.match("other.org","Completed",false));
  assertTrue(index.match("moon","Completed",true).isEmpty());
 }

 @Test public void alternativeTitlesAreSearchableAfterBackupRestore() throws Exception {
  JSONObject row=new JSONObject().put("title","Moon Story").put("host","comick.art").put("path","/moon/chapter-1").put("last","1").put("history",new org.json.JSONArray().put("1")).put("aliases",MangaAliases.clean("月の物語\\nLunar Tale"));
  JSONObject archive=new JSONObject().put("format","inktrail-android").put("version",1).put("library",new JSONObject().put("comick.art/moon",row));
  JSONObject restored=LocalBackup.validate(archive.toString()).getJSONObject("comick.art/moon");
  LibrarySearchIndex index=new LibrarySearchIndex(Arrays.asList(restored));
  assertEquals(Arrays.asList(restored),index.match("lunar tale",null,false));
  assertEquals(Arrays.asList(restored),index.match("月の物語",null,false));
  assertTrue(index.match("unrelated title",null,false).isEmpty());
 }
}
