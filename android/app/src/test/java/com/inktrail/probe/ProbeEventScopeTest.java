package com.inktrail.probe;
import org.junit.Test;
import static org.junit.Assert.*;

public class ProbeEventScopeTest {
 @Test public void leavingBraveInvalidatesPendingDetection(){
  assertTrue(ProbeEventScope.leftBrave("com.android.launcher",true));
  assertTrue(ProbeEventScope.leftBrave(null,true));
  assertFalse(ProbeEventScope.leftBrave("com.brave.browser",true));
 }
 @Test public void unrelatedContentEventsMustNotCancelBraveProbe(){
  assertFalse(ProbeEventScope.leftBrave("com.android.launcher",false));
  assertFalse(ProbeEventScope.leftBrave(null,false));
  assertFalse(ProbeEventScope.leftBrave("com.brave.browser",false));
 }
}
