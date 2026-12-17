package com.inktrail.probe;

/** Ignore other apps' content updates, but cancel probes when Brave loses the window. */
final class ProbeEventScope {
 private static final String BRAVE="com.brave.browser";
 static boolean leftBrave(CharSequence packageName, boolean windowChanged){
  return windowChanged && (packageName==null || !BRAVE.contentEquals(packageName));
 }
}
