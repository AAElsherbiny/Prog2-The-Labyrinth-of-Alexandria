package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import java.util.Objects;

/**
 * Easy level: wanders blindly. Picks uniformly among the legal neighbours and
 * ignores where the hero is.
 *
 * <p>Draws exactly one random number when there is at least one legal move and
 * none when the enemy is boxed in, which keeps seeded replays aligned.
 */
public class RandomWalkStrategy implements EnemyMovementStrategy {

    /** Creates a random walk; it keeps no state. */
    public RandomWalkStrategy() {
    }

    /** {@inheritDoc} */
    @Override
    public Position nextPosition(MoveContext context) {
        Objects.requireNonNull(context, "context");
        List<Position> moves = context.legalMoves();
        if (moves.isEmpty()) {
            return context.enemy();
        }
        return moves.get(context.random().nextInt(moves.size()));
    }
}