package com.alexu.cse223.labyrinth.api.dto;

import java.util.List;

/**
 * Response of {@code POST /api/games/{id}/moves}: the new state plus the events of that turn.
 *
 * <p>Owner: B.
 *
 * @param state  the game after the turn
 * @param events this turn's events in the order they happened
 */
public record MoveResultDto(GameStateDto state, List<EventDto> events) {
}
