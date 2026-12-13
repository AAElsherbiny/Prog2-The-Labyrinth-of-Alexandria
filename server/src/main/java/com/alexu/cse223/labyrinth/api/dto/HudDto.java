package com.alexu.cse223.labyrinth.api.dto;

/**
 * The HUD values (spec 2.4), built from events by {@code HudProjector}.
 *
 * <p>Owner: B (record), filled by A.
 *
 * @param lives          lives left
 * @param position       the hero's position
 * @param turn           the current turn number
 * @param gemsCollected  gems picked up so far
 * @param level          the level id
 * @param bearing        compass direction to the nearest exit: {@code "N"}, {@code "NE"}, ...
 *                       {@code "NW"}, or null when the hero stands on an exit
 * @param bearingDegrees the same direction as an angle, 0 = east, 90 = north
 * @param status         {@code "RUNNING"}, {@code "WON"} or {@code "LOST"}
 */
public record HudDto(
        int lives,
        PositionDto position,
        int turn,
        int gemsCollected,
        String level,
        String bearing,
        double bearingDegrees,
        String status) {
}
