package com.alexu.cse223.labyrinth.facade;

import com.alexu.cse223.labyrinth.adapter.EventDtoMapper;
import com.alexu.cse223.labyrinth.adapter.GameStateAssembler;
import com.alexu.cse223.labyrinth.adapter.HudProjector;
import com.alexu.cse223.labyrinth.adapter.MazeCatalog;
import com.alexu.cse223.labyrinth.adapter.TurnEventLog;
import com.alexu.cse223.labyrinth.api.dto.EventDto;
import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.api.dto.MazeSummaryDto;
import com.alexu.cse223.labyrinth.api.dto.MoveResultDto;
import com.alexu.cse223.labyrinth.api.dto.StartGameRequest;
import com.alexu.cse223.labyrinth.config.GameSettings;
import com.alexu.cse223.labyrinth.domain.creation.EnemyFactory;
import com.alexu.cse223.labyrinth.domain.creation.GameSessionBuilder;
import com.alexu.cse223.labyrinth.domain.engine.ExplorationTracker;
import com.alexu.cse223.labyrinth.domain.engine.GameFinishedException;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.GemSpawner;
import com.alexu.cse223.labyrinth.domain.engine.TurnEngine;
import com.alexu.cse223.labyrinth.domain.events.EventBus;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.strategy.LevelDefinition;
import com.alexu.cse223.labyrinth.domain.strategy.LevelRegistry;
import com.alexu.cse223.labyrinth.repository.GameRepository;
import com.alexu.cse223.labyrinth.repository.LiveGame;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * The Facade: finds the right objects and calls them in the right order. It contains no game
 * rules; those live in the domain.
 *
 * <p>Methods that read or change a running game lock that one {@link LiveGame}, so two requests
 * for the same game run one after the other, while different games still run in parallel.
 *
 * <p>Owner: C.
 */
@Service
public class GameFacadeImpl implements GameFacade {

    private final MazeCatalog catalog;
    private final LevelRegistry levels;
    private final EnemyFactory enemyFactory;
    private final GameRepository repository;
    private final GameStateAssembler assembler;
    private final EventDtoMapper eventMapper;
    private final GameSettings settings;

    /**
     * Receives every collaborator from outside (dependency injection): Spring passes the real
     * ones, tests pass mocks.
     *
     * @param catalog      the available mazes
     * @param levels       the available difficulty levels
     * @param enemyFactory creates the enemies of a new game
     * @param repository   stores the live games
     * @param assembler    builds the game-state DTO
     * @param eventMapper  builds the event DTOs
     * @param settings     values from {@code application.properties}
     */
    public GameFacadeImpl(MazeCatalog catalog,
                          LevelRegistry levels,
                          EnemyFactory enemyFactory,
                          GameRepository repository,
                          GameStateAssembler assembler,
                          EventDtoMapper eventMapper,
                          GameSettings settings) {
        this.catalog = catalog;
        this.levels = levels;
        this.enemyFactory = enemyFactory;
        this.repository = repository;
        this.assembler = assembler;
        this.eventMapper = eventMapper;
        this.settings = settings;
    }

    /** {@inheritDoc} */
    @Override
    public GameStateDto start(StartGameRequest request) {
        // Both lookups throw their own exception if the id is wrong.
        Maze maze = catalog.load(request.mazeId());
        LevelDefinition level = levels.get(request.level());

        // Use the client's seed if it sent one, otherwise pick one now.
        long seed = request.seed() != null ? request.seed() : System.nanoTime();
        String gameId = UUID.randomUUID().toString();

        LiveGame game = createGame(gameId, request.mazeId(), request.playerName(), maze, level, seed);
        repository.save(game);
        return assembler.toDto(game);
    }

    /** {@inheritDoc} */
    @Override
    public MoveResultDto move(String gameId, Direction direction) {
        LiveGame game = findGame(gameId);
        synchronized (game) { // one turn at a time for this game
            GameSession session = game.session();
            if (session.getOutcome() != null) {
                throw new GameFinishedException(gameId, session.getOutcome());
            }

            // Plays the turn. An illegal move throws here, before anything changes.
            game.engine().playTurn(session, direction);

            // drain() returns this turn's events and empties the log for the next turn.
            List<EventDto> events = game.log().drain().stream()
                    .map(eventMapper::toDto)
                    .toList();
            return new MoveResultDto(assembler.toDto(game), events);
        }
    }

    /** {@inheritDoc} */
    @Override
    public GameStateDto get(String gameId) {
        LiveGame game = findGame(gameId);
        synchronized (game) { // never read a half-played turn
            return assembler.toDto(game);
        }
    }

    /** {@inheritDoc} */
    @Override
    public HudDto hud(String gameId) {
        LiveGame game = findGame(gameId);
        synchronized (game) {
            return game.hud().currentHud();
        }
    }

    /** {@inheritDoc} */
    @Override
    public GameStateDto restart(String gameId) {
        LiveGame old = findGame(gameId);
        synchronized (old) {
            Maze maze = catalog.load(old.mazeId());
            LevelDefinition level = levels.get(old.session().getLevel());

            // Same id (the client's URL stays valid) and same seed (decision R9).
            LiveGame fresh = createGame(gameId, old.mazeId(), old.playerName(), maze, level,
                    old.session().getSeed());
            repository.save(fresh); // replaces the old game
            return assembler.toDto(fresh);
        }
    }

    /** {@inheritDoc} */
    @Override
    public void delete(String gameId) {
        findGame(gameId); // so that an unknown id gives an error
        repository.delete(gameId);
    }

    /** {@inheritDoc} */
    @Override
    public List<MazeSummaryDto> mazes() {
        return catalog.list().stream()
                .map(m -> new MazeSummaryDto(m.id(), m.name(), m.width(), m.height()))
                .toList();
    }

    /** Returns the stored game, or throws {@link GameNotFoundException}. */
    private LiveGame findGame(String gameId) {
        return repository.find(gameId)
                .orElseThrow(() -> new GameNotFoundException(gameId));
    }

    /** Builds a new game and connects its own event bus, observers and engine. */
    private LiveGame createGame(String gameId, String mazeId, String playerName,
                                Maze maze, LevelDefinition level, long seed) {
        GameSession session = new GameSessionBuilder(enemyFactory)
                .gameId(gameId)
                .maze(maze)
                .level(level)
                .seed(seed)
                .build();

        // Observers: they listen to this game's events. A new one is just one more subscribe line.
        EventBus bus = new EventBus();
        HudProjector hud = new HudProjector(maze.entrance(), maze.exits(), level.id());
        TurnEventLog log = new TurnEventLog();
        bus.subscribe(hud);
        bus.subscribe(log);
        bus.subscribe(new ExplorationTracker(session, settings.visionRadius()));

        // The engine plays the turns and announces what happened on the bus.
        GemSpawner gemSpawner = new GemSpawner(settings.gemProbability(), settings.maxGems());
        TurnEngine engine = new TurnEngine(bus, gemSpawner);

        return new LiveGame(mazeId, playerName, session, engine, bus, hud, log);
    }

    /** {@inheritDoc} */
    @Override
    public List<String> levels() {
        return levels.ids();
    }
}
