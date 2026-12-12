package com.alexu.cse223.labyrinth.api;

import com.alexu.cse223.labyrinth.adapter.UnknownMazeException;
import com.alexu.cse223.labyrinth.api.dto.ErrorDto;
import com.alexu.cse223.labyrinth.domain.engine.GameFinishedException;
import com.alexu.cse223.labyrinth.domain.engine.IllegalMoveException;
import com.alexu.cse223.labyrinth.domain.strategy.UnknownLevelException;
import com.alexu.cse223.labyrinth.facade.GameNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Turns every exception that escapes a controller into an HTTP status and an {@link ErrorDto}.
 *
 * <p>Controllers throw and never catch, so all error handling lives in this one class. Every
 * response has the same JSON shape, and none ever contains a stack trace.
 *
 * <p>Owner: D.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** Creates the handler; Spring calls this once at start-up. */
    public GlobalExceptionHandler() {
    }

    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    /**
     * Maps client mistakes about the game itself to 400 Bad Request.
     *
     * @param ex      a wall move, an unknown maze id or an unknown level id
     * @param request the failing request, used for the {@code path} field
     * @return status 400 with the exception's own message
     */
    @ExceptionHandler({IllegalMoveException.class, UnknownMazeException.class,
            UnknownLevelException.class})
    public ResponseEntity<ErrorDto> handleBadRequest(RuntimeException ex,
                                                     HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), request);
    }

    /**
     * Maps failed {@code @Valid} checks (for example a missing player name) to 400.
     *
     * @param ex      carries one field error per violated constraint
     * @param request the failing request
     * @return status 400 whose message lists each bad field, for example
     *         {@code "playerName: must not be blank"}
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorDto> handleValidation(MethodArgumentNotValidException ex,
                                                     HttpServletRequest request) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + ": " + error.getDefaultMessage())
                .sorted()
                .collect(Collectors.joining("; "));
        return build(HttpStatus.BAD_REQUEST, message, request);
    }

    /**
     * Maps an unreadable request body (broken JSON, or a value such as
     * {@code "direction":"JUMP"} that is not in the enum) to 400.
     *
     * @param ex      the parsing failure; its message is not shown because it exposes
     *                library internals
     * @param request the failing request
     * @return status 400 with a fixed, generic message
     */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorDto> handleUnreadableBody(HttpMessageNotReadableException ex,
                                                         HttpServletRequest request) {
        return build(HttpStatus.BAD_REQUEST,
                "Malformed JSON, or a value that is not allowed (for example an unknown direction)",
                request);
    }

    /**
     * Maps an unknown game id to 404 Not Found.
     *
     * @param ex      thrown by the facade
     * @param request the failing request
     * @return status 404 with the exception's message
     */
    @ExceptionHandler(GameNotFoundException.class)
    public ResponseEntity<ErrorDto> handleNotFound(GameNotFoundException ex,
                                                   HttpServletRequest request) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), request);
    }

    /**
     * Maps a move on a finished game to 409 Conflict: the request is well formed, but the
     * game's current state forbids it.
     *
     * @param ex      thrown by the engine
     * @param request the failing request
     * @return status 409 with the exception's message, for example "Game g1 is already WON"
     */
    @ExceptionHandler(GameFinishedException.class)
    public ResponseEntity<ErrorDto> handleFinished(GameFinishedException ex,
                                                   HttpServletRequest request) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), request);
    }

    /**
     * Catches everything not handled above.
     *
     * <p>Spring's own web exceptions (wrong HTTP method, unsupported media type, unknown URL)
     * already carry the right status, so that status is kept. Anything else is a bug: it is
     * logged in full on the server and answered with 500 and a generic message.
     *
     * @param ex      any other exception
     * @param request the failing request
     * @return the framework exception's own status, or 500 for a real bug
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorDto> handleAny(Exception ex, HttpServletRequest request) {
        if (ex instanceof ErrorResponse framework) {
            HttpStatus status = HttpStatus.resolve(framework.getStatusCode().value());
            if (status != null) {
                return build(status, framework.getBody().getDetail(), request);
            }
        }
        LOG.error("Unexpected error on {}", request.getRequestURI(), ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error", request);
    }

    private static ResponseEntity<ErrorDto> build(HttpStatus status, String message,
                                                  HttpServletRequest request) {
        ErrorDto body = new ErrorDto(Instant.now(), status.value(), status.getReasonPhrase(),
                message, request.getRequestURI());
        return ResponseEntity.status(status).body(body);
    }
}