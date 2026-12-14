package com.inktrail.probe;
import java.util.*;
import java.math.BigDecimal;
import org.json.*;
final class GroupProgress {
 static List<String> chapters(JSONObject source,List<JSONObject> rows){
 String id=source.optString("groupId");TreeSet<BigDecimal> numbers=new TreeSet<>(Collections.reverseOrder());
 for(JSONObject row:rows){if(row!=source&&(!MangaGroups.validId(id)||!id.equals(row.optString("groupId"))))continue;
 JSONArray history=row.optJSONArray("history");if(history==null)continue;
 for(int i=0;i<history.length();i++){String chapter=history.optString(i);if(LocalBackup.chapter(chapter))numbers.add(new BigDecimal(chapter));}}
 List<String> result=new ArrayList<>();for(BigDecimal n:numbers)result.add(n.stripTrailingZeros().toPlainString());return result;
 }
}
