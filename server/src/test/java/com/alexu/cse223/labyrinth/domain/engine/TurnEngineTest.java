package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.EventPublisher;
import com.alexu.cse223.labyrinth.domain.events.GameEnded;
import com.alexu.cse223.labyrinth.domain.events.GemCollected;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoophole;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.Enemy;
import com.alexu.cse223.labyrinth.domain.strategy.EnemyMovementStrategy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class TurnEngineTest {

    private EventPublisher eventPublisher;
    private GemSpawner gemSpawner;
    private TurnEngine engine;

    /**
     * 5x5 test layout (coordinates x=0..4, y=0..4):
     * (0,0)=ENTRANCE  (1,0)=FLOOR     (2,0)=WELL      (3,0)=FLOOR     (4,0)=EXIT
     * (0,1)=FLOOR     (1,1)=WALL      (2,1)=FLOOR     (3,1)=WALL      (4,1)=FLOOR
     * (0,2)=LOOPHOLE  (1,2)=FLOOR     (2,2)=FLOOR     (3,2)=FLOOR     (4,2)=LOOPHOLE
     * (0,3)=FLOOR     (1,3)=FLOOR     (2,3)=FLOOR     (3,3)=FLOOR     (4,3)=FLOOR
     * (0,4)=FLOOR     (1,4)=FLOOR     (2,4)=FLOOR     (3,4)=FLOOR     (4,4)=FLOOR
     */
    private Maze buildMaze() {
        CellType F = CellType.FLOOR;
        CellType W = CellType.WALL;
        CellType[][] grid = {
                {CellType.ENTRANCE, F, CellType.WELL, F, CellType.EXIT},
                {F, W, F, W, F},
                {CellType.LOOPHOLE, F, F, F, CellType.LOOPHOLE},
                {F, F, F, F, F},
                {F, F, F, F, F}
        };
        Position portalA = new Position(0, 2);
        Position portalB = new Position(4, 2);
        Map<Position, Position> pairs = Map.of(
                portalA, portalB,
                portalB, portalA
        );
        return new Maze(grid, pairs);
    }

    private GameSession newSession(Maze maze, List<Enemy> enemies) {
        Hero hero = new Hero(maze.entrance());
        return new GameSession("test-game", maze, hero, enemies, 123L, "EASY");
    }

    private Enemy mockEnemy(Position startPos, EnemyMovementStrategy strategy) {
        Enemy enemy = mock(Enemy.class);
        final Position[] current = {startPos};
        when(enemy.position()).thenAnswer(inv -> current[0]);
        doAnswer(inv -> {
            current[0] = inv.getArgument(0);
            return null;
        }).when(enemy).moveTo(any(Position.class));
        doAnswer(inv -> {
            current[0] = startPos;
            return null;
        }).when(enemy).resetToStart();
        when(enemy.strategy()).thenReturn(strategy);
        return enemy;
    }

    @BeforeEach
    void setUp() {
        eventPublisher = mock(EventPublisher.class);
        gemSpawner = mock(GemSpawner.class);
        when(gemSpawner.trySpawn(any(), anySet(), anyInt(), any())).thenReturn(java.util.Optional.empty());
        engine = new TurnEngine(eventPublisher, gemSpawner);
    }

    @Test
    void constructorRejectsNullDependencies() {
        assertThrows(NullPointerException.class, () -> new TurnEngine(null, gemSpawner));
        assertThrows(NullPointerException.class, () -> new TurnEngine(eventPublisher, null));
    }

    @Test
    void legalMoveUpdatesHeroTurnAndPublishesEvent() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());

        engine.playTurn(session, Direction.RIGHT);

        assertEquals(new Position(1, 0), session.getHero().position());
        assertEquals(1, session.getTurnCount());
        assertTrue(session.getExplored().isEmpty()); // fog-of-war is the ExplorationTracker's job (F7)
        verify(gemSpawner).trySpawn(eq(maze), anySet(), eq(0), eq(session.getRandomSource()));

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher).publish(captor.capture());
        assertInstanceOf(HeroMoved.class, captor.getValue());
    }

    @Test
    void illegalMoveIntoWallOrOffGridDoesNotConsumeTurn() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());

        // Off-grid move (UP from (0,0))
        assertThrows(IllegalArgumentException.class, () -> engine.playTurn(session, Direction.UP));
        assertEquals(0, session.getTurnCount());
        assertEquals(new Position(0, 0), session.getHero().position());

        // Move into WALL at (1,1): first step RIGHT to (1,0), then DOWN into WALL
        engine.playTurn(session, Direction.RIGHT);
        assertEquals(1, session.getTurnCount());
        verify(gemSpawner, times(1)).trySpawn(any(), anySet(), anyInt(), any());

        assertThrows(IllegalArgumentException.class, () -> engine.playTurn(session, Direction.DOWN));
        assertEquals(1, session.getTurnCount());
        assertEquals(new Position(1, 0), session.getHero().position());
        verifyNoMoreInteractions(gemSpawner);
    }

    @Test
    void finishedGameRejectsFurtherMoves() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());
        session.setOutcome(GameOutcome.WON);

        assertThrows(IllegalStateException.class, () -> engine.playTurn(session, Direction.RIGHT));
        assertEquals(0, session.getTurnCount());
        verifyNoInteractions(eventPublisher, gemSpawner);
    }

    @Test
    void reachingExitWinsGameImmediately() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());
        session.getHero().moveTo(new Position(3, 0));

        engine.playTurn(session, Direction.RIGHT);

        assertEquals(GameOutcome.WON, session.getOutcome());
        assertEquals(1, session.getTurnCount());
        verifyNoInteractions(gemSpawner);

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(2)).publish(captor.capture());
        List<DomainEvent> events = captor.getAllValues();
        assertInstanceOf(HeroMoved.class, events.get(0));
        assertInstanceOf(GameEnded.class, events.get(1));
    }

    @Test
    void steppingOnWellLosesLifeAndResetsToEntrance() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());
        session.getHero().moveTo(new Position(1, 0));

        engine.playTurn(session, Direction.RIGHT); // Steps onto WELL at (2,0)

        assertEquals(Hero.START_LIVES - 1, session.getHero().lives());
        assertEquals(maze.entrance(), session.getHero().position());
        assertNull(session.getOutcome());

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(2)).publish(captor.capture());
        assertInstanceOf(HeroMoved.class, captor.getAllValues().get(0));
        assertInstanceOf(LifeLost.class, captor.getAllValues().get(1));
    }

    @Test
    void steppingOnLoopholeTeleportsWithoutRetriggering() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());
        session.getHero().moveTo(new Position(0, 1));

        engine.playTurn(session, Direction.DOWN); // Steps onto LOOPHOLE at (0,2) -> teleports to (4,2)

        assertEquals(new Position(4, 2), session.getHero().position());
        assertEquals(Hero.START_LIVES, session.getHero().lives());

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(2)).publish(captor.capture());
        assertInstanceOf(HeroMoved.class, captor.getAllValues().get(0));
        assertInstanceOf(TeleportedThroughLoophole.class, captor.getAllValues().get(1));
    }

    @Test
    void collectingGemAddsLifeUpToFiveCapAndRemovesGem() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());
        Position gem1 = new Position(1, 0);
        Position gem2 = new Position(1, 2);
        Position gem3 = new Position(1, 3);
        session.getGems().addAll(List.of(gem1, gem2, gem3));

        // 3 -> 4 lives
        engine.playTurn(session, Direction.RIGHT);
        assertEquals(4, session.getHero().lives());
        assertEquals(1, session.getGemsCollected());
        assertFalse(session.getGems().contains(gem1));

        // 4 -> 5 lives (cap reached)
        session.getHero().moveTo(new Position(0, 2));
        engine.playTurn(session, Direction.RIGHT);
        assertEquals(Hero.MAX_LIVES, session.getHero().lives());
        assertEquals(2, session.getGemsCollected());

        // 5 -> stays at 5 lives
        engine.playTurn(session, Direction.DOWN);
        assertEquals(Hero.MAX_LIVES, session.getHero().lives());
        assertEquals(3, session.getGemsCollected());

        verify(eventPublisher, atLeastOnce()).publish(any(GemCollected.class));
    }

    @Test
    void heroWalkingIntoEnemyLosesLifeAndResetsToEntrance() {
        Maze maze = buildMaze();
        EnemyMovementStrategy stayPut = ctx -> ctx.enemy();
        Enemy enemy = mockEnemy(new Position(1, 0), stayPut);
        GameSession session = newSession(maze, List.of(enemy));

        engine.playTurn(session, Direction.RIGHT); // Hero walks into enemy at (1,0)

        assertEquals(Hero.START_LIVES - 1, session.getHero().lives());
        assertEquals(maze.entrance(), session.getHero().position());

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(2)).publish(captor.capture());
        assertInstanceOf(HeroMoved.class, captor.getAllValues().get(0));
        assertInstanceOf(LifeLost.class, captor.getAllValues().get(1));
    }

    @Test
    void losingALifeSendsEnemiesBackToTheirStartCells() {
        Maze maze = buildMaze();
        // First enemy stays at (1,0); the second wanders from (3,3) to (3,2) each turn.
        Enemy blocker = mockEnemy(new Position(1, 0), ctx -> ctx.enemy());
        Enemy wanderer = mockEnemy(new Position(3, 3), ctx -> new Position(3, 2));
        GameSession session = newSession(maze, List.of(blocker, wanderer));
        wanderer.moveTo(new Position(3, 2)); // it has already left its start cell

        engine.playTurn(session, Direction.RIGHT); // hero walks into the blocker and loses a life

        assertEquals(new Position(1, 0), blocker.position());
        assertEquals(new Position(3, 3), wanderer.position());
    }

    @Test
    void enemyWalkingOntoHeroLosesLifeAndResetsToEntrance() {
        Maze maze = buildMaze();
        // Enemy at (2,2) moves LEFT onto hero at (1,2)
        EnemyMovementStrategy moveLeft = ctx -> new Position(1, 2);
        Enemy enemy = mockEnemy(new Position(2, 2), moveLeft);
        GameSession session = newSession(maze, List.of(enemy));
        session.getHero().moveTo(new Position(0, 2));

        // Hero moves RIGHT to (1,2) while enemy at (2,2) moves LEFT to (1,2)
        engine.playTurn(session, Direction.RIGHT);

        assertEquals(Hero.START_LIVES - 1, session.getHero().lives());
        assertEquals(maze.entrance(), session.getHero().position());

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(2)).publish(captor.capture());
        assertInstanceOf(HeroMoved.class, captor.getAllValues().get(0));
        assertInstanceOf(LifeLost.class, captor.getAllValues().get(1));
    }

    @Test
    void heroAndEnemySwappingPositionsCountsAsCollision() {
        Maze maze = buildMaze();
        // Hero at (1,2) moves RIGHT to (2,2); Enemy at (2,2) moves LEFT to (1,2)
        EnemyMovementStrategy moveLeft = ctx -> new Position(1, 2);
        Enemy enemy = mockEnemy(new Position(2, 2), moveLeft);
        GameSession session = newSession(maze, List.of(enemy));
        session.getHero().moveTo(new Position(1, 2));

        engine.playTurn(session, Direction.RIGHT);

        assertEquals(Hero.START_LIVES - 1, session.getHero().lives());
        assertEquals(maze.entrance(), session.getHero().position());

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(2)).publish(captor.capture());
        assertInstanceOf(HeroMoved.class, captor.getAllValues().get(0));
        assertInstanceOf(LifeLost.class, captor.getAllValues().get(1));
    }

    @Test
    void entranceSpawnImmunityPreventsDoubleLifeLossOnSameTurn() {
        Maze maze = buildMaze();
        // Enemy stands on ENTRANCE (0,0) and stays put
        EnemyMovementStrategy stayPut = ctx -> ctx.enemy();
        Enemy enemyOnEntrance = mockEnemy(new Position(0, 0), stayPut);
        GameSession session = newSession(maze, List.of(enemyOnEntrance));
        session.getHero().moveTo(new Position(1, 0));

        // Hero steps RIGHT into WELL at (2,0) -> loses 1 life, sent back to (0,0) where enemy stands
        engine.playTurn(session, Direction.RIGHT);

        // Rule R3: Only 1 life lost (from the well), no extra life lost at entrance
        assertEquals(Hero.START_LIVES - 1, session.getHero().lives());
        assertEquals(maze.entrance(), session.getHero().position());

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(2)).publish(captor.capture());
        assertInstanceOf(HeroMoved.class, captor.getAllValues().get(0));
        assertInstanceOf(LifeLost.class, captor.getAllValues().get(1));
    }

    @Test
    void twoEnemiesCannotOccupySameCell() {
        Maze maze = buildMaze();
        Position contestedCell = new Position(2, 3);
        EnemyMovementStrategy moveToContested = ctx -> contestedCell;

        Enemy firstEnemy = mockEnemy(new Position(1, 3), moveToContested);
        Enemy secondEnemy = mockEnemy(new Position(3, 3), moveToContested);
        GameSession session = newSession(maze, List.of(firstEnemy, secondEnemy));
        session.getHero().moveTo(new Position(0, 0));

        engine.playTurn(session, Direction.DOWN);

        // First enemy claims (2,3); second enemy is blocked and stays at (3,3)
        assertEquals(contestedCell, firstEnemy.position());
        assertEquals(new Position(3, 3), secondEnemy.position());
    }

    @Test
    void losingLastLifeEndsGameInLost() {
        Maze maze = buildMaze();
        GameSession session = newSession(maze, List.of());
        session.getHero().loseLife();
        session.getHero().loseLife(); // 1 life left
        session.getHero().moveTo(new Position(1, 0));

        engine.playTurn(session, Direction.RIGHT); // Steps on WELL -> 0 lives

        assertEquals(0, session.getHero().lives());
        assertEquals(GameOutcome.LOST, session.getOutcome());
        verifyNoInteractions(gemSpawner);

        ArgumentCaptor<DomainEvent> captor = ArgumentCaptor.forClass(DomainEvent.class);
        verify(eventPublisher, times(3)).publish(captor.capture());
        List<DomainEvent> events = captor.getAllValues();
        assertInstanceOf(HeroMoved.class, events.get(0));
        assertInstanceOf(LifeLost.class, events.get(1));
        assertInstanceOf(GameEnded.class, events.get(2));
    }
}