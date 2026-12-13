# Sequence diagrams

One section per team member. Edit only your own section.

## B. Make a move that collects a gem and updates the HUD

![Gem pickup sequence](sequence-diagrams/b-gem-pickup.png)

Editable source: [`b-gem-pickup.mmd`](sequence-diagrams/b-gem-pickup.mmd) (Mermaid); also as
[SVG](sequence-diagrams/b-gem-pickup.svg).
To re-render: `mmdc -i b-gem-pickup.mmd -o b-gem-pickup.png -w 3200 -s 2`

Layers crossed (spec 6.2): GameApiService → GameController → GameFacadeImpl → TurnEngine →
EnemyMovementStrategy / EventBus observers → EventDtoMapper, GameStateAssembler → back to
GameStore and HudComponent. The HUD values come from HudProjector, an observer of the
turn's events, through a second call, GET /hud (DECISIONS A6).

How to read it:

1. **Steps 1 to 6** go down the layers: key press, game page, store, HTTP service, controller,
   facade. In step 2 the page clears the old error banner (S6), so a message from an earlier
   move does not stay on screen.
2. **Steps 7 to 9**: the facade finds the game (404 if unknown), locks it (C2) so two requests
   for the same game run one after the other, and refuses a move on a finished game (409).
3. **Steps 10 to 17**: the engine plays the hero's part of the turn. A wall or off-grid move
   throws before anything changes (400, R15). The hero steps onto the gem: it is removed and
   counted, and the hero gains a life, unless he already has 5, in which case the gem still
   counts but adds no life (R12).
4. **Steps 18 to 20** repeat for each enemy, in list order (R2). The engine asks the enemy's
   `EnemyMovementStrategy` for its next cell and re-checks the answer. Which strategy runs
   depends on the level (Strategy pattern), and the engine does not know which one it is.
5. **Steps 21 to 24**: the collision re-check finds no contact, and `GemSpawner` may place a new
   gem (G2).
6. **Steps 25 to 28** repeat for each event, in order: `HeroMoved`, then `GemCollected` (E4). The
   engine publishes them only after the whole turn is played. The `EventBus` calls its observers
   in the order `GameFacadeImpl.createGame` subscribed them: `HudProjector` updates the HUD
   values, `TurnEventLog` keeps the event for the response, `ExplorationTracker` reveals the
   cells round the hero. The engine knows none of them (Observer pattern).
7. **Steps 29 to 35**: the facade takes the turn's events from the log (`drain()` also empties
   it), turns each into an `EventDto`, and builds the `GameStateDto`. `GameStateAssembler`
   applies the fog through `VisibilityPolicy`, and the collected gem is no longer in the `gems`
   list (Adapter pattern on both).
8. **Steps 36 to 38** return the answer to the browser as `200 OK` with JSON.
9. **Steps 39 and 40**: the store saves the new state and announces each event on `events$`.
   On `GemCollected` the HUD's gem plaque glows and a screen-reader message is announced (HUD5).
10. **Steps 41 to 51**: the store asks for the HUD (`GET /hud`). The facade locks the game again
    and returns what `HudProjector` built from the same events, including the compass bearing.
11. **Steps 52 and 53**: the two signals changed, so the maze view and the HUD redraw by
    themselves: the gem is gone, one more heart, gem count + 1. The client calculated nothing;
    it drew what the server sent (D8).

## Start a game (spec 6.2, mandatory)

![Start a game](sequence-diagrams/start-game.png)

Source: [`start-game.mmd`](sequence-diagrams/start-game.mmd), also as [SVG](sequence-diagrams/start-game.svg).

The player fills the "choose a maze" form and presses Start. The request goes through `GamePort`
(Adapter), `GameStore` and `GameApiService` to `POST /api/games`. The facade looks up the maze and
the level (400 if either is unknown), picks a seed if none was sent, and builds the game:
`GameSessionBuilder` (Builder) makes the seeded random source and the hero, and asks
`EnemyFactory` (Factory) for the enemies; each enemy gets its movement strategy from
`LevelDefinition.newStrategy()` (Factory Method, Strategy). The facade then creates the game's own
`EventBus` and subscribes the three observers (Observer), creates the engine, and saves the game in
`GameRegistry` (Singleton) through the repository. `GameStateAssembler` (Adapter) turns it into a
`GameStateDto`, returned as `201 Created` with a `Location` header. The store saves it, sends the
HUD request without waiting for it, and hands the game id back through `GamePort`; the page
navigates to `/game/{id}` and the HUD fills in when its answer arrives. If the server refuses
(400), the interceptor shows the message and the page lets the player try again (S10).

## Make a move that loses a life

![Life loss](sequence-diagrams/move-life-loss.png)

Source: [`move-life-loss.mmd`](sequence-diagrams/move-life-loss.mmd), also as [SVG](sequence-diagrams/move-life-loss.svg).

The same path as the gem pickup, but an enemy's strategy moves it onto the hero. The collision
re-check finds the contact: the hero loses one life and goes back to the entrance, and every
enemy goes back to the cell it started the game on (`LifeLost`). If the hero walks into an enemy or
a well instead, the life is lost before the enemy phase and no enemy moves that turn. At
most one life is lost per turn, because enemies never stand on the entrance (R6, R13). If no lives
are left, the game ends as `LOST` (`GameEnded`) and no gem spawns (R14). The observers receive the
events; on the client the hearts shake and the edges pulse red (HUD5), and on `LOST` the end panel
shows "Game over" with the score.

## A rejected move (400, 404, 409)

![Rejected move](sequence-diagrams/rejected-move.png)

Source: [`rejected-move.mmd`](sequence-diagrams/rejected-move.mmd), also as [SVG](sequence-diagrams/rejected-move.svg).

Three ways a move can fail: an unknown game id (`GameNotFoundException`, 404), a finished game
(`GameFinishedException`, 409) or a wall or off-grid move (`IllegalMoveException`, 400, thrown by
the engine before anything changes, R15). `GlobalExceptionHandler` turns the exception into an
`ErrorDto` with no stack trace (A5). On the client, `errorInterceptor` puts the message into
`ErrorService` and re-throws, so the store keeps its old state and the page shows the error banner
(K3, S6).

## Restart

![Restart](sequence-diagrams/restart.png)

Source: [`restart.mmd`](sequence-diagrams/restart.mmd), also as [SVG](sequence-diagrams/restart.svg).

Restart rebuilds the game under the same id with the same maze, level, player name and seed (R9,
C1). The facade locks the old game, then runs the same `createGame` steps as "start a game": a new
session, a new event bus and observers, a new engine (C7). Because the seed is the same, the enemies
start in the same cells and the game replays identically. Saving it under the same id replaces the
old game in `GameRegistry`.