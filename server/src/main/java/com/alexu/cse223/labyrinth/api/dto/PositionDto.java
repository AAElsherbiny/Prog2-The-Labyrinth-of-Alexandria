package com.alexu.cse223.labyrinth.api.dto;

/**
 * A cell coordinate in JSON. x grows to the right, y grows downward, both from 0.
 *
 * <p>Owner: B.
 *
 * @param x column
 * @param y row
 */
public record PositionDto(int x, int y) {
}
