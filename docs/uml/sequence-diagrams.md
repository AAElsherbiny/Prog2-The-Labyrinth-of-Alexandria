# Sequence diagrams

One section per team member. Edit only your own section.

## B. A move that collects a gem

The player presses ArrowRight and the hero steps onto a gem. The diagram follows the move from the
key press, down through the client and the server layers, and back up to the screen. The letters
are the owners: A, B, C, D are the team members, and M1 means the class comes from Milestone 1.

```mermaid
%%{init: {"sequence": {"wrap": true, "width": 150, "actorMargin": 25, "messageMargin": 36, "noteMargin": 18, "mirrorActors": false}}}%%
sequenceDiagram
    autonumber
    actor Player
    participant Page as GamePage<br/>Component (D)
    participant Store as GameStore<br/>(A)
    participant Api as GameApi<br/>Service (C)
    participant Ctrl as Game<br/>Controller (D)
    participant Facade as GameFacade<br/>Impl (C)
    participant Engine as TurnEngine<br/>(M1)
    participant Bus as EventBus<br/>(M1)
    participant Hud as HudProjector<br/>(A)
    participant Log as TurnEventLog<br/>(A)
    participant Track as Exploration<br/>Tracker (B)
    participant Asm as GameState<br/>Assembler (B)
    participant Vis as Visibility<br/>Policy (B)
    participant Board as MazeBoard<br/>Component (B)
    participant HudUi as Hud<br/>Component (A)

    Player->>Page: presses ArrowRight
    Page->>Page: errors.clear()
    Page->>Store: move("RIGHT")
    Store->>Api: move(gameId, "RIGHT")
    Api->>Ctrl: POST /api/games/{id}/moves<br/>{"direction":"RIGHT"}
    Ctrl->>Facade: move(id, RIGHT)
    Facade->>Engine: playTurn(session, RIGHT)
    Note over Engine,Bus: The hero steps onto a gem cell. The engine removes<br/>the gem, adds 1 to gemsCollected and gives one life<br/>(capped at 5), then moves the enemies.<br/>The turn's events are published in order.

    loop for each event: HeroMoved, then GemCollected
        Engine->>Bus: publish(event)
        Bus->>Hud: onEvent(event)
        Note over Hud,Log: HudProjector: HeroMoved sets the position.<br/>GemCollected adds 1 gem and sets the lives.
        Bus->>Log: onEvent(event)
        Bus->>Track: onEvent(event)
        Note over Log,Track: Log keeps the event for the response.<br/>Tracker marks cells around the new position as explored<br/>(GemCollected is ignored: the hero did not move).
    end

    Engine-->>Facade: turn finished
    Facade->>Log: drain()
    Log-->>Facade: [HeroMoved, GemCollected]
    Note over Facade: EventDtoMapper turns each event into an EventDto
    Facade->>Asm: toDto(game)
    loop for each cell of the maze
        Asm->>Vis: visibilityOf(session, cell)
        Vis-->>Asm: VISIBLE, EXPLORED or HIDDEN
    end
    Note over Asm,Vis: The gem is gone from the session, so it is not in the gems list.<br/>Hidden enemies and gems are left out. Hidden cells get type null.
    Asm-->>Facade: GameStateDto
    Facade-->>Ctrl: MoveResultDto(state, events)
    Ctrl-->>Api: 200 OK + JSON
    Api-->>Store: MoveResultDto

    Store->>Store: state.set(result.state)
    Store->>Store: events$.next(each event)
    Store->>Api: hud(gameId)
    Api->>Ctrl: GET /api/games/{id}/hud
    Ctrl->>Facade: hud(id)
    Facade->>Hud: currentHud()
    Hud-->>Facade: HudDto (gems + 1, new lives)
    Facade-->>Ctrl: HudDto
    Ctrl-->>Api: 200 OK + JSON
    Api-->>Store: HudDto
    Store->>Store: hud.set(hud)

    Store-->>Board: state signal changed
    Store-->>HudUi: hud signal changed
    Note over Board,HudUi: The board redraws without the gem and with the hero on the new cell.<br/>The HUD shows the new gem count and lives.
```

How to read it:

1. **Steps 1 to 6** go down the layers: key press, game page, store, HTTP service, controller,
   facade. In step 2 the page clears the old error banner (decision S6), so a message from an
   earlier move does not stay on screen.
2. **Step 7** is the engine playing the turn. It collects the turn's events in a list and
   publishes them only after the whole turn is played.
3. **Steps 8 to 11** repeat for each event. The `EventBus` calls its observers in the order they
   were subscribed in `GameFacadeImpl.createGame`: `HudProjector` updates the HUD values,
   `TurnEventLog` keeps the event for the response, and `ExplorationTracker` marks cells as
   explored. The engine knows none of them.
4. **Steps 13 and 14** return the turn's events to the facade and empty the log.
5. **Steps 15 to 18** build the `GameStateDto`. For each cell, `VisibilityPolicy` says VISIBLE,
   EXPLORED or HIDDEN, so the fog is applied on the server. The gem was removed from the session,
   so it is not in the `gems` list.
6. **Steps 19 to 21** return the answer to the browser as `200 OK` with JSON.
7. **Steps 22 to 32** are the client reacting. The store saves the state, announces each event on
   `events$`, then asks for the HUD, which the server built from the same events.
8. **Steps 33 and 34**: because the two signals changed, the board and the HUD redraw by
   themselves. The client calculated nothing: it drew what the server sent. (The HUD also listens
   to `events$`, but it only reacts to `LifeLost`, so nothing flashes on a gem pickup.)

The PNG of this diagram is `docs/uml/sequence-diagrams/b-gem-pickup.png`.
