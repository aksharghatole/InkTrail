package com.inktrail.probe;
import java.util.*;
import org.json.*;
final class MangaAliases {
 static JSONArray clean(String raw){JSONArray out=new JSONArray();Set<String> seen=new HashSet<>();for(String line:raw.split("\\r?\\n")){String name=java.text.Normalizer.normalize(line.trim(),java.text.Normalizer.Form.NFKC);if(name.isEmpty()||name.length()>180||name.matches(".*[\\p{Cc}].*"))continue;if(seen.add(name.toLowerCase(Locale.ROOT)))out.put(name);if(out.length()==12)break;}return out;}
 static String text(JSONObject row){JSONArray a=row.optJSONArray("aliases");if(a==null)return "";StringBuilder b=new StringBuilder();for(int i=0;i<a.length();i++){if(i>0)b.append('\n');b.append(a.optString(i));}return b.toString();}
}
