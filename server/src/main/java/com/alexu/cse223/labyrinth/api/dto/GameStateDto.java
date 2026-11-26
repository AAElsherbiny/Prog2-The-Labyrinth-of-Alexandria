package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

/**
 * Everything the client needs to draw a game, after fog-of-war has been applied.
 *
 * <p>Owner: B. Field names become JSON keys the Angular client reads: change them only with the
 * whole team's agreement.
 *
 * @param gameId        id to use in later requests
 * @param playerName    the player's name
 * @param mazeId        id of the maze being played
 * @param level         the level id, for example {@code "HARD"}
 * @param width         number of columns
 * @param height        number of rows
 * @param cells         every cell, row by row
 * @param hero          the hero's position
 * @param lives         lives left, 0 to 5
 * @param turn          turns taken so far, 0 before the first move
 * @param gemsCollected gems picked up so far
 * @param enemies       positions of enemies on VISIBLE cells only
 * @param gems          positions of gems on VISIBLE cells only
 * @param status        {@code "RUNNING"}, {@code "WON"} or {@code "LOST"}
 * @param score         the final score, or null while the game is running
 */
public record GameStateDto(
        String gameId,
        String playerName,
        String mazeId,
        String level,
        int width,
        int height,
        List<CellDto> cells,
        PositionDto hero,
        int lives,
        int turn,
        int gemsCollected,
        List<PositionDto> enemies,
        List<PositionDto> gems,
        String status,
        ScoreDto score) {
}
