package com.alexu.cse223.labyrinth.repository;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class InMemoryGameRepositoryTest {

    private final InMemoryGameRepository repository = new InMemoryGameRepository();

    @BeforeEach
    void startEmpty() {
        GameRegistry.getInstance().clear();
    }

    @Test
    void saveFindDelete() {
        LiveGame game = TestGames.game("g1");
        repository.save(game);
        assertSame(game, repository.find("g1").orElseThrow());
        repository.delete("g1");
        assertTrue(repository.find("g1").isEmpty());
    }

    @Test
    void findingAMissingGameGivesEmpty() {
        assertTrue(repository.find("missing").isEmpty());
    }

    @Test
    void twoRepositoriesShareTheSameGames() {
        repository.save(TestGames.game("shared"));
        InMemoryGameRepository another = new InMemoryGameRepository();
        assertTrue(another.find("shared").isPresent());   // proves the data lives in the Singleton
    }
}