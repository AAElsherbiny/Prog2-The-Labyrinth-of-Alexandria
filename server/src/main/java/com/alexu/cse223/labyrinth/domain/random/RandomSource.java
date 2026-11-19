package com.alexu.cse223.labyrinth.domain.random;

/**
 * The only source of randomness the game is allowed to use.
 *
 * <p>Gem spawning and enemy movement draw numbers from here instead of calling
 * {@code Math.random()}, so tests can inject scripted values.
 *
 * <p><b>Determinism contract:</b> two games created with the same seed must make
 * the same draws in the same order. Replay depends on this, so implementations
 * must not draw extra values or reorder draws.
 */
public interface RandomSource {

    /**
     * Draws a uniformly distributed integer.
     *
     * @param bound the exclusive upper bound, must be positive
     * @return a value from 0 (inclusive) to {@code bound} (exclusive)
     * @throws IllegalArgumentException if {@code bound} is zero or negative
     */
    int nextInt(int bound);

    /**
     * Draws a uniformly distributed double, for probability checks such as
     * "does a gem spawn this turn".
     *
     * @return a value from 0.0 (inclusive) to 1.0 (exclusive)
     */
    double nextDouble();
}
