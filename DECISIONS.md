# DECISIONS.md: The Labyrinth of Alexandria

Where the spec is silent, we decide. Every decision is recorded here so the code, the tests, the README and the Q&A all agree.

**Rule:** nobody changes a decision without telling the team. If a decision changes, update this file in the same pull request as the code.

Status values: **Agreed** (team accepted), **Open** (needs an owner and a date), **Proposed** (written down from the code or from the Milestone 3 review; the team confirms it at the next check-in and then marks it Agreed, or changes the code), **Superseded** (replaced by the row named in it).

### Changes in this revision (clean-up and review of this file against the code, 11 Dec 2026)

- **Clean-up:** removed code nothing used. `StartScreenComponent` (replaced by NM2/NM1), `MazeBoardComponent` and `board-cells.ts` (replaced by `MazeViewComponent`, see the note under 4g), the theme picker's unused "buttons" look, four lighthouse drawings that were never drawn, `TextMazeLoader.fromFile` (the mazes load from the classpath), the toolchain `SmokeTest`, and `Hero.VISION_RADIUS` / `Hero.visionRadius()` (the unused second copy of the vision radius named in the note on F2). No behaviour change.
- **C5:** `jacoco.minimum` raised to 0.80 (spec 5). Line coverage is 99.4 %.
- **Rows brought up to date with the code:** S10, S12 and A4 are fixed in the code; F2's note is resolved; S1 to S3, S10, TH5, NM1, NM2, U4, U7 and TH10 no longer name removed code or files that are not in the repository. Section 5b marks the retired components. Section 6: the Strategy row now names the "choose a maze" page.
- **Section 7:** closed A4, C5, TH17 and the `ARCHITECTURE.md` item (the architecture is now in the README). New items for the deliverables still missing: the "start a game" and "life loss" sequence diagrams, the Javadoc and coverage reports in `docs/`, the report, the team table and the video link.
- **Section 8:** the README now carries the assumptions listed there.

### Changes in the previous revision (pause menu and full screen, 11 Dec 2026)

- New: S13 (section 4f), a pause menu on Escape with Resume, Restart and Main menu; S14, a full screen button in the game page's toolbar. Client only, on the game page (D, please review). `<app-secrets>` gains a `paused` input so paused time does not count for EG4. No rule, API or DTO change.

### Changes in the previous revision (story secrets and achievements, 11 Dec 2026, by B)

- TH13 changed: the intro waits for a "Start intro" button instead of starting as soon as the site opens, the film now plays with sound, and the start screen comes back each time the site is opened in a new tab (was: first visit only).

- New: EG1 to EG7 (section 4j): secrets hidden in story mode and six achievements, all cosmetic, in the client only. The game page gets one more line before sending a move and one more component in the maze stage (D, please review); `GamePort` gains `events()` (GP1). `towardsOpen`'s rule moved to `render/open-side.ts` (`openSide`) so the 2D side can use it; behaviour unchanged. No rule, API or DTO change.

### Changes in the previous revision (start page, story mode, end panel, new look, theme fixes, 10 Dec 2026, by B)

- **Pages (D's area, so D please review):** new start page with two modes (NM2), "choose a maze" rebuilt with theme picture cards and the 2D/3D toggle (NM1), story mode built (ST1 to ST6 now implemented; new ST8), the end panel lies over the middle of the maze with an icon per score value (S8, S11 fixed), a new look for every page round the maze (new U7; U5 decided). **S5 change proposed** (see the row). The pages reach the game through a small `GamePort` adapter (new GP1). TH13 changed: the intro plays a film if we ship one, otherwise a text version.
- **Themes:** TH18 (catacombs: statues and columns stand in alcoves and are carved in more detail, chipped and broken; 2D draws them as plain stone; more carved and painted walls, and processions carved across 2 or 3 walls), new TH24 (old red carpets on some library floors), TH25 (a rope ladder and brighter daylight at the sunken exit), TH26 (weathered lighthouse stone), the catacomb emerald is an oval cut stone (theme table). `KitParts.backed` gains an optional `sides` argument (client only). No rule, API or DTO change.

### Changes in the previous revision (Lighthouse in view, 10 Dec 2026, by B)

- Changed: TH12 (the 3D tower now stands straight ahead of the entrance's first view; the camera looks part way up at it from anywhere when facing it; the beam is a real moving light in 3D and brighter in 2D), TH18 (no Triton statues or mirror in the maze; fewer standing objects; framed maps, star charts, astrolabes and temple plans on plain walls; in 2D the standing objects are drawn as plain walls). **TH23 (the bronze mirror) is superseded:** removed. No rule, API or DTO change.

### Changes in the previous revision (Lighthouse fixes and exits, 10 Dec 2026, by B)

- Changed: TH10 (a new ghost, sheet and model, which glows faintly and floats), TH18 (no oil jars; windows only in the outer wall), the lighthouse gem (a sea opal instead of a crystal, theme table), TH20 (the exit faces the way the hero walks in, in every theme; it used to turn by the walls beside it and could face a wall). No rule, API or DTO change.

### Changes in the previous revision (Lighthouse of Pharos, 10 Dec 2026, by B)

- The Lighthouse of Pharos is built, so all four themes exist (TH2). **Changed: TH12.** The tower now shows during play: it stands outside the maze, beside it (it takes no cells), in both views; the victory scene still shows it too. New: TH23 (the bronze mirror, one per maze). Changed: TH4 (the camera looks up at the tower when the hero faces it from near), TH10 (ghost assets, see-through 3D model), TH16 (new files), TH18 (lighthouse wall styles; catacomb statues and columns now stand before a wall, wall height, like the sunken furniture; furniture faces the open side nearest the entrance), TH19 (lighthouse loophole colours), TH20 (`landmark` and `backed` in the kits), TH21 (the near-entrance rule is shared with TH23). No rule, API or DTO change.

### Changes in the previous revision (Sunken Alexandria fixes, 10 Dec 2026, by B)

- Changed: TH11 (the diver carries the lantern like the explorer), TH18 (fewer chests; in 3D, columns and chests stand in front of a broken wall and walls are full height again; in 2D, coral grows on top of coral walls), TH19 (sunken loopholes in coral pink and orange), TH20 (no more wall heights), TH21 (the ship lies in front of the diver's first view), TH22 (darker water). `startHeading` can look out from any cell (client only). No rule, API or DTO change.

### Changes in the previous revision (Sunken Alexandria, 10 Dec 2026, by B)

- The Sunken Alexandria is built (TH2, TH11). Changed: TH14 (the sunken well is a trench in the sea bed), TH18 (sunken wall styles), TH20 (a kit may add things growing on walls). New: TH21 (one shipwreck, placed by a rule), TH22 (underwater atmosphere). `TilePainter.wallStyle` and `decorationOf` now also receive the scene (client-only interface, needed for TH21). No rule, API or DTO change.

### Changes in the previous revision (catacomb walls, 10 Dec 2026, by B)

- Changed: TH18 (the catacombs get wall styles too: carved relief walls, painted burial niches, statues and papyrus columns; the old stick-figure carvings are replaced), TH20 (tall furniture turns see-through between the hero and the camera, like walls). No rule, API or DTO change.

### Changes in the previous revision (Library 2D fixes, 10 Dec 2026, by B)

- Changed: TH18 (the 2D view draws a toppled bookcase as a standing shelf; paintings are now old scientific pieces), TH19 (2D loopholes: coloured spiral arms round a small soft black centre, no tendril lines, no hard edge).

### Changes in the previous revision (the Lost Library, 9 Dec 2026, by B)

- The Lost Library is built (TH2). New: TH18 (wall styles: some walls are furniture or bookcases, still WALL cells), TH19 (loopholes are animated shadow vortices, in every theme), TH20 (each theme has a 3D kit), NM1 now has a theme picker.
- Changed: TH14 (loopholes), TH16 (kits). No rule, API or DTO change.

### Changes in the previous revision (HUD overlay, 9 Dec 2026, by B)

- New: HUD1 to HUD5 (section 4j). The HUD now lies over the maze instead of beside it, with a brass compass; the level sits in the top-centre plaque. **This rewrites `HudComponent` (owned by A); A, please review.**
- Changed: TH15 (at least three heart slots), TH17 (the compass part is now done in the HUD). Note added under D9.

### Changes in the previous revision (3D camera, 9 Dec 2026, by B)

- **Changed: TH4.** The 3D view is now third-person: the camera follows behind the hero and turns with him, instead of a fixed isometric angle.
- New: TH17 (controls in the 3D view: forward, back, turn). No server or DTO change.
- TH5: the button now reads "3D".

### Changes in the previous revision (themes, 9 Dec 2026, by B)

- New: section 4j (themes, 2D/3D views, story mode): TH1 to TH16, ST1 to ST7, NM1. Decided by B; marked **Proposed** until the team confirms.
- **Changed: V1.** The vision area is now a circle, not a square (the lantern light is round). Server change in `VisibilityPolicy.isWithinSight`, used by `ExplorationTracker` too.
- U1 to U6 are **Superseded** by TH1 to TH3: each theme has its own palette, in the theme files, not in `:root`.
- Notes added under MB4, MB5 and MB6: the new maze view draws on a canvas, not a CSS grid.
- Section 7: new open items (ST7 chapter mazes, TH10 asset licences, TH8 enemy ids, MB6 legend).

### Changes in the previous revision (Milestone 3 review, 8 Dec 2026)

Nothing that was Agreed has been silently changed. New rows are marked **Proposed**. Where an Agreed row no longer matches the code, a note was added under it and the conflict is listed in section 7.

- New: R16 to R18 (gem under an enemy, spawn distance, enemy-free cells), D9 to D11 (compass details, Spring annotations in the domain, package layout), E4 and E5 (event order, event JSON), C6 and C7 (delete, what restart resets), section 4i (API contract, A1 to A8), S9 to S12 (client), section 5b (Milestone 2 and 3 owners), a column "Built as" in section 6.
- Proposed resolution for M5.
- Notes added under D5, F2, S5, S7, C5 and "Enemy walkability", where the code differs from the text.

---

## 1. Tooling

| # | Decision | Value | Status |
|---|----------|-------|--------|
| T1 | Language / JDK | Java 25 | Agreed |
| T2 | Build tool | Maven with the wrapper (`mvnw`) | Agreed |
| T3 | Spring Boot | 4.1, confirmed working with Java 25 and JaCoCo (`./mvnw test` passes) | Agreed |
| T4 | Coverage | JaCoCo (current release) configured from day 1; report must show in `mvn test` | Agreed |
| T5 | Javadoc | `maven-javadoc-plugin` configured from day 1 | Agreed |
| T6 | Angular | Current stable version, same for all four members | Agreed |
| T7 | Git workflow | One repo, feature branches, pull requests reviewed by someone else | Agreed |
| T8 | Client tests | Vitest through `ng test` (the Angular default); specs import `vi` from `vitest` | Proposed |
| T9 | 3D library | `three` (Three.js), pinned in `client/package.json`. A rendering library only (spec 11 allows it); no game rules in it. Loaded lazily, only when the 3D view is chosen | Proposed |

---

## 2. Game rules (where the spec is silent)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| R1 | Enemy blocked by another enemy | Stays put this turn | Agreed |
| R2 | Enemy move order | Fixed (list order) so a seeded game replays identically | Agreed |
| R3 | Hero sent to the entrance while an enemy stands there | No extra life lost that turn | Agreed |
| R4 | Hero and enemy swap places | Counts as a collision (one life lost) | Agreed |
| R5 | Enemy on a gem | Allowed; enemies do not collect gems | Agreed |
| R6 | Enemy on the entrance | Never: enemies stand only on FLOOR cells | Agreed |
| R7 | Enemies and WALL / WELL / LOOPHOLE cells | Never enter them (spec 2.3). They are treated like walls for enemy movement | Agreed |
| R8 | Enemy has no legal move | Stays put. No strategy may crash on an empty list of legal neighbours | Agreed |
| R9 | Restart | Same maze, level and seed, so the game replays identically | Agreed |
| R10 | Hero lands on a gem or exit through a loophole | Cannot happen: loophole partners are LOOPHOLE cells, gems spawn only on FLOOR, exits are EXIT cells | Agreed |
| R11 | Hard strategy finds no path to the hero | Stays put (implemented in `ShortestPathChaseStrategy`) | Agreed |
| R12 | Gem collected at the 5-life cap | The gem still disappears and counts as collected, but adds no life; `GemCollected` carries the unchanged lives | Agreed |
| R13 | Several life losses in one turn | At most one. After a well or enemy contact the hero is back on the ENTRANCE, and enemies never stand there (R6), so the collision re-check cannot hit again | Agreed |
| R14 | Remaining steps after the game ends | Once a turn ends the game as WON or LOST, enemies do not move and no gem spawns | Agreed |
| R15 | Illegal move (WALL or off the grid) | Rejected, consumes no turn, publishes no event | Agreed |
| R16 | Hero steps onto a gem that an enemy is standing on (possible because of R5) | The cell effect comes first, then the contact: the gem is collected (`GemCollected`, +1 life up to the cap), then the hero loses a life and goes back to the entrance (`LifeLost`). Below the cap the lives end where they started | Proposed (this is what `TurnEngine` does) |
| R17 | Where enemies may start | On a FLOOR cell at least `labyrinth.enemy-min-distance-from-entrance` (default 4) **Manhattan** steps from the entrance, plus rule 3 of "Stuck enemies" below. Too few such cells: `IllegalStateException` (HTTP 500) | Proposed (as implemented in `EnemyPlacer`) |
| R18 | Cells where the hero cannot be caught | Because enemies stand only on FLOOR (R6, R7), the hero is safe while standing on the ENTRANCE or on a loophole she just arrived at. This follows from the rules; it is not a bug. Say so in the Q&A if asked | Proposed |

### Enemy walkability (single source of truth)

All enemy movement and placement goes through one method, `Maze.isEnemyWalkable(position)`. It returns true only for FLOOR cells, so it is false for WALL, WELL, LOOPHOLE, ENTRANCE, EXIT and off-grid cells. All three strategies, the spawner and the maze validator use it. If the client changes the rule, only this method changes.

> **Note (review):** in the code, the strategies never call it directly: `TurnEngine` builds the `canEnter` predicate from it and passes it in `MoveContext`, which keeps the rule in one place. `EnemyPlacer` uses it. `TextMazeLoader` does not (see M5); `ShippedMazesTest` does. `GemSpawner` uses `positionsOf(FLOOR)`, which is the same set of cells but is a gem rule, not an enemy rule.

(The hero is different: the hero **can** step on WELL and LOOPHOLE cells, because that triggers the life loss and the teleport.)

### Stuck enemies

A dead end with walls, a well and a loophole around it leaves an enemy with zero legal moves. We handle it in three ways:

1. **Maze design:** do not put wells or loopholes in one-cell-wide corridors or dead ends. Place them in open rooms.
2. **Validator:** after loading a maze, check the enemy-walkable region with the shared `PathFinder`. Reject a maze whose enemy-walkable region is too small or disconnected from the area around the entrance.
3. **Spawn rule:** an enemy only spawns on a cell that has at least one legal neighbour and is connected, through enemy-walkable cells, to the area around the entrance. If no valid spawn cell exists, fail with a clear exception.

> **Note (review):** rule 2 is not in the loader. It is done as a test (`ShippedMazesTest`: every FLOOR cell is enemy-connected, and there is room for a HARD game). See the proposal for M5.

---

## 3. Design choices

| # | Question | Decision | Status |
|---|----------|----------|--------|
| D1 | Fog-of-war | **Yes** (see section 4) | Agreed |
| D2 | Compass | Straight-line bearing to the nearest exit | Agreed |
| D3 | "Nearest" exit | Straight-line distance for now. Switch to BFS path length later if time allows | Agreed |
| D4 | Enemies per level | Easy 2, Medium 3, Hard 4 (spec minimum is 2) | Agreed |
| D5 | Randomness | `RandomSource` interface, constructor-injected into the spawner and the strategies; implementation wraps a seeded `java.util.Random`. No `Math.random()` anywhere. The same seed gives the same draws in the same order, so no extra or reordered draws | Agreed |
| D6 | Pathfinding | One shared `PathFinder` (BFS), owned by D, used by the maze validator and by `ShortestPathChaseStrategy`. No second BFS | Agreed |
| D7 | Domain independence | The domain imports nothing from `org.springframework.web` and is playable with no server | Agreed |
| D8 | Game rules in the client | None. The client never decides that a life was lost | Agreed |
| D9 | Compass details | Angle in degrees, 0 = east, 90 = north (counter-clockwise, maths convention; y grows downward on the grid, so "north" is a smaller y). Name = one of 8 slices of 45°, rounded (`E, NE, N, NW, W, SW, S, SE`). Two exits equally near: the first in row-major order. Hero on an exit: `bearing` is null and `bearingDegrees` 0. The client rotates the arrow by the negative angle, because CSS rotates clockwise | Proposed (as implemented in `Compass`, `HudComponent`) |
| D10 | Spring annotations in the domain | Allowed: `@Component` from `org.springframework.stereotype` on the level classes, `LevelRegistry` and `EnemyFactory`, so a new level is one new annotated class and nothing else. D7 forbids only `org.springframework.web`. Every annotated class can still be created with `new`, so the domain stays playable with no server. Known wrinkle: `MediumLevel` imports `config.GameSettings` (domain → config) | Proposed |
| D11 | Package layout (spec 3 says "adapt, but justify") | `adapter` and `repository` sit next to `domain`, not inside it, because both depend on things outside the domain: `adapter` builds `api.dto` records and `repository.LiveGame` holds adapter observers. The domain packages depend on neither. Known wrinkle: `adapter.GameStateAssembler` takes a `repository.LiveGame`, so those two packages depend on each other | Proposed |

> **Note on D9 (HUD, 9 Dec):** the compass convention is unchanged; only the drawing changed. The new HUD draws the bearing as described in HUD2, which in 2D is the same as rotating an east-pointing arrow by `-bearingDegrees`.
>
> **Note on D5 (review):** in the code the `RandomSource` is **passed per call**, not constructor-injected: `EnemyPlacer.place(…, random)`, `GemSpawner.trySpawn(…, random)`, and `MoveContext.random()` for the strategies. The game's one source lives in `GameSession`. The behaviour D5 cares about (one seeded source per game, fixed draw order, no `Math.random()`) holds. Proposed: change the wording of D5 to "passed per call from the session" rather than change the code.

---

## 3b. Events and gems

| # | Question | Decision | Status |
|---|----------|----------|--------|
| E1 | Event types | `HeroMoved`, `LifeLost`, `GemCollected`, `TeleportedThroughLoophole`, `GameEnded`. `DomainEvent` is sealed, so a `switch` over events is checked by the compiler | Agreed |
| E2 | Event fields | `HeroMoved(turn, from, to)`, `LifeLost(turn, livesRemaining)`, `GemCollected(turn, position, livesAfter)`, `TeleportedThroughLoophole(turn, from, to)`, `GameEnded(turn, outcome)`. Turn is counted from 1 | Agreed |
| E3 | Observers | One `EventBus` per game session. Notified in subscription order. A throwing observer is logged and the others still get the event. Observers return quickly and never call back into the engine | Agreed |
| E4 | Order of events in one turn | `HeroMoved` → at most one of `TeleportedThroughLoophole`, `GemCollected`, `LifeLost` (well) → `LifeLost` (enemy contact, R16) → `GameEnded`. The engine collects them in a list and publishes them all **after** the turn is played, so an observer never sees a half-played turn | Proposed (as implemented) |
| E5 | Events in JSON | `EventDto {type, turn, details}`: `type` is the event's simple class name, `details` holds the other fields by name, positions as `{x, y}`, the outcome as `"WON"`/`"LOST"` | Proposed (as implemented in `EventDtoMapper`) |
| G1 | What is a free cell for a gem | A FLOOR cell with no hero, enemy or gem on it. The engine passes the occupied set to `GemSpawner.trySpawn` | Agreed |
| G2 | Gem spawner draw order | Nothing if the board holds the maximum number of gems; otherwise one `nextDouble` for the probability check, then one `nextInt` over the free cells in row-major order. The engine calls it once per turn, after the collision re-check | Agreed |

---

## 4. Fog-of-war

The server decides what the player can see. The client only draws what it receives. If the whole maze were sent, anyone could read it in the browser's dev tools.

| # | Question | Decision | Status |
|---|----------|----------|--------|
| F1 | Who decides visibility | The server, in a `VisibilityPolicy` class in the domain, called by the DTO assembler | Agreed |
| F2 | Vision radius | `v = 3` cells around the hero, configurable | Agreed |
| F3 | Cell states in the DTO | `VISIBLE` (full detail), `EXPLORED` (layout only), `HIDDEN` (nothing useful) | Agreed |
| F4 | What is shown where | Enemies and gems appear only on `VISIBLE` cells. `EXPLORED` cells show only the cell type, drawn dimmed | Agreed |
| F5 | Memory of explored cells | Kept per game in `GameSession.explored`, updated after every hero move by the `ExplorationTracker` observer | Agreed |
| F6 | Compass under fog | Still points to the nearest exit | Agreed |
| F7 | Engine impact | None. Enemy and gem logic ignore fog. Only the DTO assembler uses it. Do not design a DTO that assumes the full maze is always sent | Agreed |

> **Note on F2:** the radius comes from `labyrinth.vision-radius` only. The old unused second copy (`Hero.VISION_RADIUS`, `Hero.visionRadius()`) was deleted on 11 Dec. The client keeps no copy either: the lantern's size is read from the VISIBLE cells (TH6).

---

## 4b. Maze format (owner: B)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| M1 | y-axis | `y = 0` is the top row and `x = 0` the left column. `UP` means `y - 1` | Agreed |
| M2 | Reachability rule | Spec 2.1 asks that every exit be reachable from the entrance through non-wall cells, and says a graph search is enough. We read "reachable" as the hero's real moves: he walks over floor, entrance and exit cells and jumps through loopholes, so every cell he occupies is a non-wall cell. Wells block, because stepping on one returns him to the entrance. Every accepted maze is winnable, and a maze solvable only through a loophole is accepted | Agreed |
| M3 | File format | Plain-text grid, see `docs/maze-format.md`. Shipped mazes are `server/src/main/resources/mazes/<id>.txt`; the id is the file name without `.txt` | Agreed |
| M4 | Parsing strictness | No blank lines, no trailing spaces, no comments. One final newline (and Windows line endings) is allowed. Border walls are customary but not required | Agreed |
| M5 | Enemy-walkable region check (see "Stuck enemies" in section 2) | Does it live in `TextMazeLoader` or in a separate validation step? Enemies cannot use loopholes, so it is a different rule from M2 | **Open** |

> **Proposed resolution of M5:** a separate step, not the loader. The loader checks the hero's rule (M2) only, so a maze format adapter never needs to know about enemies. The enemy rule is checked twice: at build time by `ShippedMazesTest` (every FLOOR cell enemy-connected, room for a HARD game at distance 4) and at game start by `EnemyPlacer` (rule 3). Any maze added to the catalogue must be added to `ShippedMazesTest`'s list.

---

## 4c. Building a game, fog and the game-state DTO (owner: B)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| V1 | Shape of the vision area | **A circle around the hero** (the lantern light is round): a cell is visible when `dx² + dy² <= radius²`, measured between cell centres, integers only. With the default radius 3 that is 29 cells. Walls do not block sight. One method decides it, `VisibilityPolicy.isWithinSight(centre, cell, radius)`, used by `VisibilityPolicy.visibilityOf` and by `ExplorationTracker`, so "visible" and "explored" always have the same shape | Proposed (changed 9 Dec by B; was: a square, both distances at most the radius, 49 cells) |
| V2 | Who fills the explored set | The `ExplorationTracker` observer, from events only. `TurnEngine` has no fog code any more (F7) | Agreed |
| V3 | Which cells count as seen | The engine publishes its events after the turn, so the tracker reveals around every cell an event names: the cell the hero stepped onto, the loophole she arrived at, and the entrance after a life is lost. This is slightly more than before, when only the final cell of the turn was revealed | Agreed |
| V4 | What the state DTO contains | One `CellDto` per cell in row-major order (type is null when HIDDEN); enemies and gems only on VISIBLE cells (gems sorted by row, then column); the hero always; status `RUNNING`, `WON` or `LOST`; a score only once the game has ended | Agreed |
| B1 | Builder defaults | Seed: `System.nanoTime()` (the facade always passes one, so restart can reuse it); game id: a random UUID; random source: seeded from the seed; enemy count: the level's own | Agreed |
| B2 | Build order | Random source, then the hero on the entrance, then the enemies from `EnemyFactory`, then the session. The same seed therefore always makes the same draws | Agreed |
| B3 | Gem settings | Not part of the builder. Gem probability and the gem limit belong to `GemSpawner` | Agreed |
| B4 | Maze catalogue | A maze is read once, when it is registered, and the immutable `Maze` is shared by every game. A broken maze file stops the server at start-up. Ids: `entrance-hall`, `kom-el-shoqafa`. An unknown id is `UnknownMazeException` (HTTP 400) | Agreed |

---

## 4d. Facade and wiring (owner: C)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| C1 | Id after restart | The restarted game keeps its id, maze, level, player name and seed (R9), so the client's URL stays valid | Agreed |
| C2 | Two requests for one game | The facade locks that game (`synchronized` on its `LiveGame`) for move, get, hud and restart. Other games are not blocked | Agreed |
| C3 | Seed when the client sends none | `System.nanoTime()` | Agreed |
| C4 | Property names | Flat, matching the `GameSettings` fields: `labyrinth.gem-probability`, `max-gems`, `enemy-min-distance-from-entrance`, `medium-sensing-radius`, `vision-radius` | Agreed |
| C5 | Coverage threshold | `jacoco.minimum` = 0.80 (spec 5); `./mvnw verify` fails below it. It was 0.70 for Milestone 2 | Agreed (raised to 0.80 on 11 Dec; coverage is 99.4 %) |
| C6 | Delete | `delete` checks the id (404 if unknown) and removes the game. It does not lock the game: a move already running finishes on the removed game and its answer is still sent | Proposed (as implemented) |
| C7 | What restart resets | Restart builds a brand-new `LiveGame` under the same id: new session (turn 0, 3 lives, no gems, empty explored set), new event bus and observers, new start time for the score. The old one is dropped | Proposed (as implemented) |

---

## 4e. Client theme (owner: D) — superseded

The client used to have one look, "ancient Alexandria at night", with every colour in `:root` of `client/src/styles.css`. Since 9 Dec the game has four themes, each with its own palette (section 4j), so these rows are replaced. `styles.css` and `styles/labyrinth.css` style the pages around the maze (start page, panels, buttons, error banner).

| # | Question | Decision | Status |
|---|----------|----------|--------|
| U1 | Theme | Night over the harbour of Alexandria: deep lapis-blue background, limestone panels, gold titles, papyrus text, Pharos-fire orange for the compass | Superseded by TH1, TH2 |
| U2 | Where colours live | Only in `:root` of `styles.css`. Components use `var(--name)`. A missing colour is added there, in the same pull request | Superseded by TH3 (maze colours live in the theme files) |
| U3 | Board and HUD colours | Already defined for B and A: `--cell-floor`, `--cell-wall`, `--cell-well`, `--cell-loophole`, `--cell-entrance`, `--cell-exit`, `--cell-fog`, `--hero`, `--enemy`, `--gem`, `--heart`, `--heart-empty`, `--pharos` | Superseded by TH3 |
| U4 | Shared classes | `.panel` (stone container), `.status-message`, `.error-banner`, `.field-error` (`.error-message` was never used and was removed 11 Dec). Plain `input`, `select` and `button` are already styled | Superseded (keep the classes until the screens are restyled) |
| U5 | Fonts | System serif stack (Palatino / Georgia), no web fonts, so the game works offline and loads instantly | Superseded by U7 |
| U6 | Accessibility | Light text on dark surfaces; a gold focus ring on every control (the game is played with the keyboard); animation is switched off for users who ask for reduced motion | Superseded by TH9 and TH13, which keep its reduced-motion rule |
| U7 | The look of the pages round the maze | An explorer's kit by lantern light, matching the themes: dark smoked bronze background with a warm glow at the top, parchment text, brass-edged panels and buttons (the main button a lit brass plate), a brass focus ring. Fonts: Cinzel (carved Roman capitals) for titles and buttons, IM Fell English (a 17th-century printing type) for text, both installed from npm (`@fontsource`, SIL Open Font Licence) and bundled, so the game still works offline. All colours are variables in `client/src/styles/labyrinth.css`, which `styles.css` imports; the old classes (`.panel`, `.error-banner`, `.field-error`, `.status-message`) keep their names. Replaces the lapis blue and yellow buttons. Reduced motion turns animations off | Proposed (10 Dec, by B; D owns `styles.css`) |

Component CSS files are for **layout only** (sizes, grids, spacing).

---

## 4f. Client screens (owner: D)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| S1 | Where the maze and level lists come from ("choose a maze" page, NM1; the start screen until 10 Dec) | The server: `GET /api/mazes` and `GET /api/levels` (the latter through `GameFacade.levels()` and `LevelRegistry.ids()`). Nothing is hard-coded, so a new `LevelDefinition` appears in the dropdown with no client change | Agreed |
| S2 | Start button | Disabled until name (not only spaces), maze and level are filled and the seed, if typed, is a whole number. This is input checking, not a game rule; the server still validates and answers 400 | Agreed |
| S3 | Lists cannot be loaded | Both lists load together. The page shows a "loading" message, then either the form or an error message with a "Try again" button. Start stays disabled meanwhile | Agreed |
| S4 | Keys | Arrow keys and W/A/S/D, upper or lower case. Keys pressed with Ctrl, Cmd or Alt are ignored so browser shortcuts keep working, and a held key does not repeat, so one press is one turn | Agreed |
| S5 | Moves after the game ends | The page does not block them. It sends the move and the server answers 409, which shows in the banner. The client never decides that the game is over | Agreed. **Change proposed 10 Dec (B):** "once the server has reported WON or LOST, no more moves are sent" (what `GameStore.move` already does). The end panel now covers the maze, so a 409 banner behind it helps nobody; the client still decides nothing, it only stops sending after the server's verdict. Also settles the S5 open item |
| S6 | Error banner | `ErrorService` holds one message. The interceptor sets it from the server's `ErrorDto`; the page clears it when the player makes the next move, so an old message does not stay on screen | Agreed |
| S7 | Reloading `/game/:id` | If the store is empty, the page loads that game from the server | Agreed |
| S8 | End screen | Shows "You escaped!" or "Game over" from the status the server sent, with the score and Restart and New game buttons | Agreed. Built 10 Dec as `FinishPanelComponent`, a panel over the middle of the maze (the board dims behind it), each score value with an icon as in the HUD: the theme's gem, a heart, footsteps (turns), an hourglass (time). Focus moves to its first button. In story mode its buttons change (ST4, ST6) |
| S9 | Several key presses before the server answers | Open. Today every press sends a request at once, so two answers can arrive in the wrong order and an older state can overwrite a newer one. Proposal: `GameStore` ignores a move while one is in flight (or queues moves with `concatMap`) | **Open** |
| S10 | Start fails on the server (400) | The "choose a maze" page shows the server's message in an `.error-banner` and clears it when Start is pressed again, so it does not follow the player to the game page | Proposed (as implemented in `ChooseMazeComponent`) |
| S11 | What the end screen shows | All four score values of spec 2.2: gems collected, turns, **lives remaining**, elapsed seconds | Proposed (fixed by the new end panel, 10 Dec) |
| S12 | Seed typed by the player | A whole number within JavaScript's safe range (`Number.isSafeInteger`), because JSON numbers above 2^53 lose digits before they reach Java's `long` | Proposed (as implemented in `choose-maze/seed.ts`) |
| S13 | Pause menu | Escape while the game is RUNNING opens a menu over the maze (`PauseMenuComponent`, styled like the end panel) with **Resume**, **Restart** and **Main menu**; Escape again or Resume closes it. While it is open no move is sent (keys and arrow pad). Restart is `GameStore.restart()`, as on the end panel (R9). Main menu goes to `/` and keeps a story under way, so "Continue" on the start page returns to the chapter. Not offered once the game is over or while a story secret's card is open. The game is turn-based, so nothing moves while paused, but the server's elapsed time (spec 2.2) keeps running: pausing the clock would need a server change. Time paused does not count as standing still for EG4 | Proposed (11 Dec) |
| S14 | Full screen | A "Full screen" button beside the view toggle puts the whole game page (toolbar, maze, HUD, arrow pad) in the browser's full screen; the maze grows to the screen's height and the renderer follows. In full screen the same button reads "Exit full screen". Browsers keep Escape for themselves in full screen and leave it, so the page never sees the key: when the browser leaves full screen on its own while the game runs, the pause menu opens, so Escape still pauses. Main menu leaves full screen. Hidden if the browser has no full screen. Presentation only | Proposed (11 Dec) |

> **Note on S5 (review): the code contradicts S5.** `GamePageComponent` does pass the move on (its test says so), but `GameStore.move` returns early when the status is not `RUNNING` (its test "move does nothing when the game is WON or LOST" says so too). So no request is sent and no 409 ever appears. Either delete that guard in `GameStore.move` (keeps S5 and the README as they are), or change S5 to "the store sends no move once the server has reported WON or LOST" and fix the README. Listed in section 7.
>
> **Note on S7 (review):** proposed wording: "If the store is empty **or holds a different game**, the page loads the game in the URL." Today, opening `/game/B` while game A is in memory shows game A.

---

## 4g. The maze board (owner: B)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| MB1 | Who applies fog-of-war | The server (F1, F4). The board draws what it receives: a hidden cell arrives with type `null` and is drawn in `--cell-fog`, and enemies and gems on cells the player cannot see are not in the lists. There is no fog logic in TypeScript | Agreed |
| MB2 | Several things on one cell | One symbol per cell: the hero over an enemy, an enemy over a gem. This is drawing order only, not a rule | Agreed |
| MB3 | How an explored cell looks | Its terrain colour, dimmed (opacity 0.45). The server sends no enemies or gems for it | Agreed |
| MB4 | Size of the board | Cells are 22 px, and shrink for wide mazes with `min(22px, calc(90vw / width))` so up to 40 columns fit on screen | Agreed |
| MB5 | Colours | Only the variables from `styles.css` (U2, U3): `--cell-*` for the terrain, `--hero`, `--enemy`, `--gem` for the symbols, `--border` for the lines between cells. The component CSS holds no raw colour | Agreed |
| MB6 | Legend | A fixed list of colours and symbols under the board. It holds no data from the server | Agreed |
| MB7 | Where the drawing logic lives | `buildBoardCells` in `board-cells.ts` is a plain function with no Angular code, so it is tested on its own. The component only calls it and draws the result | Agreed |
| MB8 | Models | `models.ts` mirrors the Java records in `api/dto` field for field. It changes only together with the Java record, in one pull request | Agreed |

> **Note (themes, 9 Dec):** the game page now shows `MazeViewComponent` (section 4j) instead of `MazeBoardComponent` (removed 11 Dec, with `board-cells.ts`). MB1, MB2 and MB8 still hold for it. MB3 holds in spirit (explored cells drawn darker). MB4 and MB5 describe the old CSS-grid board only: the new view draws on a canvas, 40 to 72 px per cell, and follows the hero when the maze does not fit (TH3). MB7's idea is kept: the drawing data comes from a plain function, `toScene` in `render/scene.ts`, tested on its own. The new view has no legend yet (MB6, section 7).

---

## 4h. Client–server connection (owner: C)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| K1 | How the browser reaches the API in development | The Angular dev server proxies `/api` to Spring on port 8080 (`client/proxy.conf.json`). The browser only ever talks to `localhost:4200`, so it is one origin and the server needs **no CORS configuration**. If the client is ever deployed separately from the server, CORS must be added then | Agreed |
| K2 | Who talks HTTP | Only `GameApiService` uses `HttpClient`, with one method per endpoint. It is the client's single door, as `GameFacade` is the server's | Agreed |
| K3 | Where HTTP errors are handled | In one place: `errorInterceptor`. If the error body is an `ErrorDto`, its `message` goes to `ErrorService` (see S6). Otherwise (server down, proxy error) a fixed text says the server is not reachable. The error is then passed on, so the caller never treats a failed call as a success | Agreed |
| K4 | Building the client before the server was ready | `FakeGameApiService` answers with the fixtures in `testing/fixtures.ts` and is swapped in by dependency injection in `app.config.ts`. Removed on day 5, when the client switched to the real server. Tests still use it | Agreed |
| K5 | Where the client keeps the game | `GameStore` (root singleton): signals `state` and `hud`, and a `Subject` `events$` that replays each turn's events in order. Components read the store; only the store calls `GameApiService`. Only `GamePageComponent` injects the store; `MazeViewComponent` and `HudComponent` receive plain inputs (the HUD also listens to `events$` to flash on `LifeLost`) | Proposed (as implemented) |

---

## 4i. REST API contract (owner: D, with C)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| A1 | Endpoints | 8 under `/api`: `GET /mazes`, `GET /levels`, `POST /games`, `GET /games/{id}`, `POST /games/{id}/moves`, `GET /games/{id}/hud`, `POST /games/{id}/restart`, `DELETE /games/{id}`. Each calls exactly one `GameFacade` method | Proposed (as implemented) |
| A2 | Creating a game | `201 Created`, the state in the body and `Location: /api/games/{id}` | Proposed (as implemented) |
| A3 | Request checks | `playerName`, `mazeId`, `level` must not be blank (`@NotBlank`); `seed` is optional (`Long`). `direction` must be `UP`, `DOWN`, `LEFT` or `RIGHT`; anything else is unreadable JSON | Proposed (as implemented) |
| A4 | Level ids | Compared case-insensitively (`"hard"` finds `HARD`); `GET /levels` returns them upper-case, in the order Spring registers the level beans | Proposed (as implemented: `@Order(1)`, `@Order(2)`, `@Order(3)` on `EasyLevel`, `MediumLevel`, `HardLevel`, so the list is `EASY, MEDIUM, HARD`; the "choose a maze" page also sorts easy to hard, so a fourth level with no `@Order` still lands in a sensible place) |
| A5 | Error statuses | 400: wall or off-grid move, unknown maze, unknown level, failed `@Valid` check (message lists `field: reason`), unreadable JSON (fixed generic message). 404: unknown game id. 409: move on a finished game. Spring's own web errors (405, 415, …) keep their status. Anything else: 500 with "Internal server error", logged on the server, no stack trace in the body. Every error body is an `ErrorDto {timestamp, status, error, message, path}` | Proposed (as implemented in `GlobalExceptionHandler`) |
| A6 | HUD delivery | Not inside `MoveResultDto`. After applying a move's state and events, the client calls `GET /games/{id}/hud`, which returns what `HudProjector` built from those events. Two requests per turn, but the HUD stays a pure observer and the move response keeps the shape the spec suggests. Pushing it by SSE/WebSocket is not planned | Proposed (as implemented) |
| A7 | How long a game lives | In memory only, until `DELETE` or a server restart (then every id gives 404). The client never calls `DELETE`: "New game" leaves the old game on the server | Proposed. Optional: call `delete` in `newGame()` |
| A8 | Score | `ScoreDto {gemsCollected, turns, livesRemaining, elapsedSeconds}`, null while running. Elapsed time is server wall-clock time from game creation (or restart, C7) to the turn that ended it, in whole seconds. It is not determined by the seed | Proposed (as implemented) |

---

## 4j. Themes, 2D/3D views and story mode (owner: B)

A theme changes how the game **looks**, never what happens in it. Nothing in this section touches the server's rules, the API or the DTOs; the only server change of this revision is the round vision area (V1).

### Themes and views

| # | Question | Decision | Status |
|---|----------|----------|--------|
| TH1 | What a theme is | A skin, in the client only. Any theme can be drawn on any maze, in either view. Mazes are not tied to themes and the server does not know about themes | Proposed |
| TH2 | The four themes | See the table below. Each has its own palette, hero art, enemy art and gem. Defined as plain data in `client/src/app/theme/themes/<id>.theme.ts` and listed in `THEMES` (`theme-registry.ts`); a new theme is that file plus its 2D painter and 3D kit, each registered in one line | Proposed (all four built) |
| TH3 | 2D view | Top-down with a slight tilt (3/4 view, the front face of walls shows). Drawn on one `<canvas>` by `CanvasRenderer`: terrain painted by the theme's `TilePainter` from its palette (no tile images), characters from sprite sheets. Cell size 40 to 72 px; if the maze does not fit, the view follows the hero | Proposed |
| TH4 | 3D view | Third-person: a perspective camera 2.3 cells behind the hero and 2.7 cells up, looking 1.6 cells ahead along the heading (TH17); it follows him and swings round when he turns. The hero faces the heading. Built by `ThirdPersonRenderer` with Three.js from modular pieces: one box per wall, one tile per floor cell, small props for wells, loopholes, entrance and exit; textures painted in code from the palette; the theme's GLB characters. Walls one or two cells behind the hero turn see-through. When the hero faces a landmark (the lighthouse, TH12) the camera looks up at it | Proposed (changed 9 Dec by B; was: fixed isometric camera) |
| TH5 | Choosing the view | Buttons "2D top-down" and "3D" (`ViewToggleComponent`) on the "choose a maze" page and the game page; switchable during play. Remembered in the browser (`ViewSettingsService`, `localStorage`, ignored if blocked). Default 2D. If 3D cannot start (no WebGL), the view says so and the page switches back to 2D | Proposed |
| TH6 | The lantern (fog look) | The hero carries a lantern; its light is round (V1). Which cells are lit is still the server's decision (F1); the light's radius is **read from the VISIBLE cells** (`Scene.lanternRadius`), so the client holds no copy of the vision radius (F2). Explored cells are drawn darker; hidden cells are black. 2D: a dark layer with a round soft hole; 3D: a real point light with shadows, held above the hero's head | Proposed |
| TH7 | Randomness in visuals | None. Cracks, carvings, niches, lamps and tile shades are chosen by a hash of the cell (`cellNoise(x, y, salt)`), so a maze always looks the same and there is still no `Math.random()` anywhere | Proposed |
| TH8 | Enemy movement on screen | Enemies jump from cell to cell. Their facing is guessed by matching each enemy to the one previous enemy exactly one step away (`facingOf`), else they face down. Smooth enemy movement needs enemy ids in the state DTO (a DTO change, MB8); deferred | Proposed (ids: section 7) |
| TH9 | Hero movement on screen | A one-cell step is animated (2D 170 ms, 3D 220 ms) and turns the hero. Any other change of cell (loophole, back to the entrance, restart) is shown at once. With "reduced motion" set in the browser: no animation, no flicker | Proposed |
| TH10 | Assets | `client/public/assets/themes/shared/` (explorer) and `client/public/assets/themes/<theme>/` (catacombs: `mummy`, library: `guardian`, sunken: `diver`, `siren`, lighthouse: `ghost`). The ghost (sheet and model replaced 10 Dec) is drawn slightly see-through in both views (`CharacterArt.opacity`, 0.82) and glows faintly (`CharacterArt.glow`: a pale halo that pulses slowly, and in 3D a faint inner light); like a swimmer it hovers a little above the floor and drifts. Sprite sheets: 5 columns × 4 rows of 128 px frames, rows down, left, right, up, re-cut from the originals with a small Python script (`recut_sheets.py`, kept with the original art, not in this repository). Models: static GLB, no animations, 2–5 k triangles; normals are computed on load (the files have none). **Licence and source links of every asset must be recorded before submission** | Proposed (licences: section 7) |
| TH11 | The Sunken Alexandria | The hero is the diver and swims: he floats a little above the sand, bobs, and keeps kicking even when still. He carries the lantern like the explorer; it is his only light in the dark water, apart from the shafts from the surface. The siren drifts the same way. The pearl lies in an open clam (3D) and glows. Underwater look over the whole view (TH22). Same mazes, same rules | Proposed (built 10 Dec) |
| TH12 | The Lighthouse of Pharos | The maze is the fortress island at the tower's foot, at night: limestone walls and courtyards, bronze braziers, windows onto the moonlit sea (TH18). The tower takes no cells: it stands outside the maze, in line with the entrance, on the side the hero first faces (`pharosOf`: `startHeading` from the entrance, the 3D camera's first view), so it is straight ahead when he arrives; it depends only on the entrance, its neighbours and the maze's size, so it never moves. 2D: drawn in 3/4 view on its islet just past the maze's edge on the same side (smaller than in 3D so it fits), unless that side is south, where it would rise over the maze; then on the side nearest the entrance of north, west and east (`pharosSide2d`). It is drawn over the darkness with its own light; the camera may move out to show it and leans towards it near the entrance. 3D: 8 cells out, a square tier with Tritons on the corners, an octagon, a round tier, the lantern room with the fire and a statue, the sea and rocks round it, stars and the moon; whenever the hero faces it, the camera drops, widens and looks up past his shoulder: part way from anywhere (the fire and upper tiers show over the walls), all the way within about 10 cells. The fire's beam sweeps round slowly. In 3D it is a real spotlight aimed down at the maze, lighting the walls and floor it passes over, inside a cone of light that fades along its length; in 2D a soft wedge of light. Neither shows cells the player has not seen (unseen cells are not built or drawn at all). With reduced motion the beam stands still. The victory scene shows the tower close up (to build) | Proposed (changed 10 Dec by B; was: no tower during play) |
| TH13 | Intro | Before the start page, each time the site is opened (once per browser tab, remembered in `sessionStorage`, so moving between pages or reloading does not bring it back): the opening of the story, the donkey cart that falls through the ground into the catacombs (Kom el-Shoqafa was found this way in 1900). Nothing plays until the player presses "Start intro" on a title screen (Enter or Space starts it, Escape skips it). It then plays the film `assets/intro/intro.mp4` if the client ships one (with sound, since a click started it, and a Sound button to mute); if there is none, a text version of the same scene fades in line by line. Skippable at once (button, Escape, Enter, Space); "Watch the intro again" on the start page plays it at once | Proposed (changed 10 Dec: was a code-animated scene; changed 11 Dec: a "Start intro" button instead of starting on its own). **Who makes the film is open** (section 7) |
| TH14 | Wells per theme | Catacombs: stone-rimmed shaft. Library: a hole broken through the floorboards. Sunken: a dark trench in the sea bed with rocks along its lips. Lighthouse: open trapdoor. (Loopholes: TH19, the same kind in every theme.) | Proposed |
| TH15 | Hearts | At least three heart slots (full or empty), and one more slot per life above three, up to the cap of 5 | Proposed |
| TH16 | Where the drawing code lives | `render/` has no Angular code. `scene.ts` (pure: state → scene), `hero-motion.ts`, `enemy-facing.ts`, `chase-controls.ts`, `board-renderer.ts` (interface + factory), `near-entrance.ts`, `shipwreck.ts` (TH21), `pharos.ts` (TH12), `canvas2d/` (renderer, one painter per theme with its `<theme>-art.ts`, shared `vortex.ts`, `shading.ts`, `underwater.ts`), `view3d/` (renderer, `kit.ts`, `kit-parts.ts`, `water.ts`, one kit per theme in `kits/`). `MazeViewComponent` only picks and feeds a renderer. Patterns: **Strategy** (`BoardRenderer`: 2D and 3D interchangeable; `TilePainter` and `ThemeKit3D` per theme), **Factory** (`createBoardRenderer`, `painterFor`, `kitFor`). Client-side only; the server's pattern table (section 6) is unchanged | Proposed |
| TH17 | Controls in the 3D view | Relative to where the camera looks (the heading): ↑/W forward, ↓/S back, ←/A and →/D turn a quarter turn in place. The client turns forward/back into `UP`/`DOWN`/`LEFT`/`RIGHT` before sending, so `MoveRequest` and the server are unchanged, and the server still accepts or rejects every move (D8). A turn changes the view only: no request, no game turn used. The heading lives in `HeadingService` (view state, never sent); a new game or a restart starts facing the first open neighbour of the entrance. In 2D the keys stay map directions (S4). The HUD compass turns with the camera in 3D (HUD2) | Proposed |
| TH18 | Walls that are not plain walls | A WALL cell can have a style. The catacombs, after Kom El-Shoqafa: plain sandstone (most; some carry an oil lamp, a winged sun disk or a small burial niche), relief walls carved with the Apis bull between winged Isis and a priest, or with offerings before Osiris, painted burial niches (a mummy on a lion bed between winged goddesses, falcons, a winged sun disk), and two furniture styles: a statue on a plinth (a pharaoh in the nemes with uraeus, collar, false beard and striped lappets, or Anubis with a was-sceptre; back pillar, pleated kilt and belt, carved glyphs on the plinth, weathered with cracks and chips; on about a third a forearm has broken off and lies on the plinth, some Anubis statues have lost an ear, stone chips at the feet) and a papyrus column (banded shaft with three ties, ribbed capital; some abaci have slipped). About a third of the catacomb walls are carved or painted, and in about 3 blocks of 4 columns in 10 a carved procession runs across 2 or 3 neighbouring walls (winged Isis, a priest, the king, the Apis bull, Anubis, offerings before Osiris enthroned, columns of hieroglyphs), each wall showing its slice so the slices meet without a seam (`friezeAt`, from the position only; in 3D the far side shows the slices mirrored so the scene reads left to right from both sides). The lighthouse fortress uses plain limestone (most; some with a bronze brazier, its fire animated), windows onto the moonlit sea (only in the maze's outer wall, about half its cells), bricked-up arches, framed charts on plain walls (world maps, star charts, astrolabes, temple plans, about 1 plain wall in 10, and as many braziers), and a few standing objects (about 1 wall in 14, 3D only: in 2D they are drawn as plain limestone): stacked firewood for the beacon, a hoist with a basket of fuel, ropes with an anchor and a mooring post, broken stairs. The sunken city uses broken, algae-covered ruin walls (most; in 3D algae fronds sway on top), walls broken open with fish darting in the holes, walls overgrown with coral (on the face and on top, in both views), and three furniture styles: a fluted column (some whole with their capital, some snapped off), an open treasure chest spilling gold (rare, about 1 wall in 40), and the shipwreck (TH21). In 3D, every furniture piece in the catacombs, the sunken city and the lighthouse stands in front of a slab of the theme's wall that fills the back of its cell, as tall as the walls (`KitParts.backed`), so a wall cell never shows what lies behind it; from the back it looks like an ordinary wall. Catacomb statues and columns are scaled so their tops line up with the walls and stand in an alcove: thin walls close the cell's sides too, from the back slab to the front edge (`KitParts.backed(..., sides)`), so a statue next to a column has a thin wall between them. A piece faces its open neighbour; with several, the one nearest the entrance, where the player most likely comes from (`towardsOpen`). In 2D the catacombs and the lighthouse draw these cells as plain walls (seen from above, free-standing figures did not read as walls); the sunken city draws the piece on shadowed floor. The library uses bookshelves (most), scroll racks, panelled walls (hung with a world map, an astrolabe, a temple elevation, a zodiac chart, or a lamp), fire-charred shelves (in patches), and two furniture styles drawn standing on the floor instead of as a block: a reading desk (book, scroll, lit candle, chair) and a toppled bookcase. The style comes from a hash of the cell's position only (`TilePainter.wallStyle`), never from what has been seen, so it never changes during play, and 2D and 3D agree, with one exception: the 2D view draws a toppled bookcase as a standing shelf (it read badly from above), so switching views mid-game shows a shelf where 3D had a fallen one. No rule changes: furniture cells are walls like any other, and in 2D their floor is drawn in shadow so they do not look walkable | Proposed (2D exception added 10 Dec; catacomb alcoves, friezes and plain-wall 2D added 10 Dec) |
| TH19 | Loopholes | An animated shadow vortex, in every theme. Its colours come from the palette (`loophole`, `loopholeGlow`); the sunken city uses coral pink and orange, the lighthouse sea green with a gold edge. 2D: spiral arms in the theme's loophole colour turning round a small, soft-edged black centre they vanish into, over a soft shadow on the floor; nothing has a hard edge. 3D: a black core, turning spiral arms, dark tendrils seeping over the floor, and dark wisps rising. Kept apart from wells on purpose: a well is a still black hole with a hard rim (stone or broken boards); a loophole has no rim, a soft ragged edge, and moves. With reduced motion it stands still | Proposed |
| TH20 | 3D look per theme | `ThirdPersonRenderer` does what every theme shares (camera, lantern and lamp lights, fog, see-through walls, characters, decals, animation). Each theme supplies a kit (`ThemeKit3D`): floor material, wall materials per style, furniture, well/loophole/entrance/exit props, small floor details, and its gem. Furniture between the hero and the camera is built see-through when it is tall (statues, columns), as walls are. A kit may also add something on top of block walls (`wallExtras`: coral, fronds, circling fish) and a landmark outside the maze (`landmark`: the lighthouse, TH12). Shared parts (vortex, doorway, daylight, see-through copies) are in `KitParts`. The exit (doorway, or the sunken city's gap between columns) faces the exit's open neighbour, the one nearest the entrance if there are several (`towardsOpen`), so the hero walks into the light. A kit owns its textures and materials and frees them in `dispose()` | Proposed |
| TH21 | The shipwreck | Exactly one per maze, lying across two neighbouring wall cells (bow and stern): a listing wooden hull half sunk in the sand, holes in its side, a broken railing, a mast still standing with its yard, a torn white sail and rigging, a bowsprit, and a second mast snapped and lying across with a scrap of sail. In 3D its holed side faces the open water. Chosen by rule (`shipwreckOf`, using the cells round the entrance from `near-entrance.ts`), among wall pairs within 3 cells of the entrance: inner walls before the outer wall, pairs beside open water before buried ones, then the pair nearest the point 2 cells out from the entrance in the starting direction (`startHeading` from the entrance, where the 3D camera first looks), a hash breaking ties. Only cells within 3 of the entrance are looked at, and they are all revealed on turn 1 and stay known, so the ship never moves or appears twice, in 2D and 3D. This assumes the vision radius is at least 3 (F2's default); a maze with no wall pair there has no ship | Proposed (changed 10 Dec: was the lowest hash within 2 cells) |
| TH22 | Underwater atmosphere | A theme may declare an `atmosphere` (tint and water colour); only the sunken city does. The water is as dark as the other themes' darkness: the lantern lights the way. 2D: light rippling faintly on the lit floor, bubbles from the diver's helmet in bursts and from a few vents in the sand, drifting particles, then the blue tint over the whole view including the darkness. 3D: dark blue fog and background, very little ambient light, faint slanted shafts of sunlight round the diver, rising helmet bubbles, drifting particles. Positions come from hashes and the clock, never Math.random(). With reduced motion nothing rises or drifts | Proposed |
| TH23 | The bronze mirror | Was: one bronze mirror per maze in a wall cell near the entrance. Removed 10 Dec | Superseded (removed) |
| TH24 | Library carpets | Old red carpets on some floors, the rest bare boards. Floors are cut into 3×3 squares and about a third of the squares are carpeted (`carpeted`, from the position only, so 2D and 3D agree and nothing changes as the fog lifts). A woven border runs where a carpet ends; a faded diamond on each cell; worn pale patches; nearly half the cells are ripped (one or two holes, or a torn corner) with frayed threads, the boards showing through. 3D: a flat carpet with transparent holes, one texture per look, shared between cells | Proposed (10 Dec) |
| TH25 | Sunken exit | Easier to notice: a wider, brighter shaft of daylight with a bright core and a strong pool on the sand, and a rope ladder let down from the surface, swaying in 3D (still with reduced motion) | Proposed (10 Dec) |
| TH26 | Lighthouse stone | Old and abandoned, not plain: blocks of uneven tint, rust running down from iron stubs, green-black damp rising from the foot, salt crust and pitting, broken block corners and cracks on the faces; lichen on the tops. Placed by hash, the same in 2D and in the 3D textures | Proposed (10 Dec) |
| HUD1 | Where the HUD is | Laid over the maze, not beside it: a layer the size of the maze view, which lets clicks through. Top-left: hearts. Top-centre: level (spec 2.4 d), turn and position. Top-right: the theme's gem and the number collected. Bottom-right: the compass (right-handed corner; matches the usual place of minimaps). The theme's name is not shown in the HUD. On narrow views the plaques shrink | Proposed |
| HUD2 | Compass | A brass pocket compass in SVG with a glass face, so the maze shows through. The needle points to the nearest exit and trembles slightly (spec 1.1). One rule for both views (`compassAngles`): a bearing `b` is drawn `up - b` degrees clockwise from the top of the screen, where `up` = 90 (north) in 2D and the camera's heading in 3D. The rose (N/E/S/W and the degree ring) turns the same way, so in 3D its N always points to the real north. On an exit the needle is replaced by a glow. Turns always take the short way round (`nearestTurn`) | Proposed |
| HUD3 | HUD colours | The HUD is a set of brass and glass objects, so its colours live in its own component CSS as variables on `:host`, an exception to "component CSS is layout only". They do not change with the theme | Proposed |
| HUD4 | Gem icon | Drawn by the theme's own 2D painter (`TilePainter.gem`), so it is always the gem on the map, in every theme, with no extra artwork | Proposed |
| HUD5 | Feedback | Values come from HudDto (built by the server's `HudProjector` from events, spec 2.4). Flashes come from the turn's events through `GameStore.events$`: `LifeLost` shakes the hearts and pulses the edges red; `GemCollected` makes the gem plaque glow. A screen-reader message is announced for those two events only. With reduced motion: no shake or pulse, a static tint instead | Proposed |

| Theme | Enemy | Gem | Hero |
|---|---|---|---|
| The Forgotten Catacombs | Mummy | Green emerald, oval brilliant cut: flat facets in deep, mid and bright greens, a little inner glow (changed 10 Dec; the old 3D gem looked like jelly) | Explorer with a lantern |
| The Lost Library | Library Guardian (armoured) | Blue glowing stone | Explorer with a lantern |
| The Sunken Alexandria | Siren | White pearl | Diver (swims) |
| The Lighthouse of Pharos | Ghost (translucent, faintly glowing, not cartoonish) | Sea opal: a pear-cut black opal, green fire over deep blue with flashes of deep red (changed 10 Dec; was a green-blue crystal) | Explorer with a lantern |

### Game modes

| # | Question | Decision | Status |
|---|----------|----------|--------|
| NM1 | "Choose a maze" mode | Its own page (`/play`, `ChooseMazeComponent`): name, maze, difficulty (easy to hard whatever order the server lists them in, A4) and optional seed, with the rules of the old start screen (S1 to S3, S10, S12); then the theme as picture cards (`ThemePickerComponent`: the entrance of a sample maze in that theme, in the view chosen) and the 2D/3D toggle. One ordinary game | Proposed (changed 10 Dec: picture cards and the view on the same page) |
| NM2 | Start page | `/` offers the intro first (TH13), then the title and two cards: **Story** (the four chapters with their levels, a name field, Begin; Continue when a story is under way) and **Choose a maze** (opens NM1). Replaced `StartScreenComponent` as the first page (removed 11 Dec) | Proposed (10 Dec, by B; D owns the screens) |
| ST1 | Story mode chapters | 1 Catacombs, EASY; 2 Library, MEDIUM; 3 Sunken Alexandria, MEDIUM; 4 Lighthouse, HARD. MEDIUM twice is on purpose | Proposed |
| ST2 | Who runs the story | The client, by starting one ordinary game per chapter (`POST /games`). It moves to the next chapter only after the server reports `WON`. Choosing the next chapter is flow, not a rule, so D8 holds; the server needs no change. Built: `StoryService` (progress), `StoryLauncher` (sets the chapter's theme and starts its game through `GamePort`), `GameEndComponent` (what the end panel does in a story) | Proposed (built 10 Dec) |
| ST3 | Lives between chapters | Not carried over: each chapter starts with 3 lives, as every game does (no domain change) | Proposed |
| ST4 | Losing a chapter | Only that chapter is replayed (`POST /games/{id}/restart`, same seed, R9) | Proposed |
| ST5 | Story score | The sum of the four chapters' scores, plus a per-chapter breakdown on the victory page. The client adds up the `ScoreDto`s the server sent; it computes no score itself | Proposed (built 10 Dec: the last chapter's end panel shows the totals and a line per chapter) |
| ST6 | Between chapters | Escaping a chapter leads into the entrance of the next one: the end panel offers "Next chapter", then a title card ("Chapter III · The Sunken Alexandria" and a line of story) shows for at least 2.6 s while the next game starts, and the game opens at its entrance. A lost chapter offers Try again (ST4) or Leave story. The last escape shows the whole story's score on the end panel ("Out of the labyrinth") | Proposed (built 10 Dec; a fuller victory scene with the lighthouse is not built) |
| ST7 | Which maze each chapter uses | Not decided: we ship two mazes today. Options: four new mazes (one per chapter), or the two existing ones twice. Mazes stay theme-free either way (TH1). **Until decided, the code uses the second option:** chapter i plays the i-th maze of `GET /mazes`, going round (`StoryService.request`); four new mazes would need no client change | **Open** |
| ST8 | Where story progress lives | In the client only, for the tab's life (`sessionStorage`): player name, chapter, the chapter's game id, and the scores the server sent for chapters won. A reload of the game page keeps the story (S7); closing the tab ends it. The server knows nothing of stories | Proposed (10 Dec) |
| GP1 | How the new pages reach the game | Through `GamePort` (lists, start a game that the store then holds, and the stream of the server's events for EG6), injected with the `GAME_PORT` token. The real app provides it with a few lines over `GameApiService` and `GameStore.start`; tests and the preview provide fakes. Pattern: Adapter | Proposed (10 Dec) |

### Story secrets and achievements

All of this is decoration and flow, like the themes: no rule, no life, no score and nothing on the server changes (D8). Only in story mode; a "choose a maze" game has no secrets and earns no achievements.

| # | Question | Decision | Status |
|---|----------|----------|--------|
| EG1 | Where the secrets are | One per chapter, except the lighthouse: an old book sticking out of a bookshelf (Library), a cartouche of names on a statue's plinth (Catacombs), a toppling stack of gold coins on the sand (Sunken Alexandria). The client cannot see the whole maze (F1), so the secret is the first fitting cell the player sees (`pickSecret`; the lowest position hash among several seen at once) and is then kept for that game, restarts and reloads included (`sessionStorage`). Fitting: at least 5 (book), 4 (statue) or 6 (coins) steps from the entrance; book and statue in a wall whose south side is known and open (so the 2D view shows it; the secret statue faces south in 3D too); coins on plain floor; a position hash leaves out some candidates so it is not always the first one met. Drawn in both views (`TilePainter.secret`, `ThemeKit3D.secret`) | Proposed (11 Dec) |
| EG2 | Knocking | Walking into the book's shelf or the statue's plinth three times in a row opens it. Those moves are walls, which the server would refuse without using a turn (R15), so they are not sent at all, like turns in 3D (TH17): the game page asks `SecretService.intercept(direction)` before sending a move. Any other move starts the count again. "Knock." and "Knock, knock." show after the first two. While a secret card is open, keys move nothing | Proposed (11 Dec) |
| EG3 | The cards | A card over the maze, styled like the end panel, with one type scale for all: the book "DSA 1: Data Structures and Algorithms, course notes" (achievement "Knowledge from the past"); the cartouche, with the names Abdullah, Basmala, Sara and Mohamed spelled in Egyptian one-consonant signs and in plain text ("Buried with honours"); the coins spilling ("Stack Overflow"); the lighthouse ("There can be only one"). "Keep exploring" closes it. Once found, the book leaves a gap, the cartouche's signs turn gold and the coins lie spilled | Proposed (11 Dec) |
| EG4 | There can be only one | In the lighthouse chapter: stand still (no move, no turn) for 5 seconds facing the tower in 3D, or 8 seconds in 2D (the beam sweeps the whole maze). Time on the clock, not turns: turns only pass when the hero moves. Once per game | Proposed (11 Dec) |
| EG5 | Achievements | Six: the four above, Untouched and Off by one (EG6). Kept in the browser (`localStorage`), never sent to the server. The start page has an "Achievements n/6" link listing them; locked ones show a hint | Proposed (11 Dec) |
| EG6 | Untouched, Off by one | Judged over the whole story, when the last chapter is won: Untouched if the server reported no LifeLost event in any chapter, retries included (counted by `StoryService` from `GamePort.events()`); Off by one if the final escape's score has exactly 1 life left. Both come from what the server sent. Shown on the story's final panel | Proposed (11 Dec) |
| EG7 | Where the code lives | `achievements/` (definitions, `AchievementService`, `SecretService`, `<app-secrets>`, the card, the list, the hieroglyph signs), `render/secret.ts` (placement rule), `render/canvas2d/secret-art.ts` and `render/view3d/secret-parts.ts` (drawing). The game page: `<app-secrets [state]="s" />` in the maze stage, and `if (secrets.intercept(dir)) return;` before `store.move` | Proposed (11 Dec) |

---

## 5. Roles (week 1)

| Member | Area |
|--------|------|
| A | Foundation (Spring Boot, JaCoCo, Javadoc, README), events and observers, `RandomSource` and gem spawner, use-case diagram |
| B | Maze model (`Position`, `Direction`, `CellType`, `Cell`, `Maze`, `Hero`), `MazeSource`, loader, validation, loophole pairing |
| C | Turn engine (`GameSession`, `TurnEngine.playTurn`), all rules, class and state diagrams |
| D | `Enemy`, `EnemyMovementStrategy` and the three strategies, `PathFinder`, enemy placement, pattern table |

Roles rotate in week 2 so nobody stays in one lane.

## 5b. Owners in Milestones 2 and 3 (from the `Owner:` tags in the code and the section owners above)

| Member | Server | Client and docs |
|--------|--------|-----------------|
| A | `GameRegistry`, `GameRepository`, `LiveGame`, `HudProjector`, `EventDtoMapper`, `TurnEventLog` | `GameStore`, `HudComponent` (rewritten by B on 9 Dec as an overlay, HUD1 to HUD5) |
| B | `CellVisibility`, `VisibilityPolicy`, `ExplorationTracker`, `GameSessionBuilder`, `MazeCatalog` / `InMemoryMazeCatalog`, `GameStateAssembler`, response DTO records | `MazeBoardComponent` and `board-cells.ts` (retired 9 Dec, removed 11 Dec), `models.ts`, gem-pickup sequence diagram; since 9 Dec: themes, `render/`, `MazeViewComponent`, `ViewToggleComponent`, `ViewSettingsService` (section 4j) |
| C | `IllegalMoveException`, `GameFinishedException`, `GameNotFoundException`, `GameFacade` / `GameFacadeImpl`, `GameConfig`, `GameSettings` | `GameApiService`, `errorInterceptor`, dev proxy |
| D | `LevelDefinition` + three levels, `LevelRegistry`, `GameController`, `GlobalExceptionHandler`, request DTOs, `ErrorDto` | `styles.css` theme, `StartScreenComponent` (retired 10 Dec, removed 11 Dec), `GamePageComponent`, `ErrorService` |

Not yet in this table: the story secrets and achievements (EG1 to EG7), the pause menu (S13) and full screen (S14); add their owners. Team, fill in or correct this table; the report needs a contribution statement (spec 6.5).

---

## 6. Pattern plan (built in week 2, owners named now)

| Pattern | Class | Owner | What change does it make cheap? | Built as (review) |
|---------|-------|-------|---------------------------------|-------------------|
| Strategy | `EnemyMovementStrategy` + `RandomWalkStrategy`, `GreedyChaseStrategy`, `ShortestPathChaseStrategy` | D | Adding a fourth level is a new class and a registration | As planned. A new level is one `@Component` class implementing `LevelDefinition`; `LevelRegistry` and the "choose a maze" page pick it up |
| Observer | event bus, `HudProjector` | A | A new observer (minimap, log) needs no engine change | `EventBus` (subject, behind `EventPublisher`); observers `HudProjector`, `TurnEventLog`, `ExplorationTracker`, subscribed in `GameFacadeImpl.createGame`. Client side: `GameStore.events$` |
| Singleton | `GameRegistry` | A | One controlled instance of live sessions and the maze catalogue. Must be able to explain how it differs from Spring's singleton **scope** | Holder idiom, private constructor, `ConcurrentHashMap`. Holds **live games only**; the maze catalogue is a Spring bean from `GameConfig`. Proposed: say so in the report (the spec's example puts the catalogue there too), or move the catalogue in |
| Facade | `GameFacade` | C | REST controllers stay thin and talk only to the facade | As planned (`GameFacadeImpl`); also client side `GameApiService` (K2) |
| Factory | enemy, gem and tile creation | D | A new enemy or tile type is created in one place | `LevelDefinition.newStrategy()` (Factory Method) and `EnemyFactory`. There is no gem or tile factory: gems are `Position`s, tiles are `CellType`s |
| Builder | `Maze` / `GameSession` builder | B | Many optional parts (size, seed, gem rate, enemy count) without huge constructors | `GameSessionBuilder` only (gem rate stays in `GemSpawner`, B3) |
| Adapter | second maze format (plain-text grid) to `MazeSource` | B | A new maze format needs no change to the loader | Only one maze format exists, so the "second format" adapter was not built. Honest adapters in the code: `EventDtoMapper` (events → `EventDto`), `GameStateAssembler` (session → `GameStateDto`), `HudProjector` (events → `HudDto`, the spec's own example); `TextMazeLoader implements MazeSource`. Proposed: name these in the report |

Client-side, optional (section 4j, TH16): Strategy (`BoardRenderer`, `TilePainter`, `ThemeKit3D`), Factory (`createBoardRenderer`, `painterFor`, `kitFor`) for the themes and views, and Adapter (`GamePort`, GP1) for the new pages. They earn no points in the table above but answer "what change is cheap?": a new theme or a new view touches no existing renderer.

---

## 7. Open items

| Item | Owner | Decide by |
|------|-------|-----------|
| M5: where the enemy-walkable region check lives (loader or separate step). A proposal is under M5 | D with B | next check-in |
| S5 vs `GameStore.move`: B proposes changing S5 to match the store (see S5) now that the end panel covers the maze | D with A | next check-in |
| S9: one move in flight at a time | A | next check-in |
| Singleton row: catalogue inside `GameRegistry` or explained in the report | A | before the report |
| Confirm every row marked Proposed, including all of section 4j and the changed V1 | team | next check-in |
| ST7: which maze each story chapter uses (new mazes or the existing two). Story mode is built with the second option meanwhile | B with team | before submission |
| NM2, NM1, U7, S8: D to review the new start page, "choose a maze" page, end panel and look (`StartScreenComponent` was retired 11 Dec; its rules live in NM1's page) | D | with the merge |
| TH13: the intro film. Ship `assets/intro/intro.mp4` (who makes it?) or keep the text version | team | before submission |
| TH10: licence and source link for every character, sprite sheet and model; credit them in the README | B | before submission |
| TH8: add enemy ids to the state DTO for smooth enemy movement (a DTO change, MB8), or keep jumping | B with D | after the four themes |
| MB6: a legend for the new maze view, or drop MB6 | B | with the restyled game page |
| HUD1 to HUD5: A to review the rewritten `HudComponent` (it keeps the `hud` input and the `events$` flash) | A | with the merge |
| EG2, EG7: D to review the two lines added to the game page for story secrets | D | with the merge |
| S13, S14: D to review the pause menu and full screen on the game page. Should the server's clock stop while paused? (needs an API change) | D with team | next check-in |
| Sequence diagrams (spec 6.2): only "a move that collects a gem" (B) exists. Still needed: **start a game**, and **a move that triggers a life loss and a HUD update**, each crossing Angular service → controller → facade → engine → strategy/observer → DTO; plus PNG exports in `docs/uml/sequence-diagrams/` | A, C, D (one section each in `docs/uml/sequence-diagrams.md`) | before submission |
| `docs/javadoc/` and `docs/coverage/` are empty (spec 7.2). Generate and copy them in: `./mvnw javadoc:javadoc` (output `server/target/reports/apidocs`) and `./mvnw verify` (output `server/target/site/jacoco`) | C | with the final build |
| `docs/report.pdf` (spec 6.5): design, the pattern table of section 6 with class names, coverage figure, architecture, assumptions, contribution statement (section 5b) | team | before submission |
| README: the team table and the video link (spec 7.2) | team | before submission |

---

## 8. Assumptions for the README

Done 11 Dec: the README's "Assumptions" section carries the rows below, in short. If one of them changes here, change the README in the same pull request.

These decisions are copied into the README as required by the spec ("state your decision in the README and be ready to justify it"): fog-of-war yes, compass straight-line, restart replays the same seed, enemies per level, and the rule for every edge case above.
Also copy M2 (the reachability rule) and M4 (parsing strictness) in maze format.
Once agreed, also copy R16 to R18 (gem under an enemy, spawn distance, enemy-free cells), D9 (compass convention), A6 (HUD is a second call), A7 (games live in memory only) and A8 (how elapsed time is measured).
Once agreed, also copy V1 (round vision area), TH1 (themes are skins only), ST2 to ST5 (how story mode works and is scored) and the asset credits (TH10).
