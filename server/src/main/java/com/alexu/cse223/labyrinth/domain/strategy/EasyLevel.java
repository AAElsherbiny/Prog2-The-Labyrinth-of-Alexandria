package com.alexu.cse223.labyrinth.domain.strategy;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Easy level: two enemies that wander blindly.
 */
@Component
@Order(1)
public class EasyLevel implements LevelDefinition {

    /** Creates the Easy level; Spring calls this once at start-up. */
    public EasyLevel() {
    }

    /** {@inheritDoc} */
    @Override
    public String id() {
        return "EASY";
    }

    /** {@inheritDoc} */
    @Override
    public int enemyCount() {
        return 2;
    }

    /** {@inheritDoc} */
    @Override
    public EnemyMovementStrategy newStrategy() {
        return new RandomWalkStrategy();
    }
}