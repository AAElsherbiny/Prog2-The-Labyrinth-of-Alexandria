package com.alexu.cse223.labyrinth.domain.strategy;

import org.springframework.stereotype.Component;

/**
 * Easy level: two enemies that wander blindly.
 */
@Component
public class EasyLevel implements LevelDefinition {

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