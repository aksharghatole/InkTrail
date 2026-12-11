package com.inktrail.probe;
import android.content.SharedPreferences;
import java.util.*;
final class ApprovedHosts {
 static Set<String> get(SharedPreferences p){
  Set<String> hosts=new TreeSet<>(p.getStringSet("hosts",Collections.emptySet()));
  if(!p.contains("hosts")){String old=p.getString("host","");if(!old.isEmpty())hosts.add(old);}
  return hosts;
 }
 static boolean valid(String host){return host.length()<=253&&host.matches("(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?");}
 static void save(SharedPreferences p,Set<String> hosts){p.edit().putStringSet("hosts",new HashSet<>(hosts)).remove("host").remove("result").apply();}
}
