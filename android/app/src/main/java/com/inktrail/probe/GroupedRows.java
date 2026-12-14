package com.inktrail.probe;
import java.util.*;
import org.json.JSONObject;
final class GroupedRows {
 static List<JSONObject> collapse(List<JSONObject> rows){
 List<JSONObject> result=new ArrayList<>();Set<String> seen=new HashSet<>();
 for(JSONObject row:rows){String id=row.optString("groupId");if(!MangaGroups.validId(id)||seen.add(id))result.add(row);}
 return result;
 }
}
