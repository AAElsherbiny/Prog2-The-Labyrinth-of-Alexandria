package com.alexu.cse223.labyrinth.domain.random;

import java.util.Random;

/**
 * Production {@link RandomSource} backed by {@link java.util.Random} with a fixed seed.
 * Two instances built with the same seed produce identical sequences, which is
 * what makes a game replayable.
 */
public final class SeededRandomSource implements RandomSource {

    private final Random random;

    /**
     * Creates a source whose sequence is fully determined by the seed.
     *
     * @param seed the seed; the same seed always gives the same draws
     */
    public SeededRandomSource(long seed) {
        this.random = new Random(seed);
    }

    /** {@inheritDoc} */
    @Override
    public int nextInt(int bound) {
        return random.nextInt(bound);
    }

    /** {@inheritDoc} */
    @Override
    public double nextDouble() {
        return random.nextDouble();
    }
}
