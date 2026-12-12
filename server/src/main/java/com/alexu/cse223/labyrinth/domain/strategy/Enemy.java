package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.Objects;

/**
 * One enemy: where it stands and the strategy that decides how it moves.
 *
 * <p>The enemy only holds state. It does not check walls, other enemies or the
 * hero: the turn engine decides legality and then calls {@link #moveTo}. Its
 * strategy is fixed when it is created, so the level is chosen once and never
 * changes during a game.
 *
 * <p>The class lives in the {@code strategy} package, next to
 * {@link EnemyMovementStrategy}, so that {@code model} never depends on
 * {@code strategy} (which already depends on {@code model}).
 */
public class Enemy {

    private final Position start;
    private Position position;
    private final EnemyMovementStrategy strategy;

    /**
     * Creates an enemy.
     *
     * @param start    the cell the enemy begins on, never null
     * @param strategy decides this enemy's moves for the whole game, never null
     * @throws NullPointerException if any argument is null
     */
    public Enemy(Position start, EnemyMovementStrategy strategy) {
        this.start = Objects.requireNonNull(start, "start");
        this.position = start;
        this.strategy = Objects.requireNonNull(strategy, "strategy");
    }

    /**
     * Returns where the enemy stands.
     *
     * @return the cell the enemy stands on now, never null
     */
    public Position position() {
        return position;
    }

    /**
     * Places the enemy on a cell without any rule checks; the engine decides
     * whether the move is legal.
     *
     * @param target the new cell, never null
     * @throws NullPointerException if {@code target} is null
     */
    public void moveTo(Position target) {
        this.position = Objects.requireNonNull(target, "target");
    }

    /** Puts the enemy back on the cell it started the game on. */
    public void resetToStart() {
        this.position = start;
    }

    /**
     * Returns how this enemy chooses its moves.
     *
     * @return the strategy that moves this enemy, never null
     */
    public EnemyMovementStrategy strategy() {
        return strategy;
    }
}