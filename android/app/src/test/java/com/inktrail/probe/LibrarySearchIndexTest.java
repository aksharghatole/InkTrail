package com.inktrail.probe;
import org.junit.Test;
import static org.junit.Assert.*;
import org.json.JSONObject;
import java.util.Arrays;
public class LibrarySearchIndexTest {
 @Test public void combinesFiltersAndPreservesOrder() throws Exception {
 JSONObject a=new JSONObject("{\"title\":\"Moon\",\"host\":\"example.org\",\"favorite\":true,\"status\":\"Reading\",\"tags\":[\"Fantasy\"]}");
 JSONObject b=new JSONObject("{\"title\":\"Moon Two\",\"host\":\"other.org\",\"status\":\"Completed\"}");
 LibrarySearchIndex index=new LibrarySearchIndex(Arrays.asList(a,b));
 assertEquals(Arrays.asList(a,b),index.match("MOON",null,false));
 assertEquals(Arrays.asList(a),index.match("fantasy","Reading",true));
 assertEquals(Arrays.asList(b),index.match("other.org","Completed",false));
 assertTrue(index.match("moon","Completed",true).isEmpty());
 }
}
