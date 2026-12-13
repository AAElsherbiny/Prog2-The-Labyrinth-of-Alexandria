package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.domain.engine.GameSession;
import com.alexu.cse223.labyrinth.domain.engine.GemSpawner;
import com.alexu.cse223.labyrinth.domain.engine.TurnEngine;
import com.alexu.cse223.labyrinth.domain.events.DomainEvent;
import com.alexu.cse223.labyrinth.domain.events.EventBus;
import com.alexu.cse223.labyrinth.domain.events.HeroMoved;
import com.alexu.cse223.labyrinth.domain.events.LifeLost;
import com.alexu.cse223.labyrinth.domain.model.CellType;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.Hero;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.model.Position;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** Plays real turns and checks that A's observers see them. */
class HudWiringTest {

    @Test
    void steppingIntoAWellReachesTheHudAndTheLog() {
        // Top row: S . W . E   (entrance, floor, WELL, floor, exit)
        CellType F = CellType.FLOOR;
        CellType W = CellType.WALL;
        CellType[][] grid = {
                {CellType.ENTRANCE, F, CellType.WELL, F, CellType.EXIT},
                {F, W, F, W, F},
                {F, F, F, F, F}
        };
        Maze maze = new Maze(grid, Map.of());
        GameSession session = new GameSession("g1", maze, new Hero(maze.entrance()), List.of(), 1L, "EASY");

        // Wire everything the way C's facade will
        EventBus bus = new EventBus();
        HudProjector hud = new HudProjector(maze.entrance(), maze.exits(), "EASY");
        TurnEventLog log = new TurnEventLog();
        bus.subscribe(hud);
        bus.subscribe(log);
        TurnEngine engine = new TurnEngine(bus, new GemSpawner(0.0, 3));   // p = 0: no gems

        engine.playTurn(session, Direction.RIGHT);   // onto (1,0)
        log.drain();                                  // forget turn 1
        engine.playTurn(session, Direction.RIGHT);   // into the well at (2,0)

        // The log has exactly this turn's two events
        List<DomainEvent> turn2 = log.drain();
        assertEquals(2, turn2.size());
        assertEquals(HeroMoved.class, turn2.get(0).getClass());
        assertEquals(LifeLost.class, turn2.get(1).getClass());

        // The HUD followed the events: one life lost, back on the entrance
        HudDto view = hud.currentHud();
        assertEquals(2, view.lives());
        assertEquals(new PositionDto(0, 0), view.position());
        assertEquals(2, view.turn());
        assertEquals("E", view.bearing());
    }
}