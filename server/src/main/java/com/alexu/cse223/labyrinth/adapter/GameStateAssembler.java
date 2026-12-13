package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.api.dto.CellDto;
import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.api.dto.ScoreDto;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.VisibilityPolicy;
import com.alexu.cse223.labyrinth.domain.model.CellVisibility;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.repository.LiveGame;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Assembler (DTO/Assembler pattern) at the API boundary: reads a live game, which is a group of
 * domain objects ({@code GameSession} with its {@code Maze}, {@code Hero}, enemies and gems), and
 * puts together the one flat {@link GameStateDto} the client receives. On the way it applies
 * fog-of-war, so hidden enemies, gems and cells are never sent.
 *
 * <p>What varies is the shape of the data the client needs (fog, score, cell order), which changes
 * for screen reasons, while the domain changes for rule reasons. The assembler keeps the two apart:
 * a new JSON field never touches {@code GameSession}, a rename inside the domain never breaks the
 * client, and fog never leaks into the engine (DECISIONS F7). The domain objects themselves are
 * never returned to the client, because that would send the whole maze.
 *
 * <p>It reads state and decides nothing: the result is a snapshot that shares no mutable state
 * with the game, so changing it changes nothing in the game. It is not an Adapter, because it does
 * not make one interface look like another; it combines many objects into one. The adapters in
 * this package are {@link EventDtoMapper} and {@link HudProjector}.
 *
 * <p>Owner: B.
 */
public class GameStateAssembler {

    private static final String RUNNING = "RUNNING";

    private final VisibilityPolicy visibility;

    /**
     * Creates an assembler that uses the given policy to hide cells.
     *
     * @param visibility decides what the player may see, never null
     * @throws NullPointerException if {@code visibility} is null
     */
    public GameStateAssembler(VisibilityPolicy visibility) {
        this.visibility = Objects.requireNonNull(visibility, "visibility");
    }

    /**
     * Builds the client view of a game.
     *
     * <ul>
     *   <li>{@code cells} holds one entry per maze cell in row-major order; the type is null on
     *       HIDDEN cells.</li>
     *   <li>{@code enemies} and {@code gems} list only those standing on VISIBLE cells; gems are
     *       sorted by row, then column, so the JSON is stable.</li>
     *   <li>{@code hero} is always included, because the hero's cell is always VISIBLE.</li>
     *   <li>{@code status} is {@code RUNNING}, {@code WON} or {@code LOST}.</li>
     *   <li>{@code score} is null while the game runs and filled in once it has ended.</li>
     * </ul>
     *
     * @param game the live game, never null
     * @return a new DTO that shares no mutable state with the game
     * @throws NullPointerException if {@code game} is null
     */
    public GameStateDto toDto(LiveGame game) {
        GameSession session = game.session();
        Maze maze = session.getMaze();
        Hero hero = session.getHero();

        List<CellDto> cells = new ArrayList<>(maze.width() * maze.height());
        for (int y = 0; y < maze.height(); y++) {
            for (int x = 0; x < maze.width(); x++) {
                Position cell = new Position(x, y);
                CellVisibility seen = visibility.visibilityOf(session, cell);
                String type = seen == CellVisibility.HIDDEN ? null : maze.cellAt(cell).name();
                cells.add(new CellDto(x, y, seen, type));
            }
        }

        List<PositionDto> enemies = new ArrayList<>();
        for (Enemy enemy : session.getEnemies()) {
            if (isVisible(session, enemy.position())) {
                enemies.add(toDto(enemy.position()));
            }
        }

        List<PositionDto> gems = session.getGems().stream()
                .filter(gem -> isVisible(session, gem))
                .sorted(Comparator.comparingInt(Position::y).thenComparingInt(Position::x))
                .map(GameStateAssembler::toDto)
                .toList();

        String status = session.getOutcome() == null ? RUNNING : session.getOutcome().name();

        return new GameStateDto(
                session.getGameId(),
                game.playerName(),
                game.mazeId(),
                session.getLevel(),
                maze.width(),
                maze.height(),
                cells,
                toDto(hero.position()),
                hero.lives(),
                session.getTurnCount(),
                session.getGemsCollected(),
                enemies,
                gems,
                status,
                score(session));
    }

    private boolean isVisible(GameSession session, Position cell) {
        return visibility.visibilityOf(session, cell) == CellVisibility.VISIBLE;
    }

    private static ScoreDto score(GameSession session) {
        if (session.getOutcome() == null) {
            return null;
        }
        Instant end = session.getEndedAt() != null ? session.getEndedAt() : Instant.now();
        long seconds = Duration.between(session.getStartedAt(), end).toSeconds();
        return new ScoreDto(session.getGemsCollected(), session.getTurnCount(),
                session.getHero().lives(), seconds);
    }

    private static PositionDto toDto(Position position) {
        return new PositionDto(position.x(), position.y());
    }
}