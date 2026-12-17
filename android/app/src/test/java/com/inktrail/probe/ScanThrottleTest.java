package com.inktrail.probe;
import org.junit.Test;
import static org.junit.Assert.*;
public class ScanThrottleTest {
 @Test public void backsOffAndResets(){ScanThrottle t=new ScanThrottle();assertEquals(1000,t.delay(0,0,false));for(int i=0;i<10;i++)t.observed(false);assertEquals(8000,t.delay(0,0,false));assertEquals(250,t.delay(0,0,true));assertEquals(0,t.delay(8000,0,false));t.observed(true);assertEquals(1000,t.delay(0,0,false));}
 @Test public void newWindowResetsBackoff(){ScanThrottle t=new ScanThrottle();for(int i=0;i<10;i++)t.observed(false);t.reset();assertEquals(1000,t.delay(0,0,false));t.observed(false);assertEquals(2000,t.delay(0,0,false));}
 @Test public void windowTransitionDoesNotInheritRecentScanDelay(){ScanThrottle t=new ScanThrottle();long previousScan=9950;long now=10000;assertEquals(200,t.delay(now,previousScan,true));assertEquals(0,t.delay(now,-8000,true));}
 @Test public void interruptAllowsFreshContentScan(){ScanThrottle t=new ScanThrottle();for(int i=0;i<3;i++)t.observed(false);t.reset();assertEquals(0,t.delay(10000,-8000,false));}
 @org.junit.Test public void repeatedWindowEventsRespectMinimumScanInterval(){
  ScanThrottle throttle=new ScanThrottle();
  throttle.reset();
  org.junit.Assert.assertEquals(200L,throttle.delay(1050,1000,true));
  org.junit.Assert.assertEquals(0L,throttle.delay(1250,1000,true));
 }
}
