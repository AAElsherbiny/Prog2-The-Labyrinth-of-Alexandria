package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.CellVisibility;

/**
 * One cell of the maze as the client may see it.
 *
 * <p>Owner: B.
 *
 * @param x          column
 * @param y          row
 * @param visibility VISIBLE, EXPLORED or HIDDEN
 * @param type       the cell type name ({@code "WALL"}, {@code "FLOOR"}, ...), or null when HIDDEN
 */
public record CellDto(int x, int y, CellVisibility visibility, String type) {
}
