package com.inktrail.probe;
import java.util.*;
import org.json.JSONObject;
final class PreferredSource {
 static JSONObject resolve(JSONObject source,List<JSONObject> rows,String key){
 String id=source.optString("groupId");if(!MangaGroups.validId(id)||key.isEmpty())return source;
 for(JSONObject row:rows)if(id.equals(row.optString("groupId"))&&key.equals(row.optString("key")))return row;
 return source;
 }
}
