package com.alexu.cse223.labyrinth.adapter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.alexu.cse223.labyrinth.TestMazes;
import com.alexu.cse223.labyrinth.domain.model.Maze;
import com.alexu.cse223.labyrinth.domain.pathfinding.BfsPathFinder;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class InMemoryMazeCatalogTest {

    private static final Maze SMALL = TestMazes.parse("S...", "....", "...E");
    private static final Maze WIDE = TestMazes.parse("S.....", "......", ".....E", "......", "......");

    private final InMemoryMazeCatalog catalog = new InMemoryMazeCatalog();

    @Test
    void listsEveryRegisteredMazeInRegistrationOrder() {
        catalog.register("small", "Small room", () -> SMALL).register("wide", "Wide room", () -> WIDE);

        assertEquals(List.of(
                new MazeSummary("small", "Small room", 4, 3),
                new MazeSummary("wide", "Wide room", 6, 5)), catalog.list());
    }

    @Test
    void anEmptyCatalogueListsNothing() {
        assertTrue(catalog.list().isEmpty());
    }

    @Test
    void loadReturnsTheSameSharedInstanceEveryTime() {
        catalog.register("small", "Small room", () -> SMALL);

        assertSame(SMALL, catalog.load("small"));
        assertSame(catalog.load("small"), catalog.load("small"));
    }

    @Test
    void aSourceIsReadExactlyOnce() {
        AtomicInteger reads = new AtomicInteger();
        catalog.register("small", "Small room", () -> {
            reads.incrementAndGet();
            return SMALL;
        });

        catalog.load("small");
        catalog.load("small");
        catalog.list();

        assertEquals(1, reads.get());
    }

    @Test
    void anUnknownIdThrowsUnknownMazeException() {
        catalog.register("small", "Small room", () -> SMALL);

        UnknownMazeException error = assertThrows(UnknownMazeException.class, () -> catalog.load("nope"));

        assertEquals("No maze with id nope", error.getMessage());
        assertThrows(UnknownMazeException.class, () -> catalog.load(null));
    }

    @Test
    void anInvalidMazeStopsRegistration() {
        assertThrows(InvalidMazeException.class, () -> catalog.register("bad", "Bad", () -> {
            throw new InvalidMazeException("no exit");
        }));
        assertTrue(catalog.list().isEmpty());
    }

    @Test
    void rejectsDuplicateBlankAndNullArguments() {
        catalog.register("small", "Small room", () -> SMALL);

        assertThrows(IllegalArgumentException.class, () -> catalog.register("small", "Again", () -> SMALL));
        assertThrows(IllegalArgumentException.class, () -> catalog.register(" ", "Blank", () -> SMALL));
        assertThrows(NullPointerException.class, () -> catalog.register(null, "Null", () -> SMALL));
        assertThrows(NullPointerException.class, () -> catalog.register("x", null, () -> SMALL));
        assertThrows(NullPointerException.class, () -> catalog.register("x", "Null source", null));
    }

    @Test
    void theListIsACopyThatCallersCannotUseToChangeTheCatalogue() {
        catalog.register("small", "Small room", () -> SMALL);

        catalog.list().clear();

        assertEquals(1, catalog.list().size());
    }

    @Test
    void shippedMazesAreRegisteredAndSizedLikeTheirFiles() {
        InMemoryMazeCatalog shipped = InMemoryMazeCatalog.withShippedMazes(new BfsPathFinder());

        List<MazeSummary> summaries = shipped.list();

        assertEquals(List.of("entrance-hall", "kom-el-shoqafa", "portus-magnus", "qaitbay-fortress"), summaries.stream().map(MazeSummary::id).toList());
        for (MazeSummary summary : summaries) {
            Maze maze = shipped.load(summary.id());
            assertEquals(maze.width(), summary.width());
            assertEquals(maze.height(), summary.height());
        }
    }

    @Test
    void withShippedMazesRejectsANullPathFinder() {
        assertThrows(NullPointerException.class, () -> InMemoryMazeCatalog.withShippedMazes(null));
    }
}