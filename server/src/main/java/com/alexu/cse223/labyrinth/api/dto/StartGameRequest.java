package com.alexu.cse223.labyrinth.api.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Body of {@code POST /api/games}.
 *
 * <p>Owner: D.
 *
 * @param playerName the player's display name; required
 * @param mazeId     id of a maze from {@code GET /api/mazes}; required
 * @param level      a level id such as {@code "EASY"}, {@code "MEDIUM"} or {@code "HARD"}; required
 * @param seed       optional seed; the same seed replays the same game, and when it is null the
 *                   server chooses one
 */
public record StartGameRequest(
        @NotBlank String playerName,
        @NotBlank String mazeId,
        @NotBlank String level,
        Long seed) {
}
