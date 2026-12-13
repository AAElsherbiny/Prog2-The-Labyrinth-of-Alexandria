package com.alexu.cse223.labyrinth.api.dto;

import java.time.Instant;

/**
 * The single JSON shape returned for every error (400, 404, 409, 500). Never contains a stack
 * trace.
 *
 * <p>Owner: D.
 *
 * @param timestamp when the error happened
 * @param status    the HTTP status code, for example 409
 * @param error     the status reason phrase, for example {@code "Conflict"}
 * @param message   a human-readable explanation, for example {@code "Game abc is already WON"}
 * @param path      the request path that failed
 */
public record ErrorDto(Instant timestamp, int status, String error, String message, String path) {
}
