package com.alexu.cse223.labyrinth.adapter;

/**
 * Short description of one maze in the catalogue, without its cells.
 *
 * <p>Owner: B.
 *
 * @param id     the id used to start a game on this maze
 * @param name   a display name
 * @param width  number of columns
 * @param height number of rows
 */
public record MazeSummary(String id, String name, int width, int height) {
}
