package com.inktrail.probe;
public final class ChapterRouteTest {
 static void expect(String path,String chapter,String series){
 ChapterRoute r=ChapterRoute.parse(path);if(r==null||!chapter.equals(r.chapter)||!series.equals(path.substring(0,r.marker)))throw new AssertionError(path);
 }
 static void reject(String path){if(ChapterRoute.parse(path)!=null)throw new AssertionError("Unexpected match: "+path);}
 public static void main(String[] args){
 expect("/comic/example/chapter-10","10","/comic/example");
 expect("/comic/example/chapter-10.5/page-2","10.5","/comic/example");
 expect("/manga/example/CH_126","126","/manga/example");
 expect("/manga/example/chap/11","11","/manga/example");
 reject(null);reject("/chapter-10");reject("/manga/example");reject("/manga/example/chapter-10abc");reject("/manga/example/chapter-1234567890");reject("/manga/chapter-2/story/chapter-10");reject("/manga/example/chapter-10.1234567");
 System.out.println("Chapter route regressions passed");
 }
}
