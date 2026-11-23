package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.model.Position;

/**
 * Decides where one enemy goes this turn. The level picks the implementation,
 * and the engine only ever talks to this interface, so a new difficulty is a
 * new class plus a registration and no change to existing code.
 */
public interface EnemyMovementStrategy {

    /**
     * Chooses the enemy's next cell.
     *
     * <p>The result is either the enemy's current cell (it stays put) or one of
     * {@link MoveContext#legalMoves()}. An enemy with no legal move stays put
     * and must not throw. Randomness may only be drawn through
     * {@link MoveContext#random()}, and only when a draw is actually needed, so
     * seeded games replay identically.
     *
     * @param context the enemy, the hero, the cells the enemy may enter and the
     *                random source, never null
     * @return the cell the enemy moves to, never null
     * @throws NullPointerException if {@code context} is null
     */
    Position nextPosition(MoveContext context);
}
