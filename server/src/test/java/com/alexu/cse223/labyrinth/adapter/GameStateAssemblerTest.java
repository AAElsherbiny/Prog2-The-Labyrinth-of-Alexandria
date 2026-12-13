package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.TestMazes;
import com.alexu.cse223.labyrinth.api.dto.CellDto;
import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.api.dto.ScoreDto;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.GemSpawner;
import com.alexu.cse223.labyrinth.domain.engine.TurnEngine;
import com.alexu.cse223.labyrinth.domain.engine.VisibilityPolicy;
import com.alexu.cse223.labyrinth.domain.events.EventBus;
import com.alexu.cse223.labyrinth.domain.model.CellVisibility;
import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.RandomWalkStrategy;
import com.alexu.cse223.labyrinth.repository.LiveGame;
import java.util.List;
import org.junit.jupiter.api.Test;

class GameStateAssemblerTest {

    /** 12 columns by 5 rows. With radius 3 and the hero on the entrance, cells with x*x + y*y <= 9 are visible. */
    private static final Maze MAZE = TestMazes.parse(
            "S...........",
            "............",
            "............",
            "............",
            "...........E");

    private final GameStateAssembler assembler = new GameStateAssembler(new VisibilityPolicy(3));

    private static Enemy enemyAt(int x, int y) {
        return new Enemy(new Position(x, y), new RandomWalkStrategy());
    }

    private static LiveGame liveGame(GameSession session) {
        EventBus bus = new EventBus();
        return new LiveGame("kom", "Sara", session,
                new TurnEngine(bus, new GemSpawner(0.0, 0)),
                bus,
                new HudProjector(MAZE.entrance(), MAZE.exits(), session.getLevel()),
                new TurnEventLog());
    }

    private static GameSession newSession(Enemy... enemies) {
        return new GameSession("g1", MAZE, new Hero(MAZE.entrance()), List.of(enemies), 1L, "EASY");
    }

    private static CellDto cellAt(GameStateDto dto, int x, int y) {
        return dto.cells().stream().filter(c -> c.x() == x && c.y() == y).findFirst().orElseThrow();
    }

    @Test
    void copiesTheBasicFieldsOfAGameThatJustStarted() {
        GameStateDto dto = assembler.toDto(liveGame(newSession()));

        assertEquals("g1", dto.gameId());
        assertEquals("Sara", dto.playerName());
        assertEquals("kom", dto.mazeId());
        assertEquals("EASY", dto.level());
        assertEquals(12, dto.width());
        assertEquals(5, dto.height());
        assertEquals(new PositionDto(0, 0), dto.hero());
        assertEquals(3, dto.lives());
        assertEquals(0, dto.turn());
        assertEquals(0, dto.gemsCollected());
        assertEquals("RUNNING", dto.status());
        assertNull(dto.score());
    }

    @Test
    void sendsOneCellPerMazeCellInRowMajorOrder() {
        GameStateDto dto = assembler.toDto(liveGame(newSession()));

        assertEquals(60, dto.cells().size());
        assertEquals(new CellDto(0, 0, CellVisibility.VISIBLE, "ENTRANCE"), dto.cells().get(0));
        assertEquals(1, dto.cells().get(1).x());
        assertEquals(0, dto.cells().get(1).y());
        assertEquals(0, dto.cells().get(12).x());
        assertEquals(1, dto.cells().get(12).y());
    }

    @Test
    void visibleCellsShowTheirTypeAndHiddenCellsShowNone() {
        GameStateDto dto = assembler.toDto(liveGame(newSession()));

        assertEquals(new CellDto(2, 2, CellVisibility.VISIBLE, "FLOOR"), cellAt(dto, 2, 2));
        assertEquals(new CellDto(3, 3, CellVisibility.HIDDEN, null), cellAt(dto, 3, 3));
        assertEquals(new CellDto(4, 3, CellVisibility.HIDDEN, null), cellAt(dto, 4, 3));
        assertEquals(new CellDto(11, 4, CellVisibility.HIDDEN, null), cellAt(dto, 11, 4));
    }

    @Test
    void exploredCellsShowTheirTypeButAreMarkedExplored() {
        GameSession session = newSession();
        session.getExplored().add(new Position(11, 4));

        GameStateDto dto = assembler.toDto(liveGame(session));

        assertEquals(new CellDto(11, 4, CellVisibility.EXPLORED, "EXIT"), cellAt(dto, 11, 4));
    }

    @Test
    void anEnemyOnAVisibleCellAppearsAndOneOnAHiddenCellDoesNot() {
        GameSession session = newSession(enemyAt(2, 2), enemyAt(8, 2));

        GameStateDto dto = assembler.toDto(liveGame(session));

        assertEquals(List.of(new PositionDto(2, 2)), dto.enemies());
    }

    @Test
    void anEnemyOnAnExploredButNotVisibleCellDoesNotAppear() {
        GameSession session = newSession(enemyAt(8, 2));
        session.getExplored().add(new Position(8, 2));

        GameStateDto dto = assembler.toDto(liveGame(session));

        assertEquals(CellVisibility.EXPLORED, cellAt(dto, 8, 2).visibility());
        assertTrue(dto.enemies().isEmpty());
    }

    @Test
    void gemsFollowTheSameRuleAndAreSortedByRowThenColumn() {
        GameSession session = newSession();
        session.getGems().add(new Position(1, 2));
        session.getGems().add(new Position(2, 1));
        session.getGems().add(new Position(10, 3));

        GameStateDto dto = assembler.toDto(liveGame(session));

        assertEquals(List.of(new PositionDto(2, 1), new PositionDto(1, 2)), dto.gems());
    }

    @Test
    void whatIsVisibleFollowsTheHero() {
        GameSession session = newSession(enemyAt(8, 2));
        session.getHero().moveTo(new Position(7, 2));

        GameStateDto dto = assembler.toDto(liveGame(session));

        assertEquals(new PositionDto(7, 2), dto.hero());
        assertEquals(List.of(new PositionDto(8, 2)), dto.enemies());
        assertEquals(CellVisibility.VISIBLE, cellAt(dto, 8, 2).visibility());
        assertEquals(CellVisibility.HIDDEN, cellAt(dto, 0, 0).visibility());
    }

    @Test
    void aWonGameShowsItsStatusAndScore() {
        GameSession session = newSession();
        session.incrementTurnCount();
        session.incrementTurnCount();
        session.incrementTurnCount();
        session.incrementGemsCollected();
        session.setOutcome(GameOutcome.WON);

        GameStateDto dto = assembler.toDto(liveGame(session));

        assertEquals("WON", dto.status());
        ScoreDto score = dto.score();
        assertNotNull(score);
        assertEquals(1, score.gemsCollected());
        assertEquals(3, score.turns());
        assertEquals(3, score.livesRemaining());
        assertTrue(score.elapsedSeconds() >= 0);
    }

    @Test
    void aLostGameShowsItsStatusAndTheLivesLeft() {
        GameSession session = newSession();
        session.getHero().loseLife();
        session.getHero().loseLife();
        session.getHero().loseLife();
        session.setOutcome(GameOutcome.LOST);

        GameStateDto dto = assembler.toDto(liveGame(session));

        assertEquals("LOST", dto.status());
        assertEquals(0, dto.lives());
        assertEquals(0, dto.score().livesRemaining());
    }

    @Test
    void aRunningGameHasNoScore() {
        assertNull(assembler.toDto(liveGame(newSession())).score());
        assertFalse(assembler.toDto(liveGame(newSession())).cells().isEmpty());
    }

    @Test
    void rejectsNullArguments() {
        assertThrows(NullPointerException.class, () -> new GameStateAssembler(null));
        assertThrows(NullPointerException.class, () -> assembler.toDto(null));
    }
}