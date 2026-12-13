# The Labyrinth of Alexandria

CSE 223 Programming II project: a turn-based maze-escape game with a Spring Boot REST server and an Angular client.

An explorer climbs down into the catacombs of Kom El-Shoqafa with a lantern and three lives. Guardians patrol the galleries, wells swallow the careless, loopholes hurl the explorer to another part of the maze, gems buy an extra life, and a brass compass points to the way out.

## Requirements

- JDK 25 (the Maven wrapper downloads Maven itself)
- Node.js 22.22+, 24.15+ or 26+, with npm

## Build and run (three commands)

```bash
cd server && ./mvnw spring-boot:run       # 1. server on http://localhost:8080   (Windows: .\mvnw.cmd spring-boot:run)
cd client && npm install                  # 2. in a second terminal: client dependencies (first time only)
npx ng serve                              # 3. client on http://localhost:4200
```

Open **http://localhost:4200**, not 8080. The Angular dev server forwards every `/api` request to Spring on 8080 (`client/proxy.conf.json`), so start the server first.

If `npx ng ...` fails with *"Cannot find native binding"* (an npm bug with optional dependencies), delete `client/node_modules` and `client/package-lock.json` and run `npm install` again.

### Tests, coverage and Javadoc

| What | Command | Output |
|---|---|---|
| Server tests + coverage check (fails below 80 % lines) | `cd server && ./mvnw verify` | `server/target/site/jacoco/index.html` |
| Server Javadoc | `cd server && ./mvnw javadoc:javadoc` | `server/target/reports/apidocs/index.html` |
| Client tests (Vitest) | `cd client && npx ng test --watch=false` | console |
| API walk-through with curl | `bash docs/api.sh` (server running) | console |

Server line coverage is **99.6 %**. The CI workflow (`.github/workflows/ci.yml`) runs `./mvnw verify` on every pull request.

## How to play

1. **Start page (`/`).** On opening the site a "Start intro" screen offers the story's opening; skip it with Escape. Then pick a mode:
   - **Story:** four chapters in a row, from the catacombs (Easy) through the library and the sunken city (Medium) to the lighthouse (Hard). Escaping a chapter leads into the next; losing one replays it. The last escape shows the whole story's score.
   - **Choose a maze (`/play`):** one game with your own maze, level (Easy, Medium, Hard), optional seed, theme and view.
2. **Game page (`/game/:id`).**
   - **2D view:** arrow keys or W/A/S/D move up, down, left, right on the map.
   - **3D view:** ↑/W forward, ↓/S back, ←/A and →/D turn on the spot (a turn uses no game turn).
   - The on-screen arrow pad does the same as the keys.
   - **Escape** opens the pause menu: Resume, Restart (same maze, level and seed) or Main menu (a story stays under way; "Continue" on the start page picks it up).
   - **Full screen** button above the maze; Escape leaves full screen and pauses.
   - The **HUD** lies over the maze: hearts (lives), level, turn and position, gems collected, and the compass pointing to the nearest exit.
   - When the server reports the game won or lost, the end panel shows the score: gems, lives left, turns and time.
3. **Themes** (catacombs, library, sunken city, lighthouse) and the **2D/3D** view change only how the game looks. Story mode also hides a few secrets and six achievements, kept in the browser.

## Architecture

```
Angular SPA (client/)                     Spring Boot (server/)
 components (view)                          api        @RestController, @ExceptionHandler, DTOs
   ↓ read signals                             ↓ calls only
 GameStore (model, signals + events$)       facade     GameFacade: the single entry point
   ↓ only door to HTTP                        ↓
 GameApiService ── /api (JSON) ──────────→  domain     model, creation, strategy, events, engine, pathfinding, random
                                            adapter    maze format → MazeSource, events → HUD/DTOs
                                            repository GameRegistry (in-memory games)
                                            config     Spring wiring, game settings
```

- **Three layers on the server:** presentation (`api`) → service (`facade`) → `domain`. The domain imports nothing from `org.springframework.web` and is played and tested with no server running.
- **No game rule in TypeScript.** The client sends a direction and draws the state and events the server answers. It never decides that a move is legal, that a life was lost or that the game ended.
- **The HUD is fed by events:** the engine publishes domain events on a per-game `EventBus`; `HudProjector` is a registered observer that builds the `HudDto`. The engine holds no reference to anything that draws.
- **Client structure:** `GameApiService` is the only class that uses `HttpClient`; `GameStore` holds the game; the pages (`home`, `choose-maze`, `game-page`, `story`) reach it through the `GamePort` adapter; `render/` holds the 2D (canvas) and 3D (Three.js, loaded only when chosen) renderers with no Angular code.

## Design patterns

| Pattern | Classes | What change it makes cheap |
|---|---|---|
| Strategy | `EnemyMovementStrategy` with `RandomWalkStrategy` (Easy), `GreedyChaseStrategy` (Medium), `ShortestPathChaseStrategy` (Hard); chosen through `LevelDefinition` | A fourth level is one new `@Component` class implementing `LevelDefinition`; `LevelRegistry` and the level list pick it up, no existing class changes |
| Observer | `EventBus` (subject, behind `EventPublisher`); observers `HudProjector`, `TurnEventLog`, `ExplorationTracker` | A new observer (minimap, achievements) needs no engine change |
| Singleton | `GameRegistry` (private constructor, holder idiom, `ConcurrentHashMap`) | One controlled store of live games, thread-safe, independent of Spring's singleton scope |
| Facade | `GameFacade` / `GameFacadeImpl` | Controllers stay thin and know nothing of the engine, maze, strategies, spawner or event bus |
| Factory Method | `LevelDefinition.newStrategy()`, `EnemyFactory` | Creating enemies for a level happens in one place |
| Builder | `GameSessionBuilder` | A session from many optional parts (seed, random source, enemy count) without a huge constructor |
| Adapter | `TextMazeLoader` (text file → `MazeSource`), `HudProjector` (events → `HudDto`), `EventDtoMapper` (events → `EventDto`) | A new maze format or a new API shape touches only its adapter |
| DTO/Assembler (optional) | `GameStateAssembler` → `GameStateDto` and the `api.dto` records | The JSON shape and the fog change without touching the domain |

Client side, beyond the required set: Strategy (`BoardRenderer`, `TilePainter`, `ThemeKit3D`) and Factory (`createBoardRenderer`, `painterFor`, `kitFor`) for views and themes, and Adapter (`GamePort`) between the pages and the store. Details and owners: `DECISIONS.md`, section 6.

## Assumptions and decisions

Where the spec is silent we decided as below. The full list, with the reason for each, is in `DECISIONS.md` (the row ids are given in brackets).

**Rules**
- **Restart** replays the same maze, level and seed, under the same game id (R9, C1).
- **Enemies per level:** Easy 2, Medium 3, Hard 4 (D4). Medium senses the hero within 5 cells (`labyrinth.medium-sensing-radius`).
- **Enemies** stand only on FLOOR cells: never on walls, wells, loopholes, the entrance or exits (R6, R7). They start at least 6 steps (Manhattan) from the entrance (R17), move in a fixed order (R2), stay put when blocked or with no legal move (R1, R8, R11), and never collect gems (R5).
- **Collisions:** hero and enemy swapping places counts as contact (R4). At most one life is lost per turn (R13). Being sent back to an entrance costs no extra life (R3).
- **Hero on a gem an enemy stands on:** the gem is collected first, then the contact costs a life (R16).
- **Safe cells:** because enemies stand only on FLOOR, the hero cannot be caught on the entrance or on a loophole just arrived at (R18).
- **Gems:** chance 0.15 per turn, at most 3 on the board, only on free FLOOR cells (G1). A gem at 5 lives is collected but adds no life (R12).
- **Illegal move** (wall or off the grid): rejected with 400, no turn used, no event (R15). A finished game accepts no move (409). Once the game ends, enemies stop and no gem spawns (R14).
- **Randomness:** one seeded `RandomSource` per game (`java.util.Random`), no `Math.random()` anywhere, so a seed replays identically (D5). Without a seed the server uses `System.nanoTime()` (C3).

**Fog of war and the HUD**
- **Fog of war:** yes. The server decides visibility: a circle of radius 3 around the hero (`dx² + dy² ≤ 9`, 29 cells; walls do not block sight; `labyrinth.vision-radius`). Cells are `VISIBLE`, `EXPLORED` (layout only) or `HIDDEN`; enemies and gems are sent only on visible cells (F1 to F7, V1).
- **Compass:** a straight-line bearing to the nearest exit by straight-line distance (D2, D3). Degrees with 0 = east and 90 = north, plus one of 8 names; on an exit the bearing is null (D9). It ignores fog.
- **HUD delivery:** the move response carries the state and the turn's events; the client then asks `GET /games/{id}/hud`, built by the `HudProjector` observer (A6).

**Mazes**
- Shipped: `entrance-hall` (16×12), `kom-el-shoqafa` (24×16), `portus-magnus` (19×13), `qaitbay-fortress` (21×13), in `server/src/main/resources/mazes/`. The id is the `mazeId`.
- Plain-text format: `docs/maze-format.md`. `y = 0` is the top row (M1). Parsing is strict: no blank lines, comments or trailing spaces (M4).
- **Reachability:** every exit must be reachable by the hero's real moves (walking, and jumping through loopholes; wells block). A maze that breaks this is rejected at start-up (M2).

**Games and score**
- Games live **in memory** until `DELETE` or a server restart (A7).
- **Elapsed time** is the server's wall-clock time from the start (or restart) to the turn that ended the game, in whole seconds (A8). Pausing in the client does not stop it.

**Client**
- Once the server has reported WON or LOST, the client sends no more moves (S5, change proposed).
- **Themes and views** are skins only: any theme on any maze, in 2D or 3D; the server knows nothing of them (TH1).
- **Story mode** is run by the client, one ordinary game per chapter (Easy, Medium, Medium, Hard), moving on only after the server reports WON. Lives are not carried over; a lost chapter is restarted; the story score is the sum of the scores the server sent (ST1 to ST5). Chapters 1 to 4 play Entrance Hall, Kom El-Shoqafa, Portus Magnus and Qaitbay Fortress (ST7).

## API documentation

Base URL `http://localhost:8080/api`. Each endpoint calls one `GameFacade` method. `docs/api.sh` plays a short game with curl.

| Method and path | Body | Response | Success | Errors |
|---|---|---|---|---|
| `GET /mazes` | none | list of `{id,name,width,height}` | 200 | |
| `GET /levels` | none | level ids, easiest first: `["EASY","MEDIUM","HARD"]` | 200 | |
| `POST /games` | `{"playerName","mazeId","level","seed"?}` | game state, `Location: /api/games/{id}` | 201 | 400 missing field, unknown maze or level |
| `GET /games/{id}` | none | game state | 200 | 404 |
| `POST /games/{id}/moves` | `{"direction":"UP\|DOWN\|LEFT\|RIGHT"}` | `{state, events}` | 200 | 400 wall or bad direction, 404, 409 game finished |
| `GET /games/{id}/hud` | none | HUD: `lives`, `position`, `turn`, `gemsCollected`, `level`, `bearing`, `bearingDegrees`, `status` | 200 | 404 |
| `POST /games/{id}/restart` | none | game state (same id and seed) | 200 | 404 |
| `DELETE /games/{id}` | none | empty | 204 | 404 |

- **Game state:** `gameId`, `playerName`, `mazeId`, `level`, `width`, `height`, `cells` (one per position, row-major; type null when hidden), `hero`, `lives`, `turn`, `gemsCollected`, `enemies` and `gems` (visible cells only), `status` (`RUNNING`, `WON`, `LOST`) and `score` (`gemsCollected`, `turns`, `livesRemaining`, `elapsedSeconds`; null while running).
- **Event:** `{type, turn, details}`, where `type` is `HeroMoved`, `LifeLost`, `GemCollected`, `TeleportedThroughLoophole` or `GameEnded` (E5).
- **Error body:** `{"timestamp","status","error","message","path"}`, never a stack trace. Unexpected errors are 500 with a fixed message (A5).

## Project layout

| Folder | Contents |
|---|---|
| `server/` | Spring Boot project (source, tests, Maven build) |
| `client/` | Angular project |
| `docs/uml/` | Use-case, class and sequence diagrams (PNG + editable source: `.drawio`, Mermaid in `.md`), "play one turn" scenario |
| `docs/javadoc/` | Generated Javadoc |
| `docs/coverage/` | JaCoCo HTML coverage report |
| `docs/maze-format.md` | The maze file format |
| `docs/ARCHITECTURE.md` | Packages, class responsibilities, turn sequence and known issues |
| `DECISIONS.md` | Every decision where the spec is silent, with its status |

## Asset credits

The character sprite sheets and 3D models are in `client/public/assets/themes/`. The fonts Cinzel and IM Fell English are bundled from npm (`@fontsource`, SIL Open Font Licence).

TODO (before submission, `DECISIONS.md` TH10): the source and licence of every character sheet and model.

## Team

| Member | Server | Client | Documentation and UML |
|---|---|---|---|
| Abdallah Ahmed Elsherbiny | Game session and turn engine, facade implementation, levels endpoint, enemy reset after a lost life | First start screen, game page and end screen, keyboard input, error popup, secrets and achievements, pause menu, full screen | README and decision record updates |
| Basmala Mohamed | Project skeleton, coverage and CI, randomness, event bus and events, gem spawner, HUD projector, compass, event log, DTOs, registry and repository, the first two mazes | Angular project, typed models, API service, game store, HUD component | Use-case diagram, turn scenario, class diagrams, four sequence diagrams, README, decision record |
| Mohamed Mahmoud | Path finding, the three strategies, enemy placement, visibility and exploration, maze catalogue, session builder, state assembler | First maze board, intro film | Gem pick-up sequence diagram, board decisions |
| Sara Elsharaky | Maze model, maze loader, level definitions, enemy factory, controller, exception handler, round vision area | Error interceptor, API tests, themes, 2D and 3D renderers, HUD overlay, start page, story mode, end panel | Maze format, decision record |

All four members are responsible for the whole design.

## Repo

[Link to the repository](https://github.com/AAElsherbiny/Prog2-The-Labyrinth-of-Alexandria)

## Video

[Link to the presentation video](https://drive.google.com/drive/folders/1LAp5vl8itgXC2_gSCHfbLPegQPj1GAj6?usp=sharing)
