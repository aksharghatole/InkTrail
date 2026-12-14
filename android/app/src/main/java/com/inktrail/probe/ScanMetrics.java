package com.inktrail.probe;
final class ScanMetrics {
 private long scans,changed,totalMs,maxMs;
 void record(long duration,boolean newRoute){scans++;if(newRoute)changed++;long ms=Math.max(0,duration);totalMs+=ms;maxMs=Math.max(maxMs,ms);}
 String summary(){return "scans="+scans+" changed="+changed+" total_ms="+totalMs+" max_ms="+maxMs;}
}
