package com.alexu.cse223.labyrinth.facade;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.alexu.cse223.labyrinth.TestMazes;
import com.alexu.cse223.labyrinth.adapter.EventDtoMapper;
import com.alexu.cse223.labyrinth.adapter.GameStateAssembler;
import com.alexu.cse223.labyrinth.adapter.MazeCatalog;
import com.alexu.cse223.labyrinth.adapter.MazeSummary;
import com.alexu.cse223.labyrinth.adapter.UnknownMazeException;
import com.alexu.cse223.labyrinth.api.dto.EventDto;
import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.MazeSummaryDto;
import com.alexu.cse223.labyrinth.api.dto.MoveResultDto;
import com.alexu.cse223.labyrinth.api.dto.StartGameRequest;
import com.alexu.cse223.labyrinth.config.GameSettings;
import com.alexu.cse223.labyrinth.domain.creation.EnemyFactory;
import com.alexu.cse223.labyrinth.domain.engine.EnemyPlacer;
import com.alexu.cse223.labyrinth.domain.engine.GameFinishedException;
import com.alexu.cse223.labyrinth.domain.engine.IllegalMoveException;
import com.alexu.cse223.labyrinth.domain.engine.VisibilityPolicy;
import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import com.alexu.cse223.labyrinth.domain.strategy.EasyLevel;
import com.alexu.cse223.labyrinth.domain.strategy.LevelRegistry;
import com.alexu.cse223.labyrinth.domain.strategy.UnknownLevelException;
import com.alexu.cse223.labyrinth.repository.GameRepository;
import com.alexu.cse223.labyrinth.repository.LiveGame;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/**
 * Tests the facade without starting Spring. The catalogue, level registry, repository and event
 * mapper are Mockito mocks; the rest are the real classes.
 */
class GameFacadeImplTest {

    /** The exit is two steps to the right of the entrance. Enemies start far from both. */
    private static final Maze MAZE = TestMazes.parse(
            "#########",
            "#S.E#...#",
            "#.###.#.#",
            "#.......#",
            "#########");

    /** The repository mock keeps its games here, so it behaves like a real store. */
    private final Map<String, LiveGame> stored = new HashMap<>();

    private GameRepository repository;
    private GameFacadeImpl facade;

    @BeforeEach
    void setUp() {
        MazeCatalog catalog = mock(MazeCatalog.class);
        when(catalog.load("tiny")).thenReturn(MAZE);
        when(catalog.load("nope")).thenThrow(new UnknownMazeException("nope"));
        when(catalog.list()).thenReturn(List.of(new MazeSummary("tiny", "Tiny", 9, 5)));

        LevelRegistry levels = mock(LevelRegistry.class);
        when(levels.get("EASY")).thenReturn(new EasyLevel());
        when(levels.ids()).thenReturn(List.of("EASY", "MEDIUM", "HARD"));
        when(levels.get("NOPE")).thenThrow(new UnknownLevelException("NOPE"));

        repository = mock(GameRepository.class);
        doAnswer(call -> {
            LiveGame game = call.getArgument(0);
            stored.put(game.id(), game);
            return null;
        }).when(repository).save(any());
        when(repository.find(any())).thenAnswer(call -> Optional.ofNullable(stored.get(call.<String>getArgument(0))));
        doAnswer(call -> stored.remove(call.<String>getArgument(0))).when(repository).delete(any());

        // The mock mapper keeps just the event's name and turn.
        EventDtoMapper mapper = mock(EventDtoMapper.class);
        when(mapper.toDto(any())).thenAnswer(call -> {
            DomainEvent event = call.getArgument(0);
            return new EventDto(event.getClass().getSimpleName(), event.turn(), Map.of());
        });

        // No gems (probability 0), so the tests are predictable.
        GameSettings settings = new GameSettings(0.0, 3, 4, 5, 3);
        facade = new GameFacadeImpl(catalog, levels,
                new EnemyFactory(new EnemyPlacer(new BfsPathFinder(), 4)),
                repository,
                new GameStateAssembler(new VisibilityPolicy(3)),
                mapper, settings);
    }

    private GameStateDto startGame() {
        return facade.start(new StartGameRequest("Ali", "tiny", "EASY", 42L));
    }

    @Test
    void startCreatesAndSavesANewGame() {
        GameStateDto state = startGame();

        LiveGame saved = stored.get(state.gameId());
        assertEquals(42L, saved.session().getSeed());
        assertEquals("tiny", state.mazeId());
        assertEquals("Ali", state.playerName());
        assertEquals("EASY", state.level());
        assertEquals(3, state.lives());
        assertEquals(0, state.turn());
        assertEquals("RUNNING", state.status());
    }

    @Test
    void startWithoutASeedStillWorks() {
        GameStateDto state = facade.start(new StartGameRequest("Ali", "tiny", "EASY", null));
        assertEquals(0, state.turn());
    }

    @Test
    void startWithUnknownMazeFails() {
        StartGameRequest request = new StartGameRequest("Ali", "nope", "EASY", 1L);
        assertThrows(UnknownMazeException.class, () -> facade.start(request));
        verify(repository, never()).save(any());
    }

    @Test
    void startWithUnknownLevelFails() {
        StartGameRequest request = new StartGameRequest("Ali", "tiny", "NOPE", 1L);
        assertThrows(UnknownLevelException.class, () -> facade.start(request));
        verify(repository, never()).save(any());
    }

    @Test
    void everyMethodRejectsAnUnknownGameId() {
        assertThrows(GameNotFoundException.class, () -> facade.move("x", Direction.RIGHT));
        assertThrows(GameNotFoundException.class, () -> facade.get("x"));
        assertThrows(GameNotFoundException.class, () -> facade.hud("x"));
        assertThrows(GameNotFoundException.class, () -> facade.restart("x"));
        assertThrows(GameNotFoundException.class, () -> facade.delete("x"));
    }

    @Test
    void moveReturnsTheNewStateAndOnlyThatTurnsEvents() {
        String id = startGame().gameId();

        MoveResultDto first = facade.move(id, Direction.RIGHT);
        assertEquals(1, first.state().turn());
        assertEquals(List.of("HeroMoved"), first.events().stream().map(EventDto::type).toList());

        MoveResultDto second = facade.move(id, Direction.RIGHT);
        assertEquals("WON", second.state().status());
        assertEquals(List.of("HeroMoved", "GameEnded"),
                second.events().stream().map(EventDto::type).toList());
        assertEquals(2, second.events().get(0).turn());
    }

    @Test
    void moveIntoAWallChangesNothing() {
        String id = startGame().gameId();

        assertThrows(IllegalMoveException.class, () -> facade.move(id, Direction.UP));
        assertEquals(0, facade.get(id).turn());
    }

    @Test
    void moveOnAFinishedGameFails() {
        String id = startGame().gameId();
        facade.move(id, Direction.RIGHT);
        facade.move(id, Direction.RIGHT); // reaches the exit

        assertThrows(GameFinishedException.class, () -> facade.move(id, Direction.LEFT));
    }

    @Test
    void hudFollowsTheMoves() {
        String id = startGame().gameId();
        facade.move(id, Direction.RIGHT);

        assertEquals(1, facade.hud(id).turn());
        assertEquals(2, facade.hud(id).position().x());
    }

    @Test
    void restartKeepsIdAndSeedSoTheGameReplays() {
        GameStateDto start = startGame();
        String id = start.gameId();
        GameStateDto afterMove = facade.move(id, Direction.DOWN).state();

        GameStateDto restarted = facade.restart(id);
        assertEquals(start, restarted);                                    // same as a new game
        assertEquals(afterMove, facade.move(id, Direction.DOWN).state());  // same move, same result
    }

    @Test
    void deletedGameIsGone() {
        String id = startGame().gameId();
        facade.delete(id);

        assertThrows(GameNotFoundException.class, () -> facade.get(id));
    }

    @Test
    void mazesAreCopiedFromTheCatalogue() {
        assertEquals(List.of(new MazeSummaryDto("tiny", "Tiny", 9, 5)), facade.mazes());
    }

    @Test
    void levelsAreTheRegistryIds() {
        assertEquals(List.of("EASY", "MEDIUM", "HARD"), facade.levels());
    }
}
