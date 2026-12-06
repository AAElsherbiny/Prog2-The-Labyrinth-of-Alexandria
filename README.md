# The Labyrinth of Alexandria

CSE 223 Programming II project: a turn-based maze-escape game with a Spring Boot REST server and an Angular client.

## Requirements

- JDK 25
- Node.js 22 or 24 (LTS) and npm

## Build and run

The game needs two terminals: one for the server, one for the client.

**Terminal 1: server** (http://localhost:8080)

Server:

```bash
cd server
./mvnw test                  # Windows: .\mvnw.cmd test   (coverage: server/target/site/jacoco/index.html)
./mvnw spring-boot:run       # Windows: .\mvnw.cmd spring-boot:run 
```

**Terminal 2: client** (http://localhost:4200)

```bash
cd client
npm install
npx ng serve
npx ng test --watch=false
```

Open **http://localhost:4200**, not 8080. The Angular dev server forwards every `/api` request to Spring on 8080 (`client/proxy.conf.json`), so the server must be running first.

If `npx ng ...` fails with *"Cannot find native binding"* (an npm bug with optional dependencies), delete `client/node_modules` and `client/package-lock.json` and run `npm install` again.

## Project layout

| Folder | Contents |
|---|---|
| `server/` | Spring Boot project (source, tests, Maven build) |
| `client/` | Angular project |
| `docs/uml/` | Use-case, sequence and other diagrams (images and editable sources) |
| `docs/javadoc/` | Generated Javadoc |
| `docs/coverage/` | JaCoCo HTML coverage report |

## Assumptions and decisions

Full list with status: see `DECISIONS.md`. The main decisions:

- **Fog-of-war: yes.** The server decides visibility (vision radius 3, configurable). The client only draws what it receives. Cells are `VISIBLE`, `EXPLORED` (layout only, dimmed) or `HIDDEN`; enemies and gems appear only on visible cells.
- **Compass:** points along a straight line to the nearest exit (nearest by straight-line distance).
- **Enemies per level:** Easy 2, Medium 3, Hard 4.
- **Randomness:** all randomness goes through an injected `RandomSource` backed by a seeded `java.util.Random`. No `Math.random()` anywhere, so a game with the same seed replays identically.
- **Restart:** replays the same maze, level and seed.
- **Enemy rules:**
  - Enemies never enter WALL, WELL or LOOPHOLE cells, and never collect gems.
  - An enemy blocked by another enemy, or with no legal move, stays put.
  - Enemies move in a fixed order so a seeded game is reproducible.
  - Enemies do not spawn on the entrance.
- **Collisions:** hero and enemy swapping places counts as a collision (one life lost). If the hero is returned to an entrance occupied by an enemy, no extra life is lost that turn.
- **Hero:** can step on WELL and LOOPHOLE cells, which trigger the life loss and the teleport. Loophole partners are LOOPHOLE cells only, so the hero can never land on a gem or exit through one.
- **Shipped mazes:** `entrance-hall` (16×12) and `kom-el-shoqafa` (24×16), in `server/src/main/resources/mazes/`. Use the id as `mazeId` when starting a game.
- **Pending decisions:** where the enemy-walkable region check lives (M5).


## Client screens

- **Start screen (`/`):** the player enters a name, picks a maze and a level, and optionally types a seed. The maze and level lists come from the server (`GET /api/mazes`, `GET /api/levels`), so a new level class on the server appears in the dropdown with no client change. The Start button stays disabled until name, maze and level are filled; the server still validates (400). A message shows while the lists load, and another with a "Try again" button if the server cannot be reached.
- **Game page (`/game/:id`):** the board and HUD, controlled with the arrow keys or W/A/S/D, or the on-screen arrows. The page never decides anything about the game: it sends a direction and draws what the server answers. When the server reports `WON` or `LOST`, an end screen shows the score with Restart (same maze, level and seed) and New game buttons. Errors from the server (a wall, a move after the end) appear in a banner.
- **Theme:** ancient Alexandria at night. Every colour is a variable in `client/src/styles.css` (see `DECISIONS.md`, section 4e).

## API documentation

Base URL `http://localhost:8080/api`. `docs/api.sh` plays a short game with curl. The HTTP controller and error handler are D's part; each endpoint calls one `GameFacade` method.

| Method and path | Body | Response | Success | Errors |
|---|---|---|---|---|
| `GET /mazes` | none | list of `{id,name,width,height}` | 200 | |
| `GET /levels` | none | list of level ids, e.g. `["EASY","MEDIUM","HARD"]` | 200 | |
| `POST /games` | `{"playerName","mazeId","level","seed"?}` | game state | 201 | 400 missing field, unknown maze or level |
| `GET /games/{id}` | none | game state | 200 | 404 |
| `POST /games/{id}/moves` | `{"direction":"UP\|DOWN\|LEFT\|RIGHT"}` | `{state, events}` | 200 | 400 wall or bad direction, 404, 409 game finished |
| `GET /games/{id}/hud` | none | HUD | 200 | 404 |
| `POST /games/{id}/restart` | none | game state (same id and seed) | 200 | 404 |
| `DELETE /games/{id}` | none | empty | 204 | 404 |

Error body: `{"timestamp","status","error","message","path"}`.

## Team

TODO: member names and who built what.

## Video

TODO: link to the presentation video.
