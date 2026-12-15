package com.inktrail.probe;
import java.util.*;
import org.json.JSONObject;
final class CrossSiteCandidates {
 private static String normalized(String title){return java.text.Normalizer.normalize(title,java.text.Normalizer.Form.NFKC).trim().toLowerCase(Locale.ROOT).replaceAll("\\s+"," ");}
 private static String punctuationKey(String title){return normalized(title).replaceAll("[\\p{Pd}_]+"," ").replaceAll("\\s+"," ").trim();}
 private static boolean aliasMatch(JSONObject a,JSONObject b){Set<String> names=new HashSet<>();names.add(normalized(a.optString("title")));for(String alias:MangaAliases.text(a).split("\\n"))names.add(normalized(alias));names.remove("");if(names.contains(normalized(b.optString("title"))))return true;for(String alias:MangaAliases.text(b).split("\\n"))if(names.contains(normalized(alias)))return true;return false;}
 static List<JSONObject> find(JSONObject source,List<JSONObject> rows){
 List<JSONObject> exact=new ArrayList<>(),variants=new ArrayList<>();String title=normalized(source.optString("title")),host=source.optString("host"),key=punctuationKey(title);
 if(title.isEmpty()||host.isEmpty())return exact;
 for(JSONObject row:rows){String other=row.optString("host"),candidate=normalized(row.optString("title"));if(other.isEmpty()||host.equalsIgnoreCase(other))continue;
 if(title.equals(candidate))exact.add(row);
 else if(key.length()>=4&&key.equals(punctuationKey(candidate))||aliasMatch(source,row))variants.add(row);}
 exact.addAll(variants);return exact;
 }
}
