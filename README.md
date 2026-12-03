# The Labyrinth of Alexandria

CSE 223 Programming II project: a turn-based maze-escape game with a Spring Boot REST server and an Angular client.

## Requirements

- JDK 25
- Node.js and npm (for the client, added in week 3)

## Build and run

Server:

```bash
cd server
./mvnw test          # build and run all tests (coverage report: server/target/site/jacoco/index.html)
./mvnw spring-boot:run
```

Client: TODO (added when the Angular app exists).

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


## API documentation

Base URL `http://localhost:8080/api`. `docs/api.sh` plays a short game with curl. The HTTP controller and error handler are D's part; each endpoint calls one `GameFacade` method.

| Method and path | Body | Response | Success | Errors |
|---|---|---|---|---|
| `GET /mazes` | none | list of `{id,name,width,height}` | 200 | |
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
