package com.alexu.cse223.labyrinth.domain.strategy;

import com.alexu.cse223.labyrinth.config.GameSettings;
import java.util.Objects;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Medium level: three enemies that hunt the hero within the sensing radius
 * configured in {@link GameSettings} and wander randomly otherwise.
 */
@Component
@Order(2)
public class MediumLevel implements LevelDefinition {

    private final GameSettings settings;

    /**
     * Creates the medium level.
     *
     * @param settings supplies the sensing radius, never null
     * @throws NullPointerException if {@code settings} is null
     */
    public MediumLevel(GameSettings settings) {
        this.settings = Objects.requireNonNull(settings, "settings");
    }

    /** {@inheritDoc} */
    @Override
    public String id() {
        return "MEDIUM";
    }

    /** {@inheritDoc} */
    @Override
    public int enemyCount() {
        return 3;
    }

    /** {@inheritDoc} */
    @Override
    public EnemyMovementStrategy newStrategy() {
        return new GreedyChaseStrategy(settings.mediumSensingRadius(), new RandomWalkStrategy());
    }
}