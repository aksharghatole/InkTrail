package com.inktrail.probe;
import java.util.*;
import org.json.JSONObject;
final class GroupedRows {
 static List<JSONObject> collapse(List<JSONObject> rows){
 List<JSONObject> result=new ArrayList<>();Set<String> seen=new HashSet<>();
 for(JSONObject row:rows){String id=row.optString("groupId");if(!MangaGroups.validId(id)||seen.add(id))result.add(row);}
 return result;
 }
 static List<JSONObject> members(JSONObject source,List<JSONObject> rows){
 String id=source.optString("groupId");List<JSONObject> result=new ArrayList<>();
 if(!MangaGroups.validId(id)){result.add(source);return result;}
 for(JSONObject row:rows)if(id.equals(row.optString("groupId")))result.add(row);
 return result;
 }
}
