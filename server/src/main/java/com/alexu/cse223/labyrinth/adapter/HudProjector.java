package com.alexu.cse223.labyrinth.adapter;
import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.domain.events.GameEnded;
import com.alexu.cse223.labyrinth.domain.events.GemCollected;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.events.TeleportedThroughLoophole;
import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.GameObserver;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;

/**
 * Observer that keeps the HUD values of one game up to date from its events alone. It never reads
 * the game session: the HUD is fed by events, not by polling (spec 2.4).
 *
 * <p>Owner: A. Day-1 stub: the bodies are filled in during the week.
 */
public class HudProjector implements GameObserver {

    /**
     * Creates the projector with the game's starting values: 3 lives, turn 0, no gems, hero on
     * the entrance.
     *
     * @param entrance the maze entrance; also where the hero returns after a life is lost
     * @param exits    the maze exits, used for the compass; at least one
     * @param level    the level id shown on the HUD
     */

        //Things that never change during a game ----
        private final Position entrance;
        private final List<Position> exits;
        private final String level;

        //Things that change as events arrive ----
        private int lives;
        private Position position;
        private int turn;
        private int gemsCollected;
        private String status;

    public HudProjector(Position entrance, List<Position> exits, String level) {
        //Remember the fixed facts about this game
        this.entrance = entrance;
        this.exits = exits;
        this.level = level;

        // Starting values of a new game
        this.lives = Hero.START_LIVES;   // 3
        this.position = entrance;        // the hero starts on the entrance
        this.turn = 0;                   // no move yet
        this.gemsCollected = 0;
        this.status = "RUNNING";
    }
        /**
     * Updates the stored HUD values from one event and recomputes the compass bearing.
     *
     * @param event any domain event; every type is handled
     */
    @Override
    public void onEvent(DomainEvent event) {
        turn = event.turn();   // every event knows its turn number

        switch (event) {
            case HeroMoved moved -> position = moved.to();

            case TeleportedThroughLoophole jump -> position = jump.to();

            case LifeLost lost -> {
                lives = lost.livesRemaining();
                position = entrance;           // after losing a life, back to the start
            }

            case GemCollected gem -> {
                gemsCollected++;               // ++ means "add 1"
                lives = gem.livesAfter();      // the engine already applied the 5-life cap
            }

            case GameEnded ended -> status = ended.outcome().name();   // "WON" or "LOST"
        }
    }

    /**
     * Returns the HUD as it stands after the last event received.
     *
     * @return a new DTO
     */
    public HudDto currentHud() {
        Position exit = Compass.nearestExit(position, exits);
        String bearing = Compass.bearing(position, exit);
        double degrees = (bearing == null) ? 0.0 : Compass.degrees(position, exit);

        return new HudDto(
                lives,
                new PositionDto(position.x(), position.y()),
                turn,
                gemsCollected,
                level,
                bearing,
                degrees,
                status);
    }
}
