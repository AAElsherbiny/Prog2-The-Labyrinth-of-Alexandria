package com.alexu.cse223.labyrinth.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class GameRegistryTest {

    private final GameRegistry registry = GameRegistry.getInstance();

    @BeforeEach
    void startEmpty() {
        registry.clear();   // the Singleton is shared, so clean it before every test
    }

    @Test
    void alwaysTheSameInstance() {
        assertSame(GameRegistry.getInstance(), GameRegistry.getInstance());
    }

    @Test
    void putThenGetThenRemove() {
        LiveGame game = TestGames.game("g1");
        registry.put(game);
        assertSame(game, registry.get("g1").orElseThrow());
        registry.remove("g1");
        assertTrue(registry.get("g1").isEmpty());
    }

    @Test
    void unknownIdGivesAnEmptyOptional() {
        assertTrue(registry.get("nope").isEmpty());
    }

    @Test
    void manyThreadsCanAddGamesAtTheSameTime() throws InterruptedException {
        List<LiveGame> games = new ArrayList<>();
        for (int i = 0; i < 500; i++) {
            games.add(TestGames.game("g" + i));
        }

        ExecutorService threads = Executors.newFixedThreadPool(10);   // 10 workers at once
        for (LiveGame game : games) {
            threads.submit(() -> registry.put(game));
        }
        threads.shutdown();
        assertTrue(threads.awaitTermination(10, TimeUnit.SECONDS));

        assertEquals(500, registry.size());   // no game lost
    }
}