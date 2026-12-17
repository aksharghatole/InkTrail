package com.inktrail.probe;
final class ScanThrottle {
 private int unchanged;
 void reset(){unchanged=0;}
 void observed(boolean changed){unchanged=changed?0:Math.min(3,unchanged+1);}
 long delay(long now,long last,boolean windowChanged){long interval=windowChanged?250:1000L*(1L<<unchanged);return Math.max(0,interval-(now-last));}
}
