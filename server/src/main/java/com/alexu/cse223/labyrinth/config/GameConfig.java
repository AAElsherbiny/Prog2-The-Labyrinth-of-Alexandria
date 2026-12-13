package com.alexu.cse223.labyrinth.config;

import com.alexu.cse223.labyrinth.adapter.EventDtoMapper;
import com.alexu.cse223.labyrinth.adapter.GameStateAssembler;
import com.alexu.cse223.labyrinth.adapter.InMemoryMazeCatalog;
import com.alexu.cse223.labyrinth.adapter.MazeCatalog;
import com.alexu.cse223.labyrinth.domain.engine.EnemyPlacer;
import com.alexu.cse223.labyrinth.domain.engine.VisibilityPolicy;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import com.alexu.cse223.labyrinth.domain.pathfinding.PathFinder;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Tells Spring how to create the objects whose classes carry no Spring annotation. This keeps the
 * domain free of Spring: only this class knows both sides.
 *
 * <p>Each {@code @Bean} method creates one shared object. Its parameters are other beans, which
 * Spring passes in automatically. Classes already marked {@code @Component} or {@code @Service}
 * (levels, {@code LevelRegistry}, {@code EnemyFactory}, the facade) are not listed here.
 *
 * <p>Owner: C.
 */
@Configuration
@EnableConfigurationProperties(GameSettings.class) // fills GameSettings from application.properties
public class GameConfig {

    /** Creates the configuration; Spring calls this once at start-up. */
    public GameConfig() {
    }

    /**
     * Creates the shared path search.
     *
     * @return the one path search, shared by the maze loader, enemy placement and HARD enemies
     */
    @Bean
    public PathFinder pathFinder() {
        return new BfsPathFinder();
    }

    /**
     * Creates the object that places enemies at the start of a game.
     *
     * @param pathFinder the shared path search
     * @param settings   supplies the minimum distance from the entrance
     * @return the object that chooses where enemies start
     */
    @Bean
    public EnemyPlacer enemyPlacer(PathFinder pathFinder, GameSettings settings) {
        return new EnemyPlacer(pathFinder, settings.enemyMinDistanceFromEntrance());
    }

    /**
     * Loads and validates the shipped mazes.
     *
     * @param pathFinder used to check that every maze exit is reachable
     * @return the catalogue holding the shipped mazes
     */
    @Bean
    public MazeCatalog mazeCatalog(PathFinder pathFinder) {
        return InMemoryMazeCatalog.withShippedMazes(pathFinder);
    }

    /**
     * Creates the rule that decides what the player can see.
     *
     * @param settings supplies the vision radius
     * @return the fog-of-war rule
     */
    @Bean
    public VisibilityPolicy visibilityPolicy(GameSettings settings) {
        return new VisibilityPolicy(settings.visionRadius());
    }

    /**
     * Creates the builder of game-state DTOs.
     *
     * @param visibility the fog-of-war rule
     * @return the adapter that builds the game-state DTO
     */
    @Bean
    public GameStateAssembler gameStateAssembler(VisibilityPolicy visibility) {
        return new GameStateAssembler(visibility);
    }

    /**
     * Creates the mapper for the events of a turn.
     *
     * @return the adapter that turns domain events into DTOs
     */
    @Bean
    public EventDtoMapper eventDtoMapper() {
        return new EventDtoMapper();
    }
}
