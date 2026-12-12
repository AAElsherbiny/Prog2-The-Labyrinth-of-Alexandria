package com.alexu.cse223.labyrinth.domain.pathfinding;

import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Predicate;

/**
 * Breadth-first implementation of {@link PathFinder}. Every step costs the
 * same, so the first time the search reaches the goal the path is a shortest
 * one.
 */
public class BfsPathFinder implements PathFinder {

    /** Creates a path search; it keeps no state, so one instance serves every game. */
    public BfsPathFinder() {
    }

    /** {@inheritDoc} */
    @Override
    public Optional<List<Position>> findPath(Position from, Position to, Predicate<Position> walkable) {
        Objects.requireNonNull(from, "from");
        Objects.requireNonNull(to, "to");
        Objects.requireNonNull(walkable, "walkable");

        if (from.equals(to)) {
            return Optional.of(List.of(from));
        }

        Map<Position, Position> cameFrom = new HashMap<>();
        Deque<Position> queue = new ArrayDeque<>();
        cameFrom.put(from, from);
        queue.add(from);

        while (!queue.isEmpty()) {
            Position current = queue.poll();
            for (Direction direction : Direction.values()) {
                Position next = current.move(direction);
                if (cameFrom.containsKey(next)) {
                    continue;
                }
                boolean isGoal = next.equals(to);
                if (!isGoal && !walkable.test(next)) {
                    continue;
                }
                cameFrom.put(next, current);
                if (isGoal) {
                    return Optional.of(rebuild(cameFrom, from, to));
                }
                queue.add(next);
            }
        }
        return Optional.empty();
    }

    private static List<Position> rebuild(Map<Position, Position> cameFrom, Position from, Position to) {
        List<Position> path = new ArrayList<>();
        Position step = to;
        while (!step.equals(from)) {
            path.add(step);
            step = cameFrom.get(step);
        }
        path.add(from);
        Collections.reverse(path);
        return path;
    }
}