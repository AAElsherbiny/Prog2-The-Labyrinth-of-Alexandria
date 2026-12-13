# ARCHITECTURE.md: The Labyrinth of Alexandria (CSE 223)
 
Describes the code as of 13 December 2026. `DECISIONS.md` is authoritative for rules; where the code differs, see section 11.

**Headline:** the game is complete. The Spring Boot server exposes 8 endpoints; the Angular 21 client has a start page, a "choose a maze" page, a game page (2D and 3D views, four themes, fog drawn from the server's data), a HUD, an end panel, a story mode, secrets and achievements. What remains is listed in section 10.

Stack: Java 25, Spring Boot 4.1, Maven wrapper, JaCoCo (`jacoco.minimum` 0.80). Angular 21 (standalone components, signals, new control flow), Vitest, Three.js for the 3D view. Base package `com.alexu.cse223.labyrinth`.

**Last checked**
- Server: `./mvnw verify` passes, 333 tests, 99.6 % line coverage. `./mvnw javadoc:javadoc` has no errors or warnings.
- Client: `ng test` passes, 233 tests in 36 spec files.

---

## 1. System overview
 
```
Browser (localhost:4200)                          Spring Boot (localhost:8080)
  Home   ChooseMaze   GamePage                     api: GameController, GlobalExceptionHandler
    |        |          |-- MazeView (2D / 3D)            | only calls
    |        |          |-- Hud, FinishPanel       facade: GameFacade(Impl)
    |-- GamePort adapter                                  | builds / plays
             |                        /api/*        domain: engine, model, events, strategy,
      GameStore (signals, events$)   (dev proxy)            creation, pathfinding, random
             |                       ----------->   adapter: DTO assembly, HudProjector,
      GameApiService (HttpClient)                             maze loading
             |-- errorInterceptor -> ErrorService   repository: GameRegistry (Singleton)
```
 
Server dependency direction: `api` → `facade` → `domain`; `adapter` and `repository` sit beside the domain (DECISIONS D11). The domain imports nothing from `org.springframework.web` (it does use `@Component`, D10).
 
---
 
## 2. Server packages and class responsibilities
 
### `domain.model` (terrain and hero)
| Class | Responsibility |
|---|---|
| `CellType` | enum WALL, FLOOR, ENTRANCE, EXIT, WELL, LOOPHOLE |
| `Direction` | enum UP(0,-1) DOWN(0,1) LEFT(-1,0) RIGHT(1,0); y grows downward |
| `Position` | record `(x,y)`; `move(Direction)`, `manhattanDistance(Position)` |
| `Maze` | Immutable grid + loophole pairs. `isWalkable` (hero: not WALL), `isEnemyWalkable` (FLOOR only), `entrance()`, `exits()`, `loopholePartner(p)`, `positionsOf(type)` (row-major), `cellAt(p)` (throws if outside) |
| `Hero` | Mutable position and lives. `START_LIVES=3`, `MAX_LIVES=5`; `loseLife()`, `gainLife()` returns false at the cap. |
| `GameOutcome` | WON, LOST (null outcome = running) |
| `CellVisibility` | VISIBLE, EXPLORED, HIDDEN |
 
### `domain.engine`
| Class | Responsibility |
|---|---|
| `TurnEngine` | `playTurn`: the whole turn and all rules. Collects events in a list, publishes them after the turn |
| `GameSession` | State of one game: id, maze, hero, enemies, gems (`Set<Position>`), explored set, `RandomSource`, seed, level id, turn count, gems collected, outcome, start/end `Instant`. `setOutcome` only works once |
| `GemSpawner` | `trySpawn`: max-gems check, probability draw, free FLOOR cell draw |
| `EnemyPlacer` | Distinct enemy start cells: FLOOR, ≥ min Manhattan distance from entrance, has an enemy-walkable neighbour, enemy-connected to the entrance |
| `VisibilityPolicy` | Fog: square of radius r around the hero = VISIBLE; else EXPLORED if in the explored set; else HIDDEN |
| `ExplorationTracker` | `GameObserver` that fills the explored set from `HeroMoved`, `TeleportedThroughLoophole`, `LifeLost` |
| `IllegalMoveException` | extends `IllegalArgumentException`; wall or off-grid (400) |
| `GameFinishedException` | extends `IllegalStateException`; move on a finished game (409) |
 
### `domain.events`
`DomainEvent` (sealed), five event records, `GameObserver`, `EventPublisher`, `EventBus` (section 4).
 
### `domain.strategy`
| Class | Responsibility |
|---|---|
| `EnemyMovementStrategy` | Strategy interface: `Position nextPosition(MoveContext)` |
| `RandomWalkStrategy` | EASY. Uniform choice among legal moves (one draw if any) |
| `GreedyChaseStrategy` | MEDIUM. Within sensing radius (Manhattan): first legal step in Direction order that strictly reduces distance (no draw); otherwise the fallback (random walk) |
| `ShortestPathChaseStrategy` | HARD. First step of the BFS path to the hero over `canEnter`; stays put if no path (R11) |
| `MoveContext` | record `(enemy, hero, canEnter, random)`; `legalMoves()` in Direction order |
| `Enemy` | Position + strategy; `moveTo` does no checks |
| `LevelDefinition` | `id()`, `enemyCount()`, `newStrategy()` (Factory Method) |
| `EasyLevel` / `MediumLevel` / `HardLevel` | `@Component`s; ids `EASY`/`MEDIUM`/`HARD`; 2/3/4 enemies. Medium reads the sensing radius from `GameSettings`; Hard gets the `PathFinder` |
| `LevelRegistry` | `@Component`; takes `List<LevelDefinition>`; case-insensitive `get`, `ids()`; duplicate id → `IllegalStateException`; unknown → `UnknownLevelException` |
 
### `domain.creation`, `domain.pathfinding`, `domain.random`
| Class | Responsibility |
|---|---|
| `EnemyFactory` | `@Component`; the only place enemies are created (placer positions + `level.newStrategy()`) |
| `GameSessionBuilder` | Builder; required `maze`, `level`; optional `seed`, `gameId`, `randomSource`, `enemyCount`. Not a bean (the facade calls `new`) |
| `PathFinder` / `BfsPathFinder` | Shared BFS; start and goal exempt from the `walkable` predicate; neighbours in Direction order |
| `RandomSource` / `SeededRandomSource` | `nextInt(bound)`, `nextDouble()`; wraps `java.util.Random(seed)` |
 
### `adapter` (domain ↔ API, maze loading)
| Class | Responsibility |
|---|---|
| `GameStateAssembler` | `LiveGame` → `GameStateDto`, applying fog |
| `EventDtoMapper` | `DomainEvent` → `EventDto` (exhaustive `switch`) |
| `HudProjector` | `GameObserver` holding the HUD values, built from events only; `currentHud()` computes the compass |
| `TurnEventLog` | `GameObserver` collecting this turn's events; `drain()` |
| `Compass` | Static: `nearestExit` (straight line, first wins ties), `degrees` (0 = east, 90 = north), `bearing` (8 names, null on the exit) |
| `MazeSource` / `TextMazeLoader` | Parse and validate a text maze (size 8..40, rectangular, legal characters, 1 entrance, ≥ 1 exit, loophole pairs, every exit reachable by walking + loopholes, wells block) |
| `MazeCatalog` / `InMemoryMazeCatalog` | Maze lookup by id; shipped mazes read once at start-up |
| `MazeSummary`, `InvalidMazeException`, `UnknownMazeException` | Value and exception types |
 
### `repository`, `facade`, `config`, `api`
| Class | Responsibility |
|---|---|
| `LiveGame` | record `(mazeId, playerName, session, engine, bus, hud, log)`; `id()` |
| `GameRegistry` | Singleton (holder idiom, private constructor), `ConcurrentHashMap<String, LiveGame>` |
| `GameRepository` / `InMemoryGameRepository` | `@Repository` delegating to `GameRegistry.getInstance()` |
| `GameFacade` / `GameFacadeImpl` | `@Service`; single entry point; builds games and wires each game's bus, observers and engine |
| `GameNotFoundException` | Unknown game id (404) |
| `GameConfig` | `@Configuration`: beans `PathFinder`, `EnemyPlacer`, `MazeCatalog`, `VisibilityPolicy`, `GameStateAssembler`, `EventDtoMapper`; enables `GameSettings` |
| `GameSettings` | `@ConfigurationProperties("labyrinth")` record (no validation) |
| `GameController` | `@RestController @RequestMapping("/api")`, 8 endpoints, one facade call each |
| `GlobalExceptionHandler` | `@RestControllerAdvice`, maps exceptions to `ErrorDto` (section 6) |
| `api.dto.*` | Request/response records (section 6) |
 
Resources: `mazes/entrance-hall.txt` (16×12), `kom-el-shoqafa.txt` (24×16), `portus-magnus.txt` (19×13), `qaitbay-fortress.txt` (21×13), registered in that order by `InMemoryMazeCatalog`; story chapter n plays the n-th maze. Format: `docs/maze-format.md`. Test maze: `src/test/resources/mazes/valid-example.txt`.
 
---
 
## 3. Key server signatures
 
```java
// facade.GameFacade  (GameController calls only this)
GameStateDto start(StartGameRequest request);           // UnknownMazeException, UnknownLevelException
MoveResultDto move(String gameId, Direction direction); // GameNotFoundException, GameFinishedException, IllegalMoveException
GameStateDto get(String gameId);                        // GameNotFoundException
HudDto hud(String gameId);                              // GameNotFoundException
GameStateDto restart(String gameId);                    // GameNotFoundException; same id, maze, level, player, seed
void delete(String gameId);                             // GameNotFoundException
List<MazeSummaryDto> mazes();
List<String> levels();                                  // LevelRegistry.ids()
 
// domain.engine
TurnEngine(EventPublisher eventPublisher, GemSpawner gemSpawner)
void TurnEngine.playTurn(GameSession session, Direction direction)
GameSession(String gameId, Maze maze, Hero hero, List<Enemy> enemies, long seed, String level)
GameSession(String gameId, Maze maze, Hero hero, List<Enemy> enemies, RandomSource rs, long seed, String level)
GemSpawner(double probability, int maxGems)
Optional<Position> GemSpawner.trySpawn(Maze maze, Set<Position> occupied, int gemsOnBoard, RandomSource random)
EnemyPlacer(PathFinder pathFinder, int minDistanceFromEntrance)
List<Position> EnemyPlacer.place(Maze maze, int count, RandomSource random)   // IllegalStateException if too few cells
VisibilityPolicy(int radius); CellVisibility visibilityOf(GameSession s, Position cell)
ExplorationTracker(GameSession session, int radius)   // reveals around the start cell at once
 
// domain.events
interface GameObserver   { void onEvent(DomainEvent event); }
interface EventPublisher { void subscribe(GameObserver o); void unsubscribe(GameObserver o); void publish(DomainEvent e); }
 
// domain.strategy / creation
Position EnemyMovementStrategy.nextPosition(MoveContext context)
String LevelDefinition.id(); int enemyCount(); EnemyMovementStrategy newStrategy()
List<Enemy> EnemyFactory.create(Maze maze, LevelDefinition level, int count, RandomSource random)
new GameSessionBuilder(enemyFactory).maze(m).level(l).seed(s).gameId(id).build()
 
// adapter
interface MazeSource  { Maze load(); }                              // InvalidMazeException
interface MazeCatalog { List<MazeSummary> list(); Maze load(String mazeId); }   // UnknownMazeException
GameStateDto GameStateAssembler.toDto(LiveGame game)
EventDto EventDtoMapper.toDto(DomainEvent event)
HudProjector(Position entrance, List<Position> exits, String level); HudDto currentHud()
List<DomainEvent> TurnEventLog.drain()
 
// repository
interface GameRepository { void save(LiveGame g); Optional<LiveGame> find(String id); void delete(String id); }
static GameRegistry GameRegistry.getInstance();  put / get / remove / size
```
 
### Turn sequence in `playTurn` (R-numbers are DECISIONS.md)
1. Outcome set → `GameFinishedException`. Target not `isWalkable` → `IllegalMoveException`; nothing changes, no event (R15).
2. Turn +1, hero moves, `HeroMoved`.
3. Cell effect: EXIT → WON, `GameEnded`, publish, return (R14). WELL → life lost, hero to entrance, `LifeLost`. LOOPHOLE → hero to partner, `TeleportedThroughLoophole` (partner not re-triggered). Gem on the cell → removed, counted, `gainLife()`, `GemCollected(livesAfter)` (R12).
4. Hero on an enemy's cell (and not already reset this turn) → life lost, reset (R16). Zero lives → LOST, `GameEnded`, publish, return.
5. Enemies move in list order; `canEnter` = `maze.isEnemyWalkable(p)` and no other enemy there (R1, R2, R7). A strategy's answer is re-checked against `canEnter`.
6. Collision re-check (same cell, or swap); life loss unless already reset this turn (R3, R4, R13). Zero lives → LOST.
7. `gemSpawner.trySpawn(occupied = gems + hero + enemies)`, then publish all events.
 
The "swap" branch of step 6 cannot fire in practice: an enemy that stood on the hero's new cell is already caught in step 4.
 
---
 
## 4. Events and observers
 
All events are records implementing sealed `DomainEvent` (`int turn()`, counted from 1), published after the turn, in order (E4), to the game's own `EventBus` (subscription order; an observer that throws is logged and skipped).
 
| Event | Fields | JSON `details` |
|---|---|---|
| `HeroMoved` | `turn, from, to` | `{from:{x,y}, to:{x,y}}` |
| `LifeLost` | `turn, livesRemaining` | `{livesRemaining}` |
| `GemCollected` | `turn, position, livesAfter` | `{position:{x,y}, livesAfter}` |
| `TeleportedThroughLoophole` | `turn, from, to` | `{from, to}` |
| `GameEnded` | `turn, outcome` | `{outcome:"WON"\|"LOST"}` |
 
Observers per game, subscribed in `GameFacadeImpl.createGame` in this order: `HudProjector`, `TurnEventLog`, `ExplorationTracker`. A new observer is one more `bus.subscribe(...)` there; the engine is untouched.
 
Client side, `GameStore.events$` re-emits each turn's `EventDto`s in order; `HudComponent` subscribes and flashes the hearts on `LifeLost`.
 
---
 
## 5. Seeded randomness
 
- One `SeededRandomSource` per game, made by `GameSessionBuilder` from the seed and kept in `GameSession`. It is **passed per call** (`EnemyPlacer.place`, `GemSpawner.trySpawn`, `MoveContext.random()`), not constructor-injected (DECISIONS D5 note).
- Seed: the request's `seed`, or `System.nanoTime()` in the facade. Restart reuses it (R9, C7).
- Draw order. Build: one `nextInt` per enemy (placer). Each turn: each enemy in list order (RandomWalk: one `nextInt` if it has a legal move; Greedy: none while hunting, else as RandomWalk; ShortestPath: none), then the spawner (nothing at max gems; else one `nextDouble`; if it passes and a free cell exists, one `nextInt`).
- Not seed-determined: game id (UUID), start/end time, so `ScoreDto.elapsedSeconds`.
- Tests use `ScriptedRandomSource` (test sources) to script draws.
 
---
 
## 6. REST API
 
Base `http://localhost:8080/api`; in development the browser uses `http://localhost:4200/api` through the Angular dev proxy (K1). No CORS config.
 
| Endpoint | Request | Success | Errors |
|---|---|---|---|
| `GET /mazes` | none | 200 `MazeSummaryDto[]` | |
| `GET /levels` | none | 200 `string[]` (upper-case ids, `@Order`: EASY, MEDIUM, HARD) | |
| `POST /games` | `StartGameRequest` | **201** `GameStateDto` + `Location: /api/games/{id}` | 400 |
| `GET /games/{id}` | none | 200 `GameStateDto` | 404 |
| `POST /games/{id}/moves` | `MoveRequest` | 200 `MoveResultDto` | 400 wall / off-grid / bad body, 404, 409 finished |
| `GET /games/{id}/hud` | none | 200 `HudDto` | 404 |
| `POST /games/{id}/restart` | none | 200 `GameStateDto` (same id and seed) | 404 |
| `DELETE /games/{id}` | none | 204 | 404 |
 
**DTOs** (Java records in `api.dto`; mirrored field for field in `client/src/app/models.ts`, MB8):
- `StartGameRequest {playerName, mazeId, level (@NotBlank each), seed? (Long)}`
- `MoveRequest {direction: UP|DOWN|LEFT|RIGHT (@NotNull)}`
- `GameStateDto {gameId, playerName, mazeId, level, width, height, cells: CellDto[], hero: PositionDto, lives, turn, gemsCollected, enemies: PositionDto[], gems: PositionDto[], status: "RUNNING"|"WON"|"LOST", score: ScoreDto|null}`
- `CellDto {x, y, visibility, type: CellType name | null if HIDDEN}`; row-major, always `width*height` entries
- `PositionDto {x, y}`; `ScoreDto {gemsCollected, turns, livesRemaining, elapsedSeconds}`
- `MoveResultDto {state, events: EventDto[]}`; `EventDto {type, turn, details}`
- `HudDto {lives, position, turn, gemsCollected, level, bearing: "N".."NW"|null, bearingDegrees, status}`
- `MazeSummaryDto {id, name, width, height}`; `ErrorDto {timestamp, status, error, message, path}`
 
**Error mapping** (`GlobalExceptionHandler`, DECISIONS A5): 400 = `IllegalMoveException`, `UnknownMazeException`, `UnknownLevelException`, validation failure (`field: reason; …`), unreadable JSON (generic text). 404 = `GameNotFoundException`. 409 = `GameFinishedException`. Spring web exceptions keep their status. Anything else = 500 "Internal server error", logged, no stack trace. Plain `IllegalStateException` (e.g. too few spawn cells) is a 500.
 
**Concurrency:** `GameFacadeImpl` does `synchronized (liveGame)` in `move`, `get`, `hud`, `restart`. `delete`, `mazes`, `levels` are not locked (C6).
 
**Config** (`application.properties`, prefix `labyrinth.`): `gem-probability=0.15`, `max-gems=3`, `enemy-min-distance-from-entrance=6`, `medium-sensing-radius=5`, `vision-radius=3`.
 
---
 
## 7. Angular client (`client/src`)
 
Angular 21, standalone components, signals, `@if`/`@for`/`@switch` control flow, `input()` signal inputs, functional interceptor. No NgModules.
 
### Files (under `client/src/app`)
| File or folder | Role | Responsibility |
|---|---|---|
| `app.config.ts`, `app.routes.ts` | wiring | Router (`''` home, `play` choose a maze, `game/:id` game page), HTTP client with `errorInterceptor`, `GAME_PORT` provider |
| `models.ts` | model | TypeScript interfaces mirroring every DTO |
| `game-api.service.ts` | service | `GameApiService`: the only `HttpClient` user, one method per endpoint (K2) |
| `game-store.ts` | state | `GameStore`: signals `state`, `hud`; `events$`. `start`, `move`, `load`, `restart`; refreshes the HUD with `GET /hud` after each (A6) |
| `game-port.ts`, `game-port.adapter.ts` | adapter | What the start pages and story mode need from the rest of the client (GP1) |
| `error.interceptor.ts`, `error.service.ts`, `error-popup/` | cross-cutting | Shows the server's error message in a popup (K3) |
| `home/`, `choose-maze/`, `theme-picker/`, `view-toggle/` | view | Start page, game setup, theme and 2D/3D choice |
| `game-page/` | view (container) | Keyboard and arrow pad, pause, restart, loads the game from the URL if the store is empty (S7) |
| `maze-view/`, `render/` | view | `BoardRenderer` with a canvas 2D renderer and a Three.js third-person renderer; one painter and one 3D kit per theme. No game rules |
| `theme/` | model | Theme registry and view settings (skins only, TH1) |
| `hud/` | view | Hearts, level, turn, position, gems, compass; subscribes to `events$` |
| `finish-panel/` | view | Win or loss and the four score values |
| `story/` | controller and view | Four chapters, one ordinary game each; chapter cards and story end (ST1 to ST7) |
| `achievements/`, `intro/`, `pause-menu/`, `fullscreen/` | extras | Secrets and achievements, intro film, pause menu, full screen |
| `testing/` | tests | Fixtures and a fake API service (K4) |
 
### One move, client side
`keydown` → `GamePage.onKey` → `errors.clear()` → `GameStore.move(dir)` (returns early unless `status === 'RUNNING'`, section 11) → `GameApiService.move` → `POST /moves` → `state.set(result.state)` → `events$.next(e)` for each event → `GET /hud` → `hud.set(...)` → maze view and HUD redraw from their signal inputs. The client decides nothing about the game (D8); fog is drawn exactly as sent (MB1).
 
### Client tests (Vitest, `ng test --watch=false`)
36 spec files, 233 tests passing, covering the store and API service, the interceptor, the pages, the HUD, the renderers, themes, story mode and achievements.
 
---
 
## 8. Mandatory patterns (SPEC section 4) in the code
 
| # | Pattern | Classes | What change it makes cheap |
|---|---|---|---|
| 1 | Factory Method / Factory | `LevelDefinition.newStrategy()` per level; `EnemyFactory` (only place `new Enemy`) | New enemy behaviour or enemy type changes one class |
| 2 | Builder | `GameSessionBuilder` | Optional parts (seed, id, random source, enemy count) without telescoping constructors; tests override only what they need |
| 3 | Singleton | `GameRegistry` (private ctor, holder idiom, `ConcurrentHashMap`), reached through Spring's `InMemoryGameRepository` | One controlled store of live games. Holds games only; the maze catalogue is a Spring singleton-scoped bean (report must explain both, DECISIONS section 6) |
| 4 | Facade | `GameFacade`/`GameFacadeImpl` (server); `GameApiService` (client) | Controllers stay thin; domain changes do not touch the REST layer |
| 5 | Observer | `EventBus` + `HudProjector`, `TurnEventLog`, `ExplorationTracker`; client `GameStore.events$` → `HudComponent` | A new observer needs no engine change |
| 6 | Strategy | `EnemyMovementStrategy` + three strategies via `LevelDefinition`/`LevelRegistry` | A fourth level = one new `@Component` class (+ `@Order` if the dropdown order matters) |
| 7 | Adapter | `EventDtoMapper`, `HudProjector` (events → `HudDto`); `TextMazeLoader implements MazeSource` | Domain and API change independently; another maze format = another `MazeSource`. No second maze format exists, so do not claim one |
| 8 | DTO/Assembler (optional) | `GameStateAssembler` → `GameStateDto` and the `api.dto` records | JSON shape and fog change without touching the domain |
 
Optional patterns: DTO/Assembler (row 8). Container/presentational split on the client. Not implemented: State, Command, Template Method, Decorator, Composite, Prototype.
 
---
 
## 9. Facts other code can rely on
 
- Coordinates: `(0,0)` top-left, x right, y down; `UP` = y-1.
- A rejected move (400) uses no turn. `restart` keeps the same `gameId`. Games live in memory only; after a server restart every id gives 404.
- `cells` always has `width*height` entries in row-major order; `type` is null only for HIDDEN.
- `score` is non-null exactly when `status` is `WON` or `LOST`.
 
---
 
## 10. Deliverables (SPEC sections 5 to 7)
 
| Deliverable | State |
|---|---|
| `/server`, `/client` | Present |
| Use-case diagram and main scenario | `docs/uml/use-case.drawio` + `.png` (the PNG must be exported again), `play-one-turn-scenario.md` |
| Sequence diagrams | Start a game, gem pickup, life loss, rejected move, restart (`docs/uml/sequence-diagrams/`) |
| Class diagrams (optional) | `docs/uml/class-diagrams.md` and `class-diagrams/` |
| Javadoc and coverage | `docs/javadoc/`, `docs/coverage/` |
| Report with contribution statement | `docs/report.pdf` |
| README | Build and run, assumptions, API and team present. The video link and asset licences are missing |
 
---
 
## 11. Where the code differs from DECISIONS.md or SPEC.md, and known issues
 
**Client**
1. **S5 conflict.** `GameStore.move` returns early unless `status === 'RUNNING'`, so a move after the end is never sent. DECISIONS proposes changing S5 to match.
2. **S7 reload:** loads only when the store is empty; `/game/B` with game A in memory shows A.
3. **Out-of-order answers (S9):** nothing stops a second move while one is in flight; `GET /hud` is a separate call, so the HUD can briefly lag the board.
4. **Start refused:** `GameStore.start` reports success only, so the `GamePort` observable never emits or errors on a 400. The interceptor still shows the message.
5. `GameApiService.delete` is never called (A7).
 
**Server**
1. **D5:** `RandomSource` is passed per call, not constructor-injected (behaviour matches).
2. **M5 / "Stuck enemies" rule 2:** not in the loader; covered by `ShippedMazesTest` and `EnemyPlacer`. Too few spawn cells → plain `IllegalStateException` → 500.
3. **Adapter row:** no second maze format exists.
4. **Package cycle** `adapter` ↔ `repository` (`GameStateAssembler` takes `LiveGame`; `LiveGame` holds `HudProjector`, `TurnEventLog`). `domain.strategy.MediumLevel` imports `config.GameSettings`.
5. **`GameSettings` has no validation:** a missing property becomes 0.
6. **Restart race (minor):** a move that looked up the old `LiveGame` before a restart plays on the discarded game.
7. Leftovers: "Day-1 stub" text in the Javadoc of `EventDtoMapper` and `HudProjector`; the test name `Day1ExceptionsTest`.
 
**vs SPEC.md**
1. §3 layout: `adapter` and `repository` are top-level (D11); no `Cell`, `Gem` or `GameState` classes (gems are positions, `GameSession` holds the state).
2. §2.1 reachability: wells block the hero in the loader's check, which is stricter than "non-wall cells" (M2).
