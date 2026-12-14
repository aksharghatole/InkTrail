package com.inktrail.probe;
import org.junit.Test;
import static org.junit.Assert.*;
public class ScanMetricsTest {
 @Test public void aggregatesWithoutIdentifiers(){ScanMetrics m=new ScanMetrics();assertEquals("scans=0 changed=0 total_ms=0 max_ms=0",m.summary());m.record(4,true);m.record(9,false);m.record(-1,false);assertEquals("scans=3 changed=1 total_ms=13 max_ms=9",m.summary());}
}
