package com.alexu.cse223.labyrinth.facade;

import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.api.dto.HudDto;
import com.alexu.cse223.labyrinth.api.dto.MazeSummaryDto;
import com.alexu.cse223.labyrinth.api.dto.MoveResultDto;
import com.alexu.cse223.labyrinth.api.dto.StartGameRequest;
import com.alexu.cse223.labyrinth.domain.model.Direction;
import java.util.List;

/**
 * The single entry point into the game. REST controllers talk only to this interface; it hides
 * the catalogue, builder, engine, event bus, observers and repository.
 *
 * <p>Owner: C.
 */
public interface GameFacade {

    /**
     * Starts a new game.
     *
     * @param request player name, maze id, level id and optional seed
     * @return the new game's state, including its id
     * @throws com.alexu.cse223.labyrinth.adapter.UnknownMazeException if the maze id is unknown
     * @throws com.alexu.cse223.labyrinth.domain.strategy.UnknownLevelException if the level id is
     *         unknown
     */
    GameStateDto start(StartGameRequest request);

    /**
     * Plays one turn.
     *
     * @param gameId    the game
     * @param direction where the hero moves
     * @return the state after the turn and the events of that turn
     * @throws GameNotFoundException if no game has this id
     * @throws com.alexu.cse223.labyrinth.domain.engine.GameFinishedException if the game has ended
     * @throws com.alexu.cse223.labyrinth.domain.engine.IllegalMoveException if the move hits a wall
     *         or leaves the grid; nothing changes
     */
    MoveResultDto move(String gameId, Direction direction);

    /**
     * Returns a game's current state.
     *
     * @param gameId the game
     * @return the state
     * @throws GameNotFoundException if no game has this id
     */
    GameStateDto get(String gameId);

    /**
     * Returns a game's HUD.
     *
     * @param gameId the game
     * @return the HUD values
     * @throws GameNotFoundException if no game has this id
     */
    HudDto hud(String gameId);

    /**
     * Restarts a game with the same maze, level and seed (decision R9), keeping its id.
     *
     * @param gameId the game
     * @return the fresh state
     * @throws GameNotFoundException if no game has this id
     */
    GameStateDto restart(String gameId);

    /**
     * Deletes a game.
     *
     * @param gameId the game
     * @throws GameNotFoundException if no game has this id
     */
    void delete(String gameId);

    /**
     * Lists the available mazes.
     *
     * @return one summary per maze
     */
    List<MazeSummaryDto> mazes();

    /**
     * Lists the ids of the available levels.
     *
     * @return the level ids in registration order, for example {@code ["EASY","MEDIUM","HARD"]}
     */
    List<String> levels();
}
