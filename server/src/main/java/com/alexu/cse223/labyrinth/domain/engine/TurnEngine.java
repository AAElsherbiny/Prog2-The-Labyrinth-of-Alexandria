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
import com.alexu.cse223.labyrinth.domain.strategy.MoveContext;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.function.Predicate;

/**
 * Executes a single turn of the labyrinth game and enforces all domain rules.
 */
public class TurnEngine {

    private final EventPublisher eventPublisher;
    private final GemSpawner gemSpawner;

    /**
     * Constructs a TurnEngine.
     *
     * @param eventPublisher publisher notified of domain events during each turn
     * @param gemSpawner     spawner invoked at the end of active turns
     * @throws NullPointerException if any argument is null
     */
    public TurnEngine(EventPublisher eventPublisher, GemSpawner gemSpawner) {
        this.eventPublisher = Objects.requireNonNull(eventPublisher, "eventPublisher must not be null");
        this.gemSpawner     = Objects.requireNonNull(gemSpawner, "gemSpawner must not be null");
    }

    /**
     * Plays one complete turn for the given session in the requested direction.
     *
     * @param session   active game session to mutate
     * @param direction movement direction chosen by the player
     * @throws NullPointerException     if any argument is null
     * @throws GameFinishedException    if the game has already finished (WON or LOST)
     * @throws IllegalMoveException     if the move targets an off-grid cell or a WALL;
     *                                  nothing changes and no event is published
     */
    public void playTurn(GameSession session, Direction direction) {
        Objects.requireNonNull(session, "session must not be null");
        Objects.requireNonNull(direction, "direction must not be null");

        if (session.getOutcome() != null) {
            throw new GameFinishedException(session.getGameId(), session.getOutcome());
        }

        Maze maze = session.getMaze();
        Hero hero = session.getHero();
        Position heroOldPos = hero.position();
        Position targetPos = heroOldPos.move(direction);

        if (!maze.isWalkable(targetPos)) {
            throw new IllegalMoveException(targetPos);
        }

        List<DomainEvent> turnEvents = new ArrayList<>();
        boolean returnedToEntranceThisTurn = false;

        // 1. Move hero and consume turn
        session.incrementTurnCount();
        hero.moveTo(targetPos);
        turnEvents.add(new HeroMoved(session.getTurnCount(), heroOldPos, targetPos));

        // 2. Apply cell effects at hero's new position
        CellType landedCell = maze.cellAt(targetPos);

        if (landedCell == CellType.EXIT) {
            session.setOutcome(GameOutcome.WON);
            turnEvents.add(new GameEnded(session.getTurnCount(), GameOutcome.WON));
            publishAll(turnEvents);
            return;

        } else if (landedCell == CellType.WELL) {
            returnedToEntranceThisTurn = applyLifeLossAndReset(session, turnEvents);

        } else if (landedCell == CellType.LOOPHOLE) {
            Position partner = maze.loopholePartner(targetPos)
                    .orElseThrow(() -> new IllegalStateException("Unpaired loophole at " + targetPos));
            hero.moveTo(partner);
            turnEvents.add(new TeleportedThroughLoophole(session.getTurnCount(), targetPos, partner));

        } else if (session.getGems().remove(targetPos)) {
            session.incrementGemsCollected();
            hero.gainLife(); // Enforces Hero.MAX_LIVES (5)
            turnEvents.add(new GemCollected(session.getTurnCount(), targetPos, hero.lives()));        }

        // Check if hero walked directly onto an enemy (if not already sent to entrance)
        if (!returnedToEntranceThisTurn && isEnemyAt(session.getEnemies(), hero.position())) {
            returnedToEntranceThisTurn = applyLifeLossAndReset(session, turnEvents);
        }

        if (checkDefeat(session, turnEvents)) {
            publishAll(turnEvents);
            return;
        }

        // 3. Move enemies in fixed list order using MoveContext
        Position heroBeforeEnemyPhase = hero.position();
        List<Enemy> enemies = session.getEnemies();
        List<Position> enemyOldPositions = new ArrayList<>(enemies.size());
        Set<Position> occupiedByEnemies = new HashSet<>(enemies.size());

        for (Enemy enemy : enemies) {
            enemyOldPositions.add(enemy.position());
            occupiedByEnemies.add(enemy.position());
        }

        // Enemies just sent back to their start cells stay there for the rest of this turn.
        for (Enemy enemy : returnedToEntranceThisTurn ? List.<Enemy>of() : enemies) {
            Position currentEnemyPos = enemy.position();
            Predicate<Position> canEnter = pos ->
                    maze.isEnemyWalkable(pos) && !occupiedByEnemies.contains(pos);

            MoveContext context = new MoveContext(
                    currentEnemyPos,
                    heroBeforeEnemyPhase,
                    canEnter,
                    session.getRandomSource()
            );

            Position nextEnemyPos = enemy.strategy().nextPosition(context);
            if (!nextEnemyPos.equals(currentEnemyPos) && canEnter.test(nextEnemyPos)) {
                occupiedByEnemies.remove(currentEnemyPos);
                enemy.moveTo(nextEnemyPos);
                occupiedByEnemies.add(nextEnemyPos);
            }
        }

        // 4. Re-check collisions (direct contact or hero/enemy position swap)
        boolean enemyCollision = false;
        for (int i = 0; i < enemies.size(); i++) {
            Position enemyOld = enemyOldPositions.get(i);
            Position enemyNew = enemies.get(i).position();

            boolean sameCell = enemyNew.equals(heroBeforeEnemyPhase);
            boolean swappedCells = enemyNew.equals(heroOldPos) && enemyOld.equals(heroBeforeEnemyPhase);

            if (sameCell || swappedCells) {
                enemyCollision = true;
                break;
            }
        }

        // Rule R3: If hero was sent to entrance this turn and an enemy stands there, no extra life is lost
        if (enemyCollision && !returnedToEntranceThisTurn) {
            applyLifeLossAndReset(session, turnEvents);
            if (checkDefeat(session, turnEvents)) {
                    publishAll(turnEvents);
                return;
            }
        }

        // 5. Spawn gem on free FLOOR cell and publish events
        Set<Position> occupied = new HashSet<>(session.getGems());
        occupied.add(hero.position());
        for (Enemy enemy : enemies) {
            occupied.add(enemy.position());
        }

        gemSpawner.trySpawn(maze, occupied, session.getGems().size(), session.getRandomSource())
                .ifPresent(session.getGems()::add);

        publishAll(turnEvents);
    }

    private boolean applyLifeLossAndReset(GameSession session, List<DomainEvent> events) {
        Hero hero = session.getHero();
        hero.loseLife();
        hero.moveTo(session.getMaze().entrance());
        // The enemies go back to where they started the game.
        session.getEnemies().forEach(Enemy::resetToStart);
        events.add(new LifeLost(session.getTurnCount(), hero.lives()));
        return true;
    }

    private boolean checkDefeat(GameSession session, List<DomainEvent> events) {
        Hero hero = session.getHero();
        if (!hero.isAlive()) {
            session.setOutcome(GameOutcome.LOST);
            events.add(new GameEnded(session.getTurnCount(), GameOutcome.LOST));
            return true;
        }
        return false;
    }

    private boolean isEnemyAt(List<Enemy> enemies, Position pos) {
        for (Enemy enemy : enemies) {
            if (enemy.position().equals(pos)) {
                return true;
            }
        }
        return false;
    }

    private void publishAll(List<DomainEvent> events) {
        for (DomainEvent event : events) {
            eventPublisher.publish(event);
        }
    }
}