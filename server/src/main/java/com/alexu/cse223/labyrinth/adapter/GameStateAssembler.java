package com.alexu.cse223.labyrinth.adapter;

import com.alexu.cse223.labyrinth.api.dto.GameStateDto;
import com.alexu.cse223.labyrinth.domain.engine.VisibilityPolicy;
import com.alexu.cse223.labyrinth.repository.LiveGame;

/**
 * Adapter from the domain to the API: turns a live game into the {@link GameStateDto} the client
 * receives, applying fog-of-war so hidden enemies, gems and cells are never sent.
 *
 * <p>Owner: B. Day-1 stub: the bodies are filled in during the week.
 */
public class GameStateAssembler {

    /**
     * Creates an assembler that uses the given policy to hide cells.
     *
     * @param visibility decides what the player may see
     */
    public GameStateAssembler(VisibilityPolicy visibility) {
        throw new UnsupportedOperationException("TODO B: GameStateAssembler constructor");
    }

    /**
     * Builds the client view of a game.
     *
     * @param game the live game
     * @return a new DTO; enemies and gems only on VISIBLE cells, cell types null on HIDDEN cells,
     *         and a score once the game has ended
     */
    public GameStateDto toDto(LiveGame game) {
        throw new UnsupportedOperationException("TODO B: toDto");
    }
}
