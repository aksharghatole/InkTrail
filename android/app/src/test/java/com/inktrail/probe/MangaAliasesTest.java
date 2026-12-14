package com.inktrail.probe;
import org.json.*;
import org.junit.Test;
import static org.junit.Assert.*;
import java.util.Arrays;
public class MangaAliasesTest {
 @Test public void aliasesMatchAcrossHostsAndDeduplicate()throws Exception{
 JSONObject a=new JSONObject().put("title","Moon Story").put("host","a.org").put("aliases",MangaAliases.clean("Lunar Tale\nlunar tale\n"));
 JSONObject b=new JSONObject().put("title","Lunar Tale").put("host","b.org");
 assertEquals(1,a.getJSONArray("aliases").length());assertEquals(Arrays.asList(b),CrossSiteCandidates.find(a,Arrays.asList(a,b)));
 assertEquals(Arrays.asList(a),CrossSiteCandidates.find(b,Arrays.asList(a,b)));
 }
}
