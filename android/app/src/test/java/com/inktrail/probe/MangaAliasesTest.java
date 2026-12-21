package com.inktrail.probe;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;
import java.util.Arrays;
public class MangaAliasesTest {
 @Test public void aliasesMatchAcrossHostsAndDeduplicate()throws Exception{
 JSONObject a=new JSONObject().put("title","Moon Story").put("host","a.org").put("aliases",MangaAliases.clean("Lunar Tale\\nlunar tale\\n"));
 JSONObject b=new JSONObject().put("title","Lunar Tale").put("host","b.org");
 assertEquals(1,a.getJSONArray("aliases").length());assertEquals(Arrays.asList(b),CrossSiteCandidates.find(a,Arrays.asList(a,b)));
 assertEquals(Arrays.asList(a),CrossSiteCandidates.find(b,Arrays.asList(a,b)));
 }

 @Test public void unicodeAliasesSurviveBackupValidationWithoutCombiningSources()throws Exception{
 JSONObject a=new JSONObject().put("title","Moon Story").put("host","a.org").put("path","/moon/chapter-12").put("last","12").put("history",new JSONArray().put("12")).put("aliases",MangaAliases.clean("月の物語\\nＬｕｎａｒ Tale\\nlunar tale"));
 JSONObject b=new JSONObject().put("title","Other Story").put("host","b.org").put("path","/other/chapter-3").put("last","3").put("history",new JSONArray().put("3")).put("aliases",MangaAliases.clean("月の物語"));
 JSONObject archive=new JSONObject().put("format","inktrail-android").put("version",1).put("library",new JSONObject().put("a.org/moon",a).put("b.org/other",b));
 JSONObject restored=LocalBackup.validate(archive.toString());
 assertEquals(2,restored.length());
 JSONObject first=restored.getJSONObject("a.org/moon"),second=restored.getJSONObject("b.org/other");
 assertEquals("月の物語\\nLunar Tale",MangaAliases.text(first));
 assertEquals("12",first.getString("last"));assertEquals("3",second.getString("last"));
 assertEquals(Arrays.asList(second),CrossSiteCandidates.find(first,Arrays.asList(first,second)));
 assertFalse(first.has("groupId"));assertFalse(second.has("groupId"));
 archive.put("library",restored);
 assertEquals(MangaAliases.text(first),MangaAliases.text(LocalBackup.validate(archive.toString()).getJSONObject("a.org/moon")));
 }

 @Test public void collidingAliasesRemainSuggestionsAndNeverLinkSourcesAutomatically()throws Exception{
 JSONObject source=new JSONObject().put("title","Original").put("host","source.org").put("aliases",MangaAliases.clean("Shared Unicode タイトル"));
 JSONObject first=new JSONObject().put("title","First translation").put("host","one.org").put("aliases",MangaAliases.clean("Shared Unicode タイトル"));
 JSONObject second=new JSONObject().put("title","Second translation").put("host","two.org").put("aliases",MangaAliases.clean("Shared Unicode タイトル"));
 java.util.List<JSONObject> candidates=CrossSiteCandidates.find(source,Arrays.asList(source,first,second));
 assertEquals(Arrays.asList(first,second),candidates);
 assertFalse(source.has("groupId"));assertFalse(first.has("groupId"));assertFalse(second.has("groupId"));
 }
}
