# DECISIONS.md: The Labyrinth of Alexandria

Where the spec is silent, we decide. Every decision is recorded here so the code, the tests, the README and the Q&A all agree.

**Rule:** nobody changes a decision without telling the team. If a decision changes, update this file in the same pull request as the code.

Status values: **Agreed** (team accepted), **Open** (needs an owner and a date).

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

### Enemy walkability (single source of truth)

All enemy movement and placement goes through one method, `Maze.isEnemyWalkable(position)`. It returns true only for FLOOR cells, so it is false for WALL, WELL, LOOPHOLE, ENTRANCE, EXIT and off-grid cells. All three strategies, the spawner and the maze validator use it. If the client changes the rule, only this method changes.

(The hero is different: the hero **can** step on WELL and LOOPHOLE cells, because that triggers the life loss and the teleport.)

### Stuck enemies

A dead end with walls, a well and a loophole around it leaves an enemy with zero legal moves. We handle it in three ways:

1. **Maze design:** do not put wells or loopholes in one-cell-wide corridors or dead ends. Place them in open rooms.
2. **Validator:** after loading a maze, check the enemy-walkable region with the shared `PathFinder`. Reject a maze whose enemy-walkable region is too small or disconnected from the area around the entrance.
3. **Spawn rule:** an enemy only spawns on a cell that has at least one legal neighbour and is connected, through enemy-walkable cells, to the area around the entrance. If no valid spawn cell exists, fail with a clear exception.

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

---

## 3b. Events and gems

| # | Question | Decision | Status |
|---|----------|----------|--------|
| E1 | Event types | `HeroMoved`, `LifeLost`, `GemCollected`, `TeleportedThroughLoophole`, `GameEnded`. `DomainEvent` is sealed, so a `switch` over events is checked by the compiler | Agreed |
| E2 | Event fields | `HeroMoved(turn, from, to)`, `LifeLost(turn, livesRemaining)`, `GemCollected(turn, position, livesAfter)`, `TeleportedThroughLoophole(turn, from, to)`, `GameEnded(turn, outcome)`. Turn is counted from 1 | Agreed |
| E3 | Observers | One `EventBus` per game session. Notified in subscription order. A throwing observer is logged and the others still get the event. Observers return quickly and never call back into the engine | Agreed |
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

---

## 4b. Maze format (owner: B)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| M1 | y-axis | `y = 0` is the top row and `x = 0` the left column. `UP` means `y - 1` | Agreed |
| M2 | Reachability rule | Spec 2.1 asks that every exit be reachable from the entrance through non-wall cells, and says a graph search is enough. We read "reachable" as the hero's real moves: he walks over floor, entrance and exit cells and jumps through loopholes, so every cell he occupies is a non-wall cell. Wells block, because stepping on one returns him to the entrance. Every accepted maze is winnable, and a maze solvable only through a loophole is accepted | Agreed |
| M3 | File format | Plain-text grid, see `docs/maze-format.md`. Shipped mazes are `server/src/main/resources/mazes/<id>.txt`; the id is the file name without `.txt` | Agreed |
| M4 | Parsing strictness | No blank lines, no trailing spaces, no comments. One final newline (and Windows line endings) is allowed. Border walls are customary but not required | Agreed |
| M5 | Enemy-walkable region check (see "Stuck enemies" in section 2) | Does it live in `TextMazeLoader` or in a separate validation step? Enemies cannot use loopholes, so it is a different rule from M2 | **Open** |

---

## 4c. Building a game, fog and the game-state DTO (owner: B)

Paste this section into `DECISIONS.md` in the same pull request as the code.

| # | Question | Decision | Status |
|---|----------|----------|--------|
| V1 | Shape of the vision area | A circle around the hero, measured between cell centres: a cell is visible when dx² + dy² <= radius² (default radius 3, which gives 29 cells). Walls do not block sight | Agreed |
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

---

## 4e. Client theme (owner: D)

The whole client looks like one place: **ancient Alexandria at night**. The palette lives in one file, `client/src/styles.css`, as CSS variables. No component writes a raw colour.

| # | Question | Decision | Status |
|---|----------|----------|--------|
| U1 | Theme | Night over the harbour of Alexandria: deep lapis-blue background, limestone panels, gold titles, papyrus text, Pharos-fire orange for the compass | Open (D proposes; team to confirm) |
| U2 | Where colours live | Only in `:root` of `styles.css`. Components use `var(--name)`. A missing colour is added there, in the same pull request | Open |
| U3 | Board and HUD colours | Already defined for B and A: `--cell-floor`, `--cell-wall`, `--cell-well`, `--cell-loophole`, `--cell-entrance`, `--cell-exit`, `--cell-fog`, `--hero`, `--enemy`, `--gem`, `--heart`, `--heart-empty`, `--pharos` | Open |
| U4 | Shared classes | `.panel` (stone container), `.status-message`, `.error-banner`, `.error-message`, `.field-error`. Plain `input`, `select` and `button` are already styled | Open |
| U5 | Fonts | System serif stack (Palatino / Georgia), no web fonts, so the game works offline and loads instantly | Open |
| U6 | Accessibility | Light text on dark surfaces; a gold focus ring on every control (the game is played with the keyboard); animation is switched off for users who ask for reduced motion | Open |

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

---

## 4h. Client–server connection (owner: C)

| # | Question | Decision | Status |
|---|----------|----------|--------|
| K1 | How the browser reaches the API in development | The Angular dev server proxies `/api` to Spring on port 8080 (`client/proxy.conf.json`). The browser only ever talks to `localhost:4200`, so it is one origin and the server needs **no CORS configuration**. If the client is ever deployed separately from the server, CORS must be added then | Agreed |
| K2 | Who talks HTTP | Only `GameApiService` uses `HttpClient`, with one method per endpoint. It is the client's single door, as `GameFacade` is the server's | Agreed |
| K3 | Where HTTP errors are handled | In one place: `errorInterceptor`. If the error body is an `ErrorDto`, its `message` goes to `ErrorService` (see S6). Otherwise (server down, proxy error) a fixed text says the server is not reachable. The error is then passed on, so the caller never treats a failed call as a success | Agreed |
| K4 | Building the client before the server was ready | `FakeGameApiService` answers with the fixtures in `testing/fixtures.ts` and is swapped in by dependency injection in `app.config.ts`. Removed on day 5, when the client switched to the real server. Tests still use it | Agreed |

---

## 5. Roles (week 1)

| Member | Area |
|--------|------|
| A | Foundation (Spring Boot, JaCoCo, Javadoc, README), events and observers, `RandomSource` and gem spawner, use-case diagram |
| B | Maze model (`Position`, `Direction`, `CellType`, `Cell`, `Maze`, `Hero`), `MazeSource`, loader, validation, loophole pairing |
| C | Turn engine (`GameSession`, `TurnEngine.playTurn`), all rules, class and state diagrams |
| D | `Enemy`, `EnemyMovementStrategy` and the three strategies, `PathFinder`, enemy placement, pattern table |

Roles rotate in week 2 so nobody stays in one lane.

---

## 6. Pattern plan (built in week 2, owners named now)

| Pattern | Class | Owner | What change does it make cheap? |
|---------|-------|-------|---------------------------------|
| Strategy | `EnemyMovementStrategy` + `RandomWalkStrategy`, `GreedyChaseStrategy`, `ShortestPathChaseStrategy` | D | Adding a fourth level is a new class and a registration |
| Observer | event bus, `HudProjector` | A | A new observer (minimap, log) needs no engine change |
| Singleton | `GameRegistry` | A | One controlled instance of live sessions and the maze catalogue. Must be able to explain how it differs from Spring's singleton **scope** |
| Facade | `GameFacade` | C | REST controllers stay thin and talk only to the facade |
| Factory | enemy, gem and tile creation | D | A new enemy or tile type is created in one place |
| Builder | `Maze` / `GameSession` builder | B | Many optional parts (size, seed, gem rate, enemy count) without huge constructors |
| Adapter | second maze format (plain-text grid) to `MazeSource` | B | A new maze format needs no change to the loader |

---

## 7. Open items

| Item | Owner | Decide by |
|------|-------|-----------|
| M5: where the enemy-walkable region check lives (loader or separate step) | D with B | next check-in |
---

## 8. Assumptions for the README

These decisions are copied into the README as required by the spec ("state your decision in the README and be ready to justify it"): fog-of-war yes, compass straight-line, restart replays the same seed, enemies per level, and the rule for every edge case above.
Also copy M2 (the reachability rule) and M4 (parsing strictness) in maze format.
