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
 @Test public void rapidChapterTransitionsOnlyAcceptNewestWrite(){
  ProbeEventScope.Generation generation=new ProbeEventScope.Generation();
  long chapter10=generation.next();
  long chapter11=generation.next();
  assertFalse(generation.isCurrent(chapter10));
  assertTrue(generation.isCurrent(chapter11));
  long chapter12=generation.next();
  assertFalse(generation.isCurrent(chapter11));
  assertTrue(generation.isCurrent(chapter12));
 }
 @Test public void leavingAndReenteringBrowserInvalidatesOldWrites(){
  ProbeEventScope.Generation generation=new ProbeEventScope.Generation();
  long beforeBackground=generation.next();
  generation.invalidate();
  assertFalse(generation.isCurrent(beforeBackground));
  long afterForeground=generation.next();
  assertTrue(generation.isCurrent(afterForeground));
  assertFalse(generation.isCurrent(beforeBackground));
 }
 @Test public void duplicateAddressNotificationsKeepSameSelection(){
  ProbeEventScope.AddressSelection selection=new ProbeEventScope.AddressSelection();
  selection.add("reader.example","/chapter/10");
  selection.add("reader.example","/chapter/10");
  selection.add("reader.example","/chapter/10");
  assertTrue(selection.usable());
  assertEquals("reader.example",selection.host);
  assertEquals("/chapter/10",selection.path);
 }
}
