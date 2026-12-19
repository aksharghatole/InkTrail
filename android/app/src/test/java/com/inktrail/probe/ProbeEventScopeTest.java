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
 @Test public void ambiguousOrEditingAddressCannotBeRecorded(){
  ProbeEventScope.AddressSelection selection=new ProbeEventScope.AddressSelection();
  assertFalse(selection.usable());
  selection.add("reader.example","/chapter/1");
  selection.add("reader.example","/chapter/1");
  assertTrue(selection.usable());
  selection.add("reader.example","/chapter/2");
  assertFalse(selection.usable());
  ProbeEventScope.AddressSelection editing=new ProbeEventScope.AddressSelection();
  editing.block();editing.add("reader.example","/chapter/1");assertFalse(editing.usable());
  ProbeEventScope.AddressSelection differentHost=new ProbeEventScope.AddressSelection();
  differentHost.add("reader.example","/chapter/1");differentHost.add("unapproved.example","/chapter/1");assertFalse(differentHost.usable());
 }
}
