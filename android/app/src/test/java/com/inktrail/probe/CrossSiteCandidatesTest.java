package com.inktrail.probe;
import java.util.Arrays;
import org.json.JSONObject;
import org.junit.Test;
import static org.junit.Assert.*;
public class CrossSiteCandidatesTest {
 private JSONObject row(String title,String host)throws Exception{return new JSONObject().put("title",title).put("host",host);}
 @Test public void exactNormalizedTitleAcrossHostsOnly()throws Exception{
 JSONObject a=row("Moon  Story","a.org"),b=row("moon story","b.org"),c=row("Moon Story","a.org"),d=row("Moon Story 2","c.org");
 assertEquals(Arrays.asList(b),CrossSiteCandidates.find(a,Arrays.asList(a,b,c,d)));
 }
 @Test public void separatorVariantsRankAfterExactMatches()throws Exception{
 JSONObject a=row("Moon-Story","a.org"),b=row("Moon Story","b.org"),c=row("Moon-Story","c.org"),d=row("Moon Story 2","d.org"),e=row("MoonStory","e.org");
 assertEquals(Arrays.asList(c,b),CrossSiteCandidates.find(a,Arrays.asList(b,c,d,e)));
 }
}
