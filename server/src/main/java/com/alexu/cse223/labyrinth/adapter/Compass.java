package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;

/**
 * Works out where the HUD's compass arrow points: towards the nearest exit,
 * measured as a straight line (decision D3).
 *
 * <p>Remember that y grows downward in our grid, so "north" means a smaller y.
 */
public final class Compass {

    /** The 8 direction names, in the order of the 45-degree slices, starting at east. */
    private static final String[] NAMES = {"E", "NE", "N", "NW", "W", "SW", "S", "SE"};

    /** Nobody needs a Compass object: all its methods are static. */
    private Compass() {
    }

    /**
     * Finds the exit closest to the hero in a straight line.
     *
     * @param hero  where the hero stands
     * @param exits the maze's exits; must not be empty
     * @return the nearest exit; if two are equally near, the first one in the list
     */
    public static Position nearestExit(Position hero, List<Position> exits) {
        Position best = exits.get(0);
        for (Position exit : exits) {
            if (squaredDistance(hero, exit) < squaredDistance(hero, best)) {
                best = exit;
            }
        }
        return best;
    }

    /**
     * Returns the angle of the arrow from one cell to another.
     *
     * @param from the start cell (the hero)
     * @param to   the target cell (the exit)
     * @return degrees from 0 to below 360: 0 = east, 90 = north, 180 = west, 270 = south
     */
    public static double degrees(Position from, Position to) {
        int right = to.x() - from.x();         //how far right; negative means left, so east is 0 degrees, west is 180
        int up = -(to.y() - from.y());        // how far up; negative means down, so north is 90 degrees, south is 270
        double angle = Math.toDegrees(Math.atan2(up, right));
        if (angle < 0) {
            angle = angle + 360;              // atan2 gives -180..180; we want 0..360
        }
        return angle;
    }

    /**
     * Returns the 8-direction name of the arrow from one cell to another.
     *
     * @param from the start cell (the hero)
     * @param to   the target cell (the exit)
     * @return "N", "NE", "E", "SE", "S", "SW", "W" or "NW";
     *         null if both cells are the same (the hero is on the exit)
     */
    public static String bearing(Position from, Position to) {
        if (from.equals(to)) {
            return null;
        }
        //From angle to name. The circle has 8 slices of 45° each. 
        // Dividing the angle by 45 and rounding gives a slice number 
        // from 0 to 7 which is the index of the name in NAMES. 
        // and The modulo 8 is just in case rounding gives 8.
        int slice = (int) Math.round(degrees(from, to) / 45) % 8;
        return NAMES[slice];
    }

    /** Distance squared: enough to compare distances, and no square root needed. */
    private static int squaredDistance(Position a, Position b) {
        int dx = a.x() - b.x();
        int dy = a.y() - b.y();
        return dx * dx + dy * dy;
    }
}