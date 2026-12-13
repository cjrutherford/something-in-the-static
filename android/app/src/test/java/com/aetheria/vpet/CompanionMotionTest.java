package com.aetheria.vpet;
import org.junit.Test;
import static org.junit.Assert.*;

public class CompanionMotionTest {
    @Test public void retreatsAndWaitsAfterMostRecentTouch() {
        CompanionMotion m = new CompanionMotion();
        m.outside(100);
        assertEquals(20, m.next(40, 100, 2, 101, false));
        assertEquals(100, m.next(96, 100, 2, 101, false));
        m.outside(11500);
        assertEquals(0, m.next(0, 100, 2, 12100, false));
        assertEquals(2, m.next(0, 100, 2, 23500, false));
        assertEquals(98, m.next(100, 100, 2, 24000, false));
    }

    @Test public void placementAndRestAreRespected() {
        CompanionMotion m = new CompanionMotion();
        m.outside(0);
        m.placed(10);
        assertEquals(35, m.next(35, 80, 2, 12000, false));
        assertEquals(35, m.next(35, 80, 2, 15000, true));
        assertEquals(37, m.next(35, 80, 2, 15000, false));
        m.outside(16000);
        assertEquals(0, m.next(35, 80, 2, 16001, true));
    }
}
