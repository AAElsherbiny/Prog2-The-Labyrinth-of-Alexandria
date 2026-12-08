# DECISIONS.md: The Labyrinth of Alexandria

Where the spec is silent, we decide. Every decision is recorded here so the code, the tests, the README and the Q&A all agree.

**Rule:** nobody changes a decision without telling the team. If a decision changes, update this file in the same pull request as the code.

Status values: **Agreed** (team accepted), **Open** (needs an owner and a date), **Proposed** (written down from the code or from the Milestone 3 review; the team confirms it at the next check-in and then marks it Agreed, or changes the code), **Superseded** (replaced by the row named in it).

### Changes in this revision (3D camera, 9 Dec 2026, by B)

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

> **Note on F2 (review):** the radius comes from `labyrinth.vision-radius`. `Hero.VISION_RADIUS = 3` and `Hero.visionRadius()` are an old, unused second copy; delete them so there is one value. The client keeps no copy either: the lantern's size is read from the VISIBLE cells (TH6).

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
| C5 | Coverage threshold | `jacoco.minimum` = 0.70 for Milestone 2 | Agreed |
| C6 | Delete | `delete` checks the id (404 if unknown) and removes the game. It does not lock the game: a move already running finishes on the removed game and its answer is still sent | Proposed (as implemented) |
| C7 | What restart resets | Restart builds a brand-new `LiveGame` under the same id: new session (turn 0, 3 lives, no gems, empty explored set), new event bus and observers, new start time for the score. The old one is dropped | Proposed (as implemented) |

> **Note on C5 (review):** spec section 5 requires **80 %** line coverage at submission. Raise `jacoco.minimum` to 0.80 for the final build (section 7).

---

## 4e. Client theme (owner: D) — superseded

The client used to have one look, "ancient Alexandria at night", with every colour in `:root` of `client/src/styles.css`. Since 9 Dec the game has four themes, each with its own palette (section 4j), so these rows are replaced. `styles.css` still styles the pages around the maze (start screen, panels, buttons, error banner).

| # | Question | Decision | Status |
|---|----------|----------|--------|
| U1 | Theme | Night over the harbour of Alexandria: deep lapis-blue background, limestone panels, gold titles, papyrus text, Pharos-fire orange for the compass | Superseded by TH1, TH2 |
| U2 | Where colours live | Only in `:root` of `styles.css`. Components use `var(--name)`. A missing colour is added there, in the same pull request | Superseded by TH3 (maze colours live in the theme files) |
| U3 | Board and HUD colours | Already defined for B and A: `--cell-floor`, `--cell-wall`, `--cell-well`, `--cell-loophole`, `--cell-entrance`, `--cell-exit`, `--cell-fog`, `--hero`, `--enemy`, `--gem`, `--heart`, `--heart-empty`, `--pharos` | Superseded by TH3 |
| U4 | Shared classes | `.panel` (stone container), `.status-message`, `.error-banner`, `.error-message`, `.field-error`. Plain `input`, `select` and `button` are already styled | Superseded (keep the classes until the screens are restyled) |
| U5 | Fonts | System serif stack (Palatino / Georgia), no web fonts, so the game works offline and loads instantly | Superseded (to be decided with the restyled screens) |
| U6 | Accessibility | Light text on dark surfaces; a gold focus ring on every control (the game is played with the keyboard); animation is switched off for users who ask for reduced motion | Superseded by TH9 and TH13, which keep its reduced-motion rule |

Component CSS files are for **layout only** (sizes, grids, spacing).

---

## 4f. Client screens (owner: D)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| S1 | Where the start screen's lists come from | The server: `GET /api/mazes` and `GET /api/levels` (the latter through `GameFacade.levels()` and `LevelRegistry.ids()`). Nothing is hard-coded, so a new `LevelDefinition` appears in the dropdown with no client change | Agreed |
| S2 | Start button | Disabled until name (not only spaces), maze and level are filled and the seed, if typed, is a whole number. This is input checking, not a game rule; the server still validates and answers 400 | Agreed |
| S3 | Lists cannot be loaded | Both lists load together. The screen shows a "loading" message, then either the form or an error message with a "Try again" button. Start stays disabled meanwhile | Agreed |
| S4 | Keys | Arrow keys and W/A/S/D, upper or lower case. Keys pressed with Ctrl, Cmd or Alt are ignored so browser shortcuts keep working, and a held key does not repeat, so one press is one turn | Agreed |
| S5 | Moves after the game ends | The page does not block them. It sends the move and the server answers 409, which shows in the banner. The client never decides that the game is over | Agreed |
| S6 | Error banner | `ErrorService` holds one message. The interceptor sets it from the server's `ErrorDto`; the page clears it when the player makes the next move, so an old message does not stay on screen | Agreed |
| S7 | Reloading `/game/:id` | If the store is empty, the page loads that game from the server | Agreed |
| S8 | End screen | Shows "You escaped!" or "Game over" from the status the server sent, with the score and Restart and New game buttons | Agreed |
| S9 | Several key presses before the server answers | Open. Today every press sends a request at once, so two answers can arrive in the wrong order and an older state can overwrite a newer one. Proposal: `GameStore` ignores a move while one is in flight (or queues moves with `concatMap`) | **Open** |
| S10 | Start fails on the server (400) | The start screen shows the server's message in an `.error-banner` and clears it when Start is pressed again, so it does not follow the player to the game page | Proposed (needs a small fix: today the start screen does not show `ErrorService` at all) |
| S11 | What the end screen shows | All four score values of spec 2.2: gems collected, turns, **lives remaining**, elapsed seconds | Proposed (needs a fix: lives remaining is missing) |
| S12 | Seed typed by the player | A whole number within JavaScript's safe range (`Number.isSafeInteger`), because JSON numbers above 2^53 lose digits before they reach Java's `long` | Proposed (today: `Number.isInteger`) |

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

> **Note (themes, 9 Dec):** the game page now shows `MazeViewComponent` (section 4j) instead of `MazeBoardComponent`. MB1, MB2 and MB8 still hold for it. MB3 holds in spirit (explored cells drawn darker). MB4 and MB5 describe the old CSS-grid board only: the new view draws on a canvas, 40 to 72 px per cell, and follows the hero when the maze does not fit (TH3). MB7's idea is kept: the drawing data comes from a plain function, `toScene` in `render/scene.ts`, tested on its own. The new view has no legend yet (MB6, section 7).

---

## 4h. Client–server connection (owner: C)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| K1 | How the browser reaches the API in development | The Angular dev server proxies `/api` to Spring on port 8080 (`client/proxy.conf.json`). The browser only ever talks to `localhost:4200`, so it is one origin and the server needs **no CORS configuration**. If the client is ever deployed separately from the server, CORS must be added then | Agreed |
| K2 | Who talks HTTP | Only `GameApiService` uses `HttpClient`, with one method per endpoint. It is the client's single door, as `GameFacade` is the server's | Agreed |
| K3 | Where HTTP errors are handled | In one place: `errorInterceptor`. If the error body is an `ErrorDto`, its `message` goes to `ErrorService` (see S6). Otherwise (server down, proxy error) a fixed text says the server is not reachable. The error is then passed on, so the caller never treats a failed call as a success | Agreed |
| K4 | Building the client before the server was ready | `FakeGameApiService` answers with the fixtures in `testing/fixtures.ts` and is swapped in by dependency injection in `app.config.ts`. Removed on day 5, when the client switched to the real server. Tests still use it | Agreed |
| K5 | Where the client keeps the game | `GameStore` (root singleton): signals `state` and `hud`, and a `Subject` `events$` that replays each turn's events in order. Components read the store; only the store calls `GameApiService`. Only `GamePageComponent` injects the store; `MazeBoardComponent` and `HudComponent` receive plain inputs (the HUD also listens to `events$` to flash on `LifeLost`) | Proposed (as implemented) |

---

## 4i. REST API contract (owner: D, with C)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| A1 | Endpoints | 8 under `/api`: `GET /mazes`, `GET /levels`, `POST /games`, `GET /games/{id}`, `POST /games/{id}/moves`, `GET /games/{id}/hud`, `POST /games/{id}/restart`, `DELETE /games/{id}`. Each calls exactly one `GameFacade` method | Proposed (as implemented) |
| A2 | Creating a game | `201 Created`, the state in the body and `Location: /api/games/{id}` | Proposed (as implemented) |
| A3 | Request checks | `playerName`, `mazeId`, `level` must not be blank (`@NotBlank`); `seed` is optional (`Long`). `direction` must be `UP`, `DOWN`, `LEFT` or `RIGHT`; anything else is unreadable JSON | Proposed (as implemented) |
| A4 | Level ids | Compared case-insensitively (`"hard"` finds `HARD`); `GET /levels` returns them upper-case, in the order Spring registers the level beans | Proposed. **Check the order:** without `@Order`, Spring registers scanned beans alphabetically by class, so the dropdown probably shows `EASY, HARD, MEDIUM`. Fix with `@Order` on each level class (section 7) |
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
| TH2 | The four themes | See the table below. Each has its own palette, hero art, enemy art and gem. Defined as plain data in `client/src/app/theme/themes/<id>.theme.ts` and listed in `THEMES` (`theme-registry.ts`); a fifth theme is one new file plus one line | Proposed (catacombs built; library, sunken, lighthouse to follow) |
| TH3 | 2D view | Top-down with a slight tilt (3/4 view, the front face of walls shows). Drawn on one `<canvas>` by `CanvasRenderer`: terrain painted by the theme's `TilePainter` from its palette (no tile images), characters from sprite sheets. Cell size 40 to 72 px; if the maze does not fit, the view follows the hero | Proposed |
| TH4 | 3D view | Third-person: a perspective camera 2.3 cells behind the hero and 2.7 cells up, looking 1.6 cells ahead along the heading (TH17); it follows him and swings round when he turns. The hero faces the heading. Built by `ThirdPersonRenderer` with Three.js from modular pieces: one box per wall, one tile per floor cell, small props for wells, loopholes, entrance and exit; textures painted in code from the palette; the theme's GLB characters. Walls one or two cells behind the hero turn see-through | Proposed (changed 9 Dec by B; was: fixed isometric camera) |
| TH5 | Choosing the view | Buttons "2D top-down" and "3D" (`ViewToggleComponent`) on the start screen and the game page; switchable during play. Remembered in the browser (`ViewSettingsService`, `localStorage`, ignored if blocked). Default 2D. If 3D cannot start (no WebGL), the view says so and the page switches back to 2D | Proposed |
| TH6 | The lantern (fog look) | The hero carries a lantern; its light is round (V1). Which cells are lit is still the server's decision (F1); the light's radius is **read from the VISIBLE cells** (`Scene.lanternRadius`), so the client holds no copy of the vision radius (F2). Explored cells are drawn darker; hidden cells are black. 2D: a dark layer with a round soft hole; 3D: a real point light with shadows, held above the hero's head | Proposed |
| TH7 | Randomness in visuals | None. Cracks, carvings, niches, lamps and tile shades are chosen by a hash of the cell (`cellNoise(x, y, salt)`), so a maze always looks the same and there is still no `Math.random()` anywhere | Proposed |
| TH8 | Enemy movement on screen | Enemies jump from cell to cell. Their facing is guessed by matching each enemy to the one previous enemy exactly one step away (`facingOf`), else they face down. Smooth enemy movement needs enemy ids in the state DTO (a DTO change, MB8); deferred | Proposed (ids: section 7) |
| TH9 | Hero movement on screen | A one-cell step is animated (2D 170 ms, 3D 220 ms) and turns the hero. Any other change of cell (loophole, back to the entrance, restart) is shown at once. With "reduced motion" set in the browser: no animation, no flicker | Proposed |
| TH10 | Assets | `client/public/assets/themes/shared/` (explorer) and `client/public/assets/themes/<theme>/`. Sprite sheets: 5 columns × 4 rows of 128 px frames, rows down, left, right, up, re-cut from the originals with `tools/recut_sheets.py`. Models: static GLB, no animations, 2–5 k triangles; normals are computed on load (the files have none). **Licence and source links of every asset must be recorded before submission** | Proposed (licences: section 7) |
| TH11 | The Sunken Alexandria | The hero is the diver and swims (swim motion, bubbles). Underwater look over the whole view: blue tint, light rays, drifting particles, algae and coral. Same mazes, same rules | Proposed (to build) |
| TH12 | The Lighthouse of Pharos | No tower inside the maze. Coastal-fortress details (limestone, lanterns, arches, sea beyond the walls) show where we are; the lighthouse itself appears in the final victory scene | Proposed (to build) |
| TH13 | Intro | A short code-animated scene: the donkey falls through the ground into the catacombs. Plays on the first visit only, can be skipped, has a replay button. With reduced motion: a still picture | Proposed (to build) |
| TH14 | Wells and loopholes per theme | Catacombs: stone-rimmed shaft, collapsed glowing gap. Library: collapsed floor, hidden bookcase door. Sunken: dark trench, whirlpool current. Lighthouse: open trapdoor, glowing archway | Proposed |
| TH15 | Hearts | The HUD shows one heart per life, up to 5 (the cap), not a fixed three | Proposed |
| TH16 | Where the drawing code lives | `render/` has no Angular code. `scene.ts` (pure: state → scene), `hero-motion.ts`, `enemy-facing.ts`, `chase-controls.ts`, `board-renderer.ts` (interface + factory), `canvas2d/`, `view3d/`. `MazeViewComponent` only picks and feeds a renderer. Patterns: **Strategy** (`BoardRenderer`: 2D and 3D interchangeable; `TilePainter` per theme), **Factory** (`createBoardRenderer`, `painterFor`). Client-side only; the server's pattern table (section 6) is unchanged | Proposed |
| TH17 | Controls in the 3D view | Relative to where the camera looks (the heading): ↑/W forward, ↓/S back, ←/A and →/D turn a quarter turn in place. The client turns forward/back into `UP`/`DOWN`/`LEFT`/`RIGHT` before sending, so `MoveRequest` and the server are unchanged, and the server still accepts or rejects every move (D8). A turn changes the view only: no request, no game turn used. The heading lives in `HeadingService` (view state, never sent); a new game or a restart starts facing the first open neighbour of the entrance. In 2D the keys stay map directions (S4). The HUD compass should turn by the heading in 3D so "up" means "ahead" (`HeadingService.degrees()`) | Proposed |

| Theme | Enemy | Gem | Hero |
|---|---|---|---|
| The Forgotten Catacombs | Mummy | Green emerald | Explorer with a lantern |
| The Lost Library | Library Guardian (armoured) | Blue glowing stone | Explorer with a lantern |
| The Sunken Alexandria | Siren | White pearl | Diver (swims) |
| The Lighthouse of Pharos | Ghost (translucent, not cartoonish) | Green-blue crystal | Explorer with a lantern |

### Game modes

| # | Question | Decision | Status |
|---|----------|----------|--------|
| NM1 | "Choose a maze" mode | The player picks a theme first, then the level and the options that already exist (name, maze, seed). One ordinary game | Proposed |
| ST1 | Story mode chapters | 1 Catacombs, EASY; 2 Library, MEDIUM; 3 Sunken Alexandria, MEDIUM; 4 Lighthouse, HARD. MEDIUM twice is on purpose | Proposed |
| ST2 | Who runs the story | The client, by starting one ordinary game per chapter (`POST /games`). It moves to the next chapter only after the server reports `WON`. Choosing the next chapter is flow, not a rule, so D8 holds; the server needs no change | Proposed |
| ST3 | Lives between chapters | Not carried over: each chapter starts with 3 lives, as every game does (no domain change) | Proposed |
| ST4 | Losing a chapter | Only that chapter is replayed (`POST /games/{id}/restart`, same seed, R9) | Proposed |
| ST5 | Story score | The sum of the four chapters' scores, plus a per-chapter breakdown on the victory page. The client adds up the `ScoreDto`s the server sent; it computes no score itself | Proposed |
| ST6 | Between chapters | Escaping a chapter leads into the entrance of the next one (short transition scene). The last escape shows the victory page with the lighthouse (TH12) | Proposed |
| ST7 | Which maze each chapter uses | Not decided: we ship two mazes today. Options: four new mazes (one per chapter), or the two existing ones twice. Mazes stay theme-free either way (TH1) | **Open** |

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
| A | `GameRegistry`, `GameRepository`, `LiveGame`, `HudProjector`, `EventDtoMapper`, `TurnEventLog` | `GameStore`, `HudComponent` |
| B | `CellVisibility`, `VisibilityPolicy`, `ExplorationTracker`, `GameSessionBuilder`, `MazeCatalog` / `InMemoryMazeCatalog`, `GameStateAssembler`, response DTO records | `MazeBoardComponent`, `board-cells.ts`, `models.ts`, gem-pickup sequence diagram; since 9 Dec: themes, `render/`, `MazeViewComponent`, `ViewToggleComponent`, `ViewSettingsService` (section 4j) |
| C | `IllegalMoveException`, `GameFinishedException`, `GameNotFoundException`, `GameFacade` / `GameFacadeImpl`, `GameConfig`, `GameSettings` | `GameApiService`, `errorInterceptor`, dev proxy |
| D | `LevelDefinition` + three levels, `LevelRegistry`, `GameController`, `GlobalExceptionHandler`, request DTOs, `ErrorDto` | `styles.css` theme, `StartScreenComponent`, `GamePageComponent`, `ErrorService` |

Team, fill in or correct this table; the report needs a contribution statement (spec 6.5).

---

## 6. Pattern plan (built in week 2, owners named now)

| Pattern | Class | Owner | What change does it make cheap? | Built as (review) |
|---------|-------|-------|---------------------------------|-------------------|
| Strategy | `EnemyMovementStrategy` + `RandomWalkStrategy`, `GreedyChaseStrategy`, `ShortestPathChaseStrategy` | D | Adding a fourth level is a new class and a registration | As planned. A new level is one `@Component` class implementing `LevelDefinition`; `LevelRegistry` and the start screen pick it up |
| Observer | event bus, `HudProjector` | A | A new observer (minimap, log) needs no engine change | `EventBus` (subject, behind `EventPublisher`); observers `HudProjector`, `TurnEventLog`, `ExplorationTracker`, subscribed in `GameFacadeImpl.createGame`. Client side: `GameStore.events$` |
| Singleton | `GameRegistry` | A | One controlled instance of live sessions and the maze catalogue. Must be able to explain how it differs from Spring's singleton **scope** | Holder idiom, private constructor, `ConcurrentHashMap`. Holds **live games only**; the maze catalogue is a Spring bean from `GameConfig`. Proposed: say so in the report (the spec's example puts the catalogue there too), or move the catalogue in |
| Facade | `GameFacade` | C | REST controllers stay thin and talk only to the facade | As planned (`GameFacadeImpl`); also client side `GameApiService` (K2) |
| Factory | enemy, gem and tile creation | D | A new enemy or tile type is created in one place | `LevelDefinition.newStrategy()` (Factory Method) and `EnemyFactory`. There is no gem or tile factory: gems are `Position`s, tiles are `CellType`s |
| Builder | `Maze` / `GameSession` builder | B | Many optional parts (size, seed, gem rate, enemy count) without huge constructors | `GameSessionBuilder` only (gem rate stays in `GemSpawner`, B3) |
| Adapter | second maze format (plain-text grid) to `MazeSource` | B | A new maze format needs no change to the loader | Only one maze format exists, so the "second format" adapter was not built. Honest adapters in the code: `EventDtoMapper` (events → `EventDto`), `GameStateAssembler` (session → `GameStateDto`), `HudProjector` (events → `HudDto`, the spec's own example); `TextMazeLoader implements MazeSource`. Proposed: name these in the report |

Client-side, optional (section 4j, TH16): Strategy (`BoardRenderer`, `TilePainter`) and Factory (`createBoardRenderer`, `painterFor`) for the themes and views. They earn no points in the table above but answer "what change is cheap?": a new theme or a new view touches no existing renderer.

---

## 7. Open items

| Item | Owner | Decide by |
|------|-------|-----------|
| M5: where the enemy-walkable region check lives (loader or separate step). A proposal is under M5 | D with B | next check-in |
| S5 vs `GameStore.move`: delete the store's guard, or change S5 and the README | D with A | next check-in |
| S9: one move in flight at a time | A | next check-in |
| A4: order of `GET /levels` (add `@Order` to the level classes) | D | next check-in |
| C5: raise `jacoco.minimum` to 0.80 for submission (spec 5) | C | before the final build |
| Singleton row: catalogue inside `GameRegistry` or explained in the report | A | before the report |
| Confirm every row marked Proposed, including all of section 4j and the changed V1 | team | next check-in |
| ST7: which maze each story chapter uses (new mazes or the existing two) | B with team | before story mode is built |
| TH10: licence and source link for every character, sprite sheet and model; credit them in the README | B | before submission |
| TH8: add enemy ids to the state DTO for smooth enemy movement (a DTO change, MB8), or keep jumping | B with D | after the four themes |
| MB6: a legend for the new maze view, or drop MB6 | B | with the restyled game page |
| `ARCHITECTURE.md`: describe `render/`, the themes and story mode once merged | B | after the merge |
| TH17: game page reads keys and the arrow pad through `HeadingService.fromKey` in 3D; HUD compass turns by the heading in 3D | D (game page), A (HUD) with B | with the merge |

---

## 8. Assumptions for the README

These decisions are copied into the README as required by the spec ("state your decision in the README and be ready to justify it"): fog-of-war yes, compass straight-line, restart replays the same seed, enemies per level, and the rule for every edge case above.
Also copy M2 (the reachability rule) and M4 (parsing strictness) in maze format.
Once agreed, also copy R16 to R18 (gem under an enemy, spawn distance, enemy-free cells), D9 (compass convention), A6 (HUD is a second call), A7 (games live in memory only) and A8 (how elapsed time is measured).
Once agreed, also copy V1 (round vision area), TH1 (themes are skins only), ST2 to ST5 (how story mode works and is scored) and the asset credits (TH10).
