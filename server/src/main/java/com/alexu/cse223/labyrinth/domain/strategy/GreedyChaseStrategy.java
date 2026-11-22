package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.Objects;

/**
 * Medium level: hunts the hero when it senses her, wanders otherwise.
 *
 * <p>If the hero is within {@code sensingRadius} (Manhattan distance, the
 * radius itself included), the enemy takes the legal step that brings it
 * strictly closer. Ties go to the first direction in
 * {@link com.alexu.cse223.labyrinth.domain.model.Direction} order, so no random
 * number is drawn while hunting. If the hero is out of range, or no legal step
 * gets closer (a wall is in the way), the enemy hands over to the fallback
 * strategy, normally a {@link RandomWalkStrategy}. That also stops it from
 * freezing behind the first wall it meets.
 */
public class GreedyChaseStrategy implements EnemyMovementStrategy {

    private final int sensingRadius;
    private final EnemyMovementStrategy fallback;

    /**
     * Creates a greedy hunter.
     *
     * @param sensingRadius how far away the enemy senses the hero, at least 1
     * @param fallback      the strategy used when the hero is not sensed or no
     *                      step gets closer, never null
     * @throws IllegalArgumentException if {@code sensingRadius} is less than 1
     * @throws NullPointerException     if {@code fallback} is null
     */
    public GreedyChaseStrategy(int sensingRadius, EnemyMovementStrategy fallback) {
        if (sensingRadius < 1) {
            throw new IllegalArgumentException("sensingRadius must be at least 1: " + sensingRadius);
        }
        this.sensingRadius = sensingRadius;
        this.fallback = Objects.requireNonNull(fallback, "fallback");
    }

    /** {@inheritDoc} */
    @Override
    public Position nextPosition(MoveContext context) {
        Objects.requireNonNull(context, "context");
        int currentDistance = context.enemy().manhattanDistance(context.hero());
        if (currentDistance > sensingRadius) {
            return fallback.nextPosition(context);
        }
        Position best = null;
        int bestDistance = currentDistance;
        for (Position move : context.legalMoves()) {
            int distance = move.manhattanDistance(context.hero());
            if (distance < bestDistance) {
                best = move;
                bestDistance = distance;
            }
        }
        return best != null ? best : fallback.nextPosition(context);
    }
}