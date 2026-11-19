package com.alexu.cse223.labyrinth.domain.random;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

/**
 * Test double that returns pre-chosen values in order, for example
 * {@code new ScriptedRandomSource(0.05, 2)}: the next nextDouble() gives 0.05
 * and the next nextInt(n) gives 2.
 */
public final class ScriptedRandomSource implements RandomSource {

    private final Deque<Number> values = new ArrayDeque<>();

    /**
     * Creates a source that returns the given values, one per draw, in order.
     *
     * @param script the values to return, in draw order
     */
    public ScriptedRandomSource(Number... script) {
        values.addAll(List.of(script));
    }

    /**
     * Returns the next scripted value as an int.
     *
     * @param bound the exclusive upper bound the caller expects
     * @return the next scripted value
     * @throws IllegalStateException if the script is empty or the value is outside [0, bound)
     */
    @Override
    public int nextInt(int bound) {
        int value = next().intValue();
        if (value < 0 || value >= bound) {
            throw new IllegalStateException("Scripted value " + value + " is outside [0, " + bound + ")");
        }
        return value;
    }

    /**
     * Returns the next scripted value as a double.
     *
     * @return the next scripted value
     * @throws IllegalStateException if the script is empty
     */
    @Override
    public double nextDouble() {
        return next().doubleValue();
    }

    /**
     * Counts the scripted values not yet drawn.
     *
     * @return the number of unused values
     */
    public int remaining() {
        return values.size();
    }

    private Number next() {
        Number value = values.pollFirst();
        if (value == null) {
            throw new IllegalStateException("Script exhausted: more draws than scripted values");
        }
        return value;
    }
}
