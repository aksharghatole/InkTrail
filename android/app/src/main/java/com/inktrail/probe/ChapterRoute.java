package com.inktrail.probe;
import java.util.regex.*;
final class ChapterRoute {
 private static final Pattern CH=Pattern.compile("(?i)(?:^|[/_-])(?:chapter|chap|ch)[-_/ ]*(\\d{1,9}(?:\\.\\d{1,6})?)(?=$|[/_-])");
 final int marker; final String chapter;
 private ChapterRoute(int marker,String chapter){this.marker=marker;this.chapter=chapter;}
 static ChapterRoute parse(String path){
 if(path==null||path.length()>4096)return null;
 Matcher m=CH.matcher(path);ChapterRoute found=null;
 while(m.find()){if(m.start()==0||path.substring(0,m.start()).replaceAll("/+$","").isEmpty())continue;if(found!=null)return null;found=new ChapterRoute(m.start(),m.group(1));}
 return found;
 }
}
