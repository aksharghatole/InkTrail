package com.inktrail.probe;
import java.util.*;
import org.json.JSONObject;
final class LibrarySearchIndex {
 private static final class Entry {
  final JSONObject row; final String text,status; final boolean favorite;
  Entry(JSONObject row){this.row=row;text=(row.optString("title")+" "+row.optString("host")+" "+LibraryStore.tags(row)+" "+MangaAliases.text(row)).toLowerCase(Locale.ROOT);status=LibraryStore.status(row);favorite=row.optBoolean("favorite");}
 }
 private final List<Entry> entries=new ArrayList<>();
 LibrarySearchIndex(List<JSONObject> rows){for(JSONObject row:rows)entries.add(new Entry(row));}
 List<JSONObject> match(String query,String status,boolean favorites){List<JSONObject> result=new ArrayList<>();String q=query.trim().toLowerCase(Locale.ROOT);for(Entry e:entries)if((status==null||status.equals(e.status))&&(!favorites||e.favorite)&&e.text.contains(q))result.add(e.row);return result;}
}
