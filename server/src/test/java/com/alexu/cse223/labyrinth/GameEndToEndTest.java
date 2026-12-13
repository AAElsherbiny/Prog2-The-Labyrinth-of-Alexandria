package com.alexu.cse223.labyrinth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.alexu.cse223.labyrinth.adapter.InMemoryMazeCatalog;
import com.alexu.cse223.labyrinth.adapter.MazeCatalog;
import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.StartGameRequest;
import com.alexu.cse223.labyrinth.domain.engine.GameFinishedException;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.facade.GameFacade;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;

/**
 * Starts the whole application with its real beans and plays a game to the end. It goes through
 * the facade; once the REST controller exists, the same steps can be sent over HTTP, where the
 * last one becomes status 409.
 */
@SpringBootTest
@Import(GameEndToEndTest.TinyMazeConfig.class)
class GameEndToEndTest {

    /** Replaces the shipped mazes with one tiny maze whose exit is two steps away. */
    @TestConfiguration
    static class TinyMazeConfig {
        @Bean
        @Primary // use this catalogue instead of the one in GameConfig
        MazeCatalog tinyMazeCatalog() {
            return new InMemoryMazeCatalog().register("tiny", "Tiny", () -> TestMazes.parse(
                    "#########",
                    "#S.E#...#",
                    "#.###.#.#",
                    "#.......#",
                    "#########"));
        }
    }

    @Autowired
    private GameFacade facade;

    @Test
    void twoMovesWinTheGameAndAThirdIsRejected() {
        String id = facade.start(new StartGameRequest("Ali", "tiny", "EASY", 42L)).gameId();

        facade.move(id, Direction.RIGHT);
        GameStateDto state = facade.move(id, Direction.RIGHT).state();

        assertEquals("WON", state.status());
        assertEquals(2, state.score().turns());
        assertEquals("WON", facade.hud(id).status());
        assertThrows(GameFinishedException.class, () -> facade.move(id, Direction.LEFT));
    }
}
