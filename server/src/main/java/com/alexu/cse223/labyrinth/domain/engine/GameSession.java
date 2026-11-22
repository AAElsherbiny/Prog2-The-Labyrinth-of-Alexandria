package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * GameSession is a pure state container for one active playthrough.
 * It holds all the data describing the current snapshot of a game,
 * while TurnEngine holds the rules that mutate that state.
 */
public class GameSession {

    private final String gameId;
    private final Maze maze;
    private final Hero hero;
    private final List<Enemy> enemies;
    private final Set<Position> gems;
    private final Set<Position> explored;
    private final long seed;
    private final String level;
    private final Instant startedAt;

    private int turnCount;
    private GameOutcome outcome;
    private Instant endedAt;

    /**
     * Creates a new game session.
     *
     * @param gameId  unique identifier for this session
     * @param maze    the loaded maze layout
     * @param hero    the player's hero initialized at the entrance
     * @param enemies initial list of enemies in fixed turn order
     * @param seed    random seed used for deterministic replay
     * @param level   chosen difficulty level identifier
     */
    public GameSession(
            String gameId,
            Maze maze,
            Hero hero,
            List<Enemy> enemies,
            long seed,
            String level) {

        this.gameId = Objects.requireNonNull(gameId, "gameId must not be null");
        this.maze =   Objects.requireNonNull(maze,   "maze must not be null");
        this.hero =   Objects.requireNonNull(hero,   "hero must not be null");
        this.level =  Objects.requireNonNull(level,  "level must not be null");

        this.gems =     new HashSet<>();
        this.explored = new HashSet<>();

        this.enemies = new ArrayList<>(Objects.requireNonNull(enemies, "enemies must not be null"));
        this.seed = seed;
        this.startedAt = Instant.now();
        this.turnCount = 0;
        this.outcome = null;

    }

    /** @return the unique session ID */
    public String getGameId() {
        return gameId;
    }

    /** @return the maze for this session */
    public Maze getMaze() {
        return maze;
    }

    /** @return the hero entity */
    public Hero getHero() {
        return hero;
    }

    /** @return the ordered list of enemies */
    public List<Enemy> getEnemies() {
        return enemies;
    }

    /** @return the set of positions currently holding a gem */
    public Set<Position> getGems() {
        return gems;
    }

    /** @return the set of positions revealed under fog-of-war */
    public Set<Position> getExplored() {
        return explored;
    }

    /** @return the random seed used for deterministic replay */
    public long getSeed() {
        return seed;
    }

    /** @return the difficulty level of this session */
    public String getLevel() {
        return level;
    }

    /** @return the timestamp when the game started */
    public Instant getStartedAt() {
        return startedAt;
    }

    /** @return the timestamp when the game ended, or null if still in progress */
    public Instant getEndedAt() {
        return endedAt;
    }

    /** @return the number of valid turns taken so far */
    public int getTurnCount() {
        return turnCount;
    }

    /** Increments the turn counter by one after a valid hero move. */
    public void incrementTurnCount() {
        this.turnCount++;
    }

    /** @return the current game outcome */
    public GameOutcome getOutcome() {
        return outcome;
    }

    /**
     * Updates the game outcome and records the end timestamp if the game has finished.
     *
     * @param outcome the new {@link GameOutcome}
     */
    public void setOutcome(GameOutcome outcome) {
        
        if (outcome != null && this.endedAt == null) {
            this.endedAt = Instant.now();
        }
    }
}