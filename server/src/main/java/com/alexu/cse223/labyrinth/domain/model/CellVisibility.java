package com.alexu.cse223.labyrinth.domain.model;

/**
 * What the player may see of one cell under fog-of-war (decision F3).
 *
 * <p>Owner: B.
 */
public enum CellVisibility {
    /** Within the hero's vision radius now: cell type, enemies and gems are shown. */
    VISIBLE,
    /** Seen at an earlier turn: only the cell type is shown, dimmed. */
    EXPLORED,
    /** Never seen: nothing is shown. */
    HIDDEN
}
