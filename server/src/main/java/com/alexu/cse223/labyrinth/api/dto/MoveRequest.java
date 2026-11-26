package com.alexu.cse223.labyrinth.api.dto;

import com.alexu.cse223.labyrinth.domain.model.Direction;
import jakarta.validation.constraints.NotNull;

/**
 * Body of {@code POST /api/games/{id}/moves}, for example {@code {"direction":"RIGHT"}}.
 *
 * <p>An unknown value such as {@code "JUMP"} fails JSON parsing and becomes HTTP 400.
 *
 * <p>Owner: D.
 *
 * @param direction the direction to move the hero; required
 */
public record MoveRequest(@NotNull Direction direction) {
}
