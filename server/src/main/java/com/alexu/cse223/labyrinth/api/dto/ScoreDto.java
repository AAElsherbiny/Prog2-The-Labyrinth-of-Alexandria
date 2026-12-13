package com.alexu.cse223.labyrinth.api.dto;

/**
 * The final score, shown when a game ends (spec 2.2).
 *
 * <p>Owner: B.
 *
 * @param gemsCollected  gems picked up during the game
 * @param turns          turns taken
 * @param livesRemaining lives left at the end; 0 for a lost game
 * @param elapsedSeconds seconds from the start of the game to its end
 */
public record ScoreDto(int gemsCollected, int turns, int livesRemaining, long elapsedSeconds) {
}
