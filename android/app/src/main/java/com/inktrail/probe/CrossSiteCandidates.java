package com.inktrail.probe;
import java.util.*;
import org.json.JSONObject;
final class CrossSiteCandidates {
 private static String normalized(String title){return java.text.Normalizer.normalize(title,java.text.Normalizer.Form.NFKC).trim().toLowerCase(Locale.ROOT).replaceAll("\\s+"," ");}
 static List<JSONObject> find(JSONObject source,List<JSONObject> rows){
 List<JSONObject> matches=new ArrayList<>();String title=normalized(source.optString("title")),host=source.optString("host");
 if(title.isEmpty()||host.isEmpty())return matches;
 for(JSONObject row:rows){String other=row.optString("host");if(!other.isEmpty()&&!host.equalsIgnoreCase(other)&&title.equals(normalized(row.optString("title"))))matches.add(row);}
 return matches;
 }
}
