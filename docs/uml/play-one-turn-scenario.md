# Main scenario: play one turn

**Actor:** Player (through the Angular client and the REST layer).
**Use case:** Make a move (`POST /api/games/{id}/moves`), which includes "Play one turn".
**Goal:** The hero moves one cell, the world reacts, and the player sees the new state.

**Preconditions**
- The game exists and its state is RUNNING (no outcome yet).
- The hero stands on a cell inside the maze.

**Postconditions (main flow)**
- The turn counter has gone up by one.
- The state is consistent: the hero's lives are between 1 and 5, no two enemies share a cell, and there are at most G gems.
- Every event of the turn has been published, in the order it happened, and the HUD data is up to date.

## Main flow (the hero walks onto an ordinary FLOOR cell and nothing special happens)

1. The player chooses a direction (UP, DOWN, LEFT or RIGHT). The client sends it to the server.
2. The server checks that the game is running and that the target cell is walkable (inside the grid and not a WALL).
3. The hero moves one cell. The engine publishes `HeroMoved`.
4. The engine applies the effects of the hero's new cell. On a FLOOR cell or the ENTRANCE there are none.
5. Every enemy moves one cell, chosen by the level's `EnemyMovementStrategy`. No two enemies end on the same cell.
6. The engine re-checks collisions. No enemy shares a cell with the hero.
7. The world may spawn a gem. With probability p, if fewer than G gems are on the board, one appears on a free FLOOR cell.
8. The engine returns the new game state and the events of the turn. The HUD is updated (lives, position, turn number, compass, gems).

## Alternative flows

**A1. Illegal move (step 2).** The target is a WALL or off the grid. The move is rejected and no turn is consumed. No enemy moves, no gem spawns and no event is published. The client receives an error response and the state is unchanged.

**A2. Game already finished (step 2).** The game has an outcome (WON or LOST). The move is rejected and nothing changes.

**A3. Hero steps into a well (step 4).** The hero loses one life and is returned to the ENTRANCE. `LifeLost` is published with the lives remaining.
- *A3a. That was the last life.* The game ends as LOST and `GameEnded(LOST)` is published. See A8.

**A4. Hero steps onto a loophole (step 4).** The hero is teleported to the paired loophole. No life is lost. `TeleportedThroughLoophole` is published. Arriving there does not trigger the partner again. The hero must step off and onto a loophole later to teleport again.

**A5. Hero steps onto a gem (step 4).** The hero gains one life, capped at 5, and the gem disappears. `GemCollected` is published.
- *A5a. The hero already has 5 lives.* The gem still disappears and counts as collected, but no life is added.

**A6. Hero steps onto an enemy (step 4).** This is enemy contact. The hero loses one life and is returned to the ENTRANCE. `LifeLost` is published. If that was the last life, see A8.

**A7. An enemy walks into the hero (step 6).** This is enemy contact found by the re-check. The hero loses one life and is returned to the ENTRANCE. `LifeLost` is published. If that was the last life, see A8.

**A8. Lives reach zero (A3a, A6, A7).** The game ends as LOST. `GameEnded(LOST)` is published and no further moves are accepted. The remaining steps of the turn are skipped.

**A9. Hero steps onto an EXIT (step 4).** The game ends as WON. `GameEnded(WON)` is published and no further moves are accepted. Enemies do not move and no gem spawns after the win.

**A10. An enemy has no legal move (step 5).** It stays where it is. The turn continues normally.

**A11. A hard-level enemy has no path to the hero (step 5).** It stays where it is (decision R11).

**A12. No gem spawns (step 7).** The probability check fails, G gems are already on the board, or no free FLOOR cell exists. The turn ends without a new gem.

## Event order in one turn

`HeroMoved` → (`TeleportedThroughLoophole` | `GemCollected` | `LifeLost`) → (`LifeLost` from the collision re-check) → (`GameEnded`).

Each event carries the turn number, counted from 1.
Points to confirm and record in DECISIONS.md

The project spec does not settle these, so the team should fix them and note them.

Gem at the 5-life cap (A5a). The spec says the gem disappears. This draft also counts it as collected.
Several life losses in one turn. After a well or contact in step 4 the hero is back on the ENTRANCE, and enemies can only stand on FLOOR cells, so the step 6 re-check cannot hit the hero again in the same turn. At most one life is lost per turn. Record this as a rule.
Remaining steps after the game ends (A8, A9). This draft skips enemy movement and gem spawning once the game has ended.
Illegal moves publish no event (A1). The spec says only that no turn is consumed.