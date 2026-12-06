package com.alexu.cse223.labyrinth.api;

import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.api.dto.MazeSummaryDto;
import com.alexu.cse223.labyrinth.api.dto.MoveRequest;
import com.alexu.cse223.labyrinth.api.dto.MoveResultDto;
import com.alexu.cse223.labyrinth.api.dto.StartGameRequest;
import com.alexu.cse223.labyrinth.facade.GameFacade;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/**
 * The HTTP face of the game: eight endpoints under {@code /api}, each translating one request
 * into one {@link GameFacade} call.
 *
 * <p>The controller contains no game logic and no error handling. Every failure is an exception
 * thrown by the facade and turned into a status code and an {@code ErrorDto} by
 * {@code GlobalExceptionHandler}.
 *
 * <p>Owner: D.
 */
@RestController
@RequestMapping("/api")
public class GameController {

    private final GameFacade facade;

    /**
     * Creates the controller.
     *
     * @param facade the only collaborator; every endpoint delegates to it, never null
     * @throws NullPointerException if {@code facade} is null
     */
    public GameController(GameFacade facade) {
        this.facade = Objects.requireNonNull(facade, "facade");
    }

    /**
     * {@code GET /api/levels}: lists the level ids a game can be started with. A new
     * {@code LevelDefinition} bean appears here with no change to this class.
     *
     * @return the level ids in registration order, for example {@code ["EASY","MEDIUM","HARD"]},
     *         status 200
     */
    @GetMapping("/levels")
    public List<String> levels() {
        return facade.levels();
    }

    /**
     * {@code GET /api/mazes}: lists the mazes a game can be started on.
     *
     * @return one summary per maze, status 200
     */
    @GetMapping("/mazes")
    public List<MazeSummaryDto> mazes() {
        return facade.mazes();
    }

    /**
     * {@code POST /api/games}: starts a new game.
     *
     * @param request player name, maze id, level id and optional seed; validated before the call
     * @return status 201 with the new state in the body and a {@code Location} header pointing to
     *         {@code /api/games/{id}}
     * @throws org.springframework.web.bind.MethodArgumentNotValidException if a required field is
     *         blank (mapped to 400)
     * @throws com.alexu.cse223.labyrinth.adapter.UnknownMazeException if the maze id is unknown
     *         (mapped to 400)
     * @throws com.alexu.cse223.labyrinth.domain.strategy.UnknownLevelException if the level id is
     *         unknown (mapped to 400)
     */
    @PostMapping("/games")
    public ResponseEntity<GameStateDto> start(@Valid @RequestBody StartGameRequest request) {
        GameStateDto state = facade.start(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(state.gameId())
                .toUri();
        return ResponseEntity.created(location).body(state);
    }

    /**
     * {@code GET /api/games/{id}}: returns a game's current state.
     *
     * @param id the game id from the URL
     * @return the state, status 200
     * @throws com.alexu.cse223.labyrinth.facade.GameNotFoundException if no game has this id
     *         (mapped to 404)
     */
    @GetMapping("/games/{id}")
    public GameStateDto get(@PathVariable String id) {
        return facade.get(id);
    }

    /**
     * {@code POST /api/games/{id}/moves}: plays one turn.
     *
     * @param id   the game id from the URL
     * @param body the direction to move; required
     * @return the state after the turn and that turn's events, status 200
     * @throws com.alexu.cse223.labyrinth.facade.GameNotFoundException if no game has this id
     *         (404)
     * @throws com.alexu.cse223.labyrinth.domain.engine.IllegalMoveException if the move hits a
     *         wall or leaves the grid (400)
     * @throws com.alexu.cse223.labyrinth.domain.engine.GameFinishedException if the game has
     *         ended (409)
     */
    @PostMapping("/games/{id}/moves")
    public MoveResultDto move(@PathVariable String id, @Valid @RequestBody MoveRequest body) {
        return facade.move(id, body.direction());
    }

    /**
     * {@code GET /api/games/{id}/hud}: returns the HUD values.
     *
     * @param id the game id from the URL
     * @return lives, position, turn, gems, level and compass bearing, status 200
     * @throws com.alexu.cse223.labyrinth.facade.GameNotFoundException if no game has this id
     *         (404)
     */
    @GetMapping("/games/{id}/hud")
    public HudDto hud(@PathVariable String id) {
        return facade.hud(id);
    }

    /**
     * {@code POST /api/games/{id}/restart}: restarts a game with the same maze, level and seed.
     *
     * @param id the game id from the URL
     * @return the fresh state, status 200
     * @throws com.alexu.cse223.labyrinth.facade.GameNotFoundException if no game has this id
     *         (404)
     */
    @PostMapping("/games/{id}/restart")
    public GameStateDto restart(@PathVariable String id) {
        return facade.restart(id);
    }

    /**
     * {@code DELETE /api/games/{id}}: deletes a game.
     *
     * @param id the game id from the URL
     * @throws com.alexu.cse223.labyrinth.facade.GameNotFoundException if no game has this id
     *         (404)
     */
    @DeleteMapping("/games/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        facade.delete(id);
    }
}