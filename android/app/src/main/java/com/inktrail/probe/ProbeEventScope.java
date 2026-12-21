package com.inktrail.probe;

/** Ignore other apps' content updates, but cancel probes when Brave loses the window. */
final class ProbeEventScope {
 private static final String BRAVE="com.brave.browser";
 static boolean leftBrave(CharSequence packageName, boolean windowChanged){
  return windowChanged && (packageName==null || !BRAVE.contentEquals(packageName));
 }
 /** Tokens let queued scans and background writes reject results after a newer browser event. */
 static final class Generation {
  private volatile long value;
  long current(){return value;}
  long next(){return ++value;}
  void invalidate(){value++;}
  boolean isCurrent(long token){return token==value;}
 }
 /** Multiple browser address nodes may be stale; never choose between conflicting addresses. */
 static final class AddressSelection {
  String host,path;
  private boolean blocked;
  void block(){blocked=true;}
  void add(String nextHost,String nextPath){if(host==null){host=nextHost;path=nextPath;}else if(!host.equals(nextHost)||!path.equals(nextPath))blocked=true;}
  boolean usable(){return !blocked&&host!=null;}
 }
}
