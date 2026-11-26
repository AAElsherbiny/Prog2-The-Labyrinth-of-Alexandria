package com.alexu.cse223.labyrinth.api.dto;

import java.util.Map;

/**
 * One domain event of a turn, in JSON, for example
 * {@code {"type":"LifeLost","turn":7,"details":{"livesRemaining":2}}}.
 *
 * <p>Owner: B (record), filled by A's {@code EventDtoMapper}.
 *
 * @param type    the event's simple class name, for example {@code "GemCollected"}
 * @param turn    the turn the event happened in, counted from 1
 * @param details the event's other fields by name; empty if it has none
 */
public record EventDto(String type, int turn, Map<String, Object> details) {
}
