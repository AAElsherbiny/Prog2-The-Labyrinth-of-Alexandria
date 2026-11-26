package com.alexu.cse223.labyrinth.api.dto;

/**
 * One entry of {@code GET /api/mazes}.
 *
 * <p>Owner: B.
 *
 * @param id     the id to pass as {@code mazeId} when starting a game
 * @param name   a display name
 * @param width  number of columns
 * @param height number of rows
 */
public record MazeSummaryDto(String id, String name, int width, int height) {
}
