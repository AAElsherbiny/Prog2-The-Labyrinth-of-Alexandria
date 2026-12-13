package com.alexu.cse223.labyrinth.domain.engine;

import com.alexu.cse223.labyrinth.domain.model.Position;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** The lantern light is a circle (DECISIONS V1, revised 8 Dec 2026). */
class VisibilityPolicyCircleTest {

    private static final Position HERO = new Position(10, 10);

    @ParameterizedTest(name = "offset ({0},{1}) lit = {2}")
    @CsvSource({
            "0, 0, true",   // the hero's own cell
            "3, 0, true",   // straight line, at the edge
            "0, -3, true",
            "2, 2, true",   // 8 <= 9: diagonal inside
            "-2, 2, true",
            "3, 1, false",  // 10 > 9: was visible with the old square
            "1, -3, false",
            "3, 3, false",  // square corner, now dark
            "4, 0, false"
    })
    void cellIsLitOnlyInsideTheCircle(int dx, int dy, boolean lit) {
        Position cell = new Position(HERO.x() + dx, HERO.y() + dy);
        assertThat(VisibilityPolicy.isWithinSight(HERO, cell, 3)).isEqualTo(lit);
    }

    @Test
    void radiusThreeLightsTwentyNineCells() {
        int lit = 0;
        for (int dy = -3; dy <= 3; dy++) {
            for (int dx = -3; dx <= 3; dx++) {
                if (VisibilityPolicy.isWithinSight(HERO, new Position(HERO.x() + dx, HERO.y() + dy), 3)) {
                    lit++;
                }
            }
        }
        assertThat(lit).isEqualTo(29);
    }

    @Test
    void radiusZeroLightsOnlyTheHerosCell() {
        assertThat(VisibilityPolicy.isWithinSight(HERO, HERO, 0)).isTrue();
        assertThat(VisibilityPolicy.isWithinSight(HERO, new Position(11, 10), 0)).isFalse();
    }

    @Test
    void negativeRadiusIsRejected() {
        assertThatThrownBy(() -> VisibilityPolicy.isWithinSight(HERO, HERO, -1))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
