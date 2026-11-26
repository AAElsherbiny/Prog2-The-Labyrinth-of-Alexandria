package com.alexu.cse223.labyrinth.config;

/**
 * Tunable numbers of the game, read from {@code application.properties} under the
 * {@code labyrinth.} prefix. C adds {@code @ConfigurationProperties(prefix = "labyrinth")} and
 * enables it when wiring the beans.
 *
 * <p>Owner: C.
 *
 * @param gemProbability             chance per turn that a gem spawns, 0 to 1 (spec suggests 0.15)
 * @param maxGems                    most gems on the board at once (spec suggests 3)
 * @param enemyMinDistanceFromEntrance smallest Manhattan distance between a new enemy and the
 *                                   entrance
 * @param mediumSensingRadius        how far a MEDIUM enemy senses the hero
 * @param visionRadius               fog-of-war vision radius (decision F2: 3)
 */
public record GameSettings(
        double gemProbability,
        int maxGems,
        int enemyMinDistanceFromEntrance,
        int mediumSensingRadius,
        int visionRadius) {
}
