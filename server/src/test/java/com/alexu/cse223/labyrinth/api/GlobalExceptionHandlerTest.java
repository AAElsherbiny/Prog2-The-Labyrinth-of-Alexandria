package com.alexu.cse223.labyrinth.api;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.alexu.cse223.labyrinth.adapter.UnknownMazeException;
import com.alexu.cse223.labyrinth.domain.engine.GameFinishedException;
import com.alexu.cse223.labyrinth.domain.engine.IllegalMoveException;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import com.alexu.cse223.labyrinth.domain.model.GameOutcome;
import com.alexu.cse223.labyrinth.domain.model.Position;
import com.alexu.cse223.labyrinth.domain.strategy.UnknownLevelException;
import com.alexu.cse223.labyrinth.facade.GameFacade;
import com.alexu.cse223.labyrinth.facade.GameNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * One test per row of the error table: each exception must produce the right status and an
 * {@code ErrorDto} body. The facade is mocked so it can be told to throw.
 */
@WebMvcTest(GameController.class)
class GlobalExceptionHandlerTest {

    private static final String START_URL = "/api/games";
    private static final String MOVE_URL = "/api/games/g1/moves";

    @Autowired
    MockMvc mvc;

    @MockitoBean
    GameFacade facade;

    private ResultActions move(String body) throws Exception {
        return mvc.perform(post(MOVE_URL).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private ResultActions moveUp() throws Exception {
        return move("{\"direction\":\"UP\"}");
    }

    private ResultActions start(String body) throws Exception {
        return mvc.perform(post(START_URL).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void illegalMoveReturns400() throws Exception {
        when(facade.move("g1", Direction.UP)).thenThrow(new IllegalMoveException(new Position(0, 0)));

        moveUp().andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").value(containsString("Illegal move")))
                .andExpect(jsonPath("$.path").value(MOVE_URL))
                .andExpect(jsonPath("$.timestamp").exists());
    }

    @Test
    void unknownMazeReturns400() throws Exception {
        when(facade.start(any())).thenThrow(new UnknownMazeException("nope"));

        start("{\"playerName\":\"Sara\",\"mazeId\":\"nope\",\"level\":\"EASY\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("No maze with id nope"))
                .andExpect(jsonPath("$.path").value(START_URL));
    }

    @Test
    void unknownLevelReturns400() throws Exception {
        when(facade.start(any())).thenThrow(new UnknownLevelException("SUPERHARD"));

        start("{\"playerName\":\"Sara\",\"mazeId\":\"m1\",\"level\":\"SUPERHARD\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("No level with id SUPERHARD"));
    }

    @Test
    void missingPlayerNameReturns400AndNeverCallsFacade() throws Exception {
        start("{\"mazeId\":\"m1\",\"level\":\"EASY\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(containsString("playerName")))
                .andExpect(jsonPath("$.path").value(START_URL));

        verifyNoInteractions(facade);
    }

    @Test
    void missingDirectionReturns400() throws Exception {
        move("{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("direction")));

        verifyNoInteractions(facade);
    }

    @Test
    void unknownDirectionValueReturns400() throws Exception {
        move("{\"direction\":\"JUMP\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"));

        verifyNoInteractions(facade);
    }

    @Test
    void brokenJsonReturns400WithoutLeakingParserDetails() throws Exception {
        move("{\"direction\":").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value(not(containsString("Jackson"))));

        verifyNoInteractions(facade);
    }

    @Test
    void unknownGameIdReturns404() throws Exception {
        when(facade.get("zzz")).thenThrow(new GameNotFoundException("zzz"));

        mvc.perform(get("/api/games/zzz"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error").value("Not Found"))
                .andExpect(jsonPath("$.message").value("No game with id zzz"))
                .andExpect(jsonPath("$.path").value("/api/games/zzz"));
    }

    @Test
    void moveOnFinishedGameReturns409() throws Exception {
        when(facade.move("g1", Direction.UP))
                .thenThrow(new GameFinishedException("g1", GameOutcome.WON));

        moveUp().andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.error").value("Conflict"))
                .andExpect(jsonPath("$.message").value("Game g1 is already WON"))
                .andExpect(jsonPath("$.path").value(MOVE_URL));
    }

    @Test
    void unexpectedExceptionReturns500WithGenericMessageAndNoTrace() throws Exception {
        when(facade.move("g1", Direction.UP)).thenThrow(new RuntimeException("secret boom"));

        moveUp().andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.error").value("Internal Server Error"))
                .andExpect(jsonPath("$.message").value("Internal server error"))
                .andExpect(content().string(not(containsString("secret boom"))))
                .andExpect(jsonPath("$.stackTrace").doesNotExist())
                .andExpect(jsonPath("$.trace").doesNotExist());
    }

    @Test
    void wrongHttpMethodKeepsItsOwn405InsteadOf500() throws Exception {
        mvc.perform(put("/api/games/g1"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405))
                .andExpect(jsonPath("$.error").value("Method Not Allowed"));

        verifyNoInteractions(facade);
    }
}