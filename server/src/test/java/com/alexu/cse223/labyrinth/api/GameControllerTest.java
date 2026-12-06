package com.alexu.cse223.labyrinth.api;

import static org.hamcrest.Matchers.endsWith;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.alexu.cse223.labyrinth.api.dto.EventDto;
import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.api.dto.MazeSummaryDto;
import com.alexu.cse223.labyrinth.api.dto.MoveResultDto;
import com.alexu.cse223.labyrinth.api.dto.PositionDto;
import com.alexu.cse223.labyrinth.api.dto.StartGameRequest;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.facade.GameFacade;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
// Spring Boot 4 packages. On Boot 3 use
// org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest instead.
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Tests the eight endpoints with a mocked {@link GameFacade}: each must return its success status
 * and call the facade exactly once with the right arguments. Error mapping is tested in
 * {@code GlobalExceptionHandlerTest}.
 */
@WebMvcTest(GameController.class)
class GameControllerTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    GameFacade facade;

    private static GameStateDto state(String id) {
        return new GameStateDto(id, "Sara", "maze1", "HARD", 8, 8, List.of(),
                new PositionDto(1, 1), 3, 0, 0, List.of(), List.of(), "RUNNING", null);
    }

    @Test
    void levelsReturns200AndTheRegistryIds() throws Exception {
        when(facade.levels()).thenReturn(List.of("EASY", "MEDIUM", "HARD"));

        mvc.perform(get("/api/levels"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0]").value("EASY"))
                .andExpect(jsonPath("$[2]").value("HARD"));

        verify(facade).levels();
        verifyNoMoreInteractions(facade);
    }

    @Test
    void mazesReturns200AndTheList() throws Exception {
        when(facade.mazes()).thenReturn(List.of(new MazeSummaryDto("maze1", "Catacombs", 8, 8)));

        mvc.perform(get("/api/mazes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("maze1"))
                .andExpect(jsonPath("$[0].width").value(8));

        verify(facade).mazes();
        verifyNoMoreInteractions(facade);
    }

    @Test
    void startReturns201WithLocationHeaderAndPassesTheRequest() throws Exception {
        StartGameRequest expected = new StartGameRequest("Sara", "maze1", "HARD", 42L);
        when(facade.start(expected)).thenReturn(state("g1"));

        mvc.perform(post("/api/games")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"playerName\":\"Sara\",\"mazeId\":\"maze1\","
                                + "\"level\":\"HARD\",\"seed\":42}"))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", endsWith("/api/games/g1")))
                .andExpect(jsonPath("$.gameId").value("g1"))
                .andExpect(jsonPath("$.lives").value(3));

        verify(facade).start(expected);
        verifyNoMoreInteractions(facade);
    }

    @Test
    void startWithoutSeedPassesNullSeed() throws Exception {
        StartGameRequest expected = new StartGameRequest("Sara", "maze1", "EASY", null);
        when(facade.start(expected)).thenReturn(state("g2"));

        mvc.perform(post("/api/games")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"playerName\":\"Sara\",\"mazeId\":\"maze1\",\"level\":\"EASY\"}"))
                .andExpect(status().isCreated());

        verify(facade).start(expected);
    }

    @Test
    void getReturns200AndTheState() throws Exception {
        when(facade.get("g1")).thenReturn(state("g1"));

        mvc.perform(get("/api/games/g1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.gameId").value("g1"))
                .andExpect(jsonPath("$.status").value("RUNNING"));

        verify(facade).get("g1");
        verifyNoMoreInteractions(facade);
    }

    @Test
    void moveReturns200WithStateAndEvents() throws Exception {
        MoveResultDto result = new MoveResultDto(state("g1"),
                List.of(new EventDto("HeroMoved", 1, Map.of())));
        when(facade.move("g1", Direction.RIGHT)).thenReturn(result);

        mvc.perform(post("/api/games/g1/moves")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"direction\":\"RIGHT\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state.gameId").value("g1"))
                .andExpect(jsonPath("$.events[0].type").value("HeroMoved"));

        verify(facade).move("g1", Direction.RIGHT);
        verifyNoMoreInteractions(facade);
    }

    @Test
    void hudReturns200AndTheHudValues() throws Exception {
        when(facade.hud("g1")).thenReturn(
                new HudDto(3, new PositionDto(1, 1), 0, 0, "HARD", "NE", 45.0, "RUNNING"));

        mvc.perform(get("/api/games/g1/hud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lives").value(3))
                .andExpect(jsonPath("$.bearing").value("NE"))
                .andExpect(jsonPath("$.position.x").value(1));

        verify(facade).hud("g1");
        verifyNoMoreInteractions(facade);
    }

    @Test
    void restartReturns200AndTheFreshState() throws Exception {
        when(facade.restart("g1")).thenReturn(state("g1"));

        mvc.perform(post("/api/games/g1/restart"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.gameId").value("g1"))
                .andExpect(jsonPath("$.turn").value(0));

        verify(facade).restart("g1");
        verifyNoMoreInteractions(facade);
    }

    @Test
    void deleteReturns204WithEmptyBody() throws Exception {
        mvc.perform(delete("/api/games/g1"))
                .andExpect(status().isNoContent())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().string(""));

        verify(facade).delete("g1");
        verifyNoMoreInteractions(facade);
    }
}