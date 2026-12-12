# Class diagrams: Milestone 1 domain

These diagrams show the domain classes that exist after Milestone 1. GitHub draws each
Mermaid block below as a picture; the same pictures are saved as PNG files in
`docs/uml/class-diagrams/` for the submission. To change a diagram, edit its text block
here, then regenerate the PNG (paste the block into https://mermaid.live and export).

## How to read the arrows

| Arrow | Name | Meaning in our code |
|---|---|---|
| `A ..|> B` (dashed, hollow triangle) | realization | class A **implements** interface B |
| `A --|> B` (solid, hollow triangle) | inheritance | class A **extends** class B |
| `A *-- B` (filled diamond at A) | composition | A **owns** B; B is created with A and lives only inside it |
| `A o-- B` (hollow diamond at A) | aggregation | A **holds** B, but B can exist without A |
| `A --> B` (solid arrow) | association | A **keeps a field** of type B |
| `A ..> B` (dashed arrow) | dependency | A **uses** B (a parameter or a return value), without keeping it |

Prefixes: `+` public, `-` private. Underlined members are `static`. Numbers on a line
(`1`, `0..*`) say how many objects take part. Each diagram shows full members for its own
classes and only the names of classes that belong to another diagram.

## 0. Overview - Milestone 1 domain, by package

How the packages connect. Arrows point from the class that knows to the class it knows; nothing in the domain points to Spring or the web layer.

```mermaid
classDiagram
    direction TB
    namespace model {
        class Maze
        class Hero
        class Position
    }
    namespace engine {
        class GameSession
        class TurnEngine
        class GemSpawner
        class EnemyPlacer
    }
    namespace events {
        class EventPublisher
        class EventBus
        class GameObserver
        class DomainEvent
    }
    namespace strategy {
        class Enemy
        class EnemyMovementStrategy
    }
    namespace pathfinding {
        class PathFinder
        class BfsPathFinder
    }
    namespace random {
        class RandomSource
        class SeededRandomSource
    }
    namespace adapter {
        class MazeSource
        class TextMazeLoader
    }
    TurnEngine ..> GameSession : plays a turn on
    TurnEngine --> EventPublisher : publishes
    TurnEngine --> GemSpawner
    GameSession --> Maze
    GameSession *-- Hero
    GameSession *-- Enemy
    GameSession --> RandomSource
    Hero --> Position
    Enemy --> EnemyMovementStrategy : Strategy
    EventPublisher <|.. EventBus
    EventBus o-- GameObserver : Observer
    EventBus ..> DomainEvent
    EnemyPlacer --> PathFinder
    PathFinder <|.. BfsPathFinder
    RandomSource <|.. SeededRandomSource
    MazeSource <|.. TextMazeLoader
    TextMazeLoader ..> Maze : builds
    TextMazeLoader --> PathFinder
```

## 1. Domain model - the maze and the hero

The maze and the hero. `Maze` is immutable (its constructor copies the grid), `Position` is a record, so both are safe to share.

```mermaid
classDiagram
    direction LR
    class Maze {
        -CellType[][] grid
        -Map~Position,Position~ loopholePairs
        +Maze(CellType[][] grid, Map loopholePairs)
        +width() int
        +height() int
        +isInside(Position p) boolean
        +cellAt(Position p) CellType
        +isWalkable(Position p) boolean
        +isEnemyWalkable(Position p) boolean
        +entrance() Position
        +exits() List~Position~
        +loopholePartner(Position p) Optional~Position~
        +positionsOf(CellType type) List~Position~
    }
    class Hero {
        +int START_LIVES = 3$
        +int MAX_LIVES = 5$
        -Position position
        -int lives
        +Hero(Position start)
        +position() Position
        +moveTo(Position target) void
        +lives() int
        +isAlive() boolean
        +loseLife() void
        +gainLife() boolean
    }
    class Position {
        <<record>>
        +int x
        +int y
        +move(Direction d) Position
        +manhattanDistance(Position other) int
    }
    class Direction {
        <<enumeration>>
        UP
        DOWN
        LEFT
        RIGHT
        +dx() int
        +dy() int
    }
    class CellType {
        <<enumeration>>
        WALL
        FLOOR
        ENTRANCE
        EXIT
        WELL
        LOOPHOLE
    }
    Maze "1" *-- "*" CellType : grid of
    Maze ..> Position : uses
    Hero --> "1" Position : stands on
    Position ..> Direction : move(d)
```

## 2. Turn engine - one game and how a turn is played

One game (`GameSession`) and the engine that plays a turn on it. The engine only knows the `EventPublisher` interface, never the HUD.

```mermaid
classDiagram
    direction TB
    class TurnEngine {
        -EventPublisher eventPublisher
        -GemSpawner gemSpawner
        +TurnEngine(EventPublisher publisher, GemSpawner spawner)
        +playTurn(GameSession session, Direction direction) void
    }
    class GameSession {
        -String gameId
        -long seed
        -String level
        -Set~Position~ gems
        -Set~Position~ explored
        -int turnCount
        -int gemsCollected
        -GameOutcome outcome
        -Instant startedAt
        -Instant endedAt
        +getGameId() String
        +getSeed() long
        +getLevel() String
        +getExplored() Set~Position~
        +getGemsCollected() int
        +getStartedAt() Instant
        +getEndedAt() Instant
        +getMaze() Maze
        +getHero() Hero
        +getEnemies() List~Enemy~
        +getGems() Set~Position~
        +getRandomSource() RandomSource
        +getTurnCount() int
        +incrementTurnCount() void
        +incrementGemsCollected() void
        +getOutcome() GameOutcome
        +setOutcome(GameOutcome outcome) void
    }
    class GemSpawner {
        -double probability
        -int maxGems
        +GemSpawner(double probability, int maxGems)
        +trySpawn(Maze, Set~Position~ occupied, int gemsOnBoard, RandomSource) Optional~Position~
    }
    class EnemyPlacer {
        -PathFinder pathFinder
        -int minDistanceFromEntrance
        +EnemyPlacer(PathFinder pathFinder, int minDistance)
        +place(Maze maze, int count, RandomSource random) List~Position~
    }
    class Maze
    class Hero
    class Enemy
    class EventPublisher {
        <<interface>>
    }
    class RandomSource {
        <<interface>>
    }
    class PathFinder {
        <<interface>>
    }
    class GameOutcome {
        <<enumeration>>
        WON
        LOST
    }
    TurnEngine --> "1" EventPublisher : publishes events to
    TurnEngine --> "1" GemSpawner : asks each turn
    TurnEngine ..> GameSession : plays a turn on
    GameSession --> "1" Maze
    GameSession *-- "1" Hero
    GameSession *-- "0..*" Enemy
    GameSession --> "1" RandomSource : one seeded source per game
    GameSession --> "0..1" GameOutcome : null while running
    GemSpawner ..> RandomSource : draws from
    EnemyPlacer --> "1" PathFinder
    EnemyPlacer ..> RandomSource : draws from
```

## 3. Events - the Observer pattern

The Observer pattern. `TurnEngine` publishes, `EventBus` delivers to every `GameObserver`, and `DomainEvent` is sealed so a switch over it must handle all five records.

```mermaid
classDiagram
    direction TB
    class EventPublisher {
        <<interface>>
        +subscribe(GameObserver observer) void
        +unsubscribe(GameObserver observer) void
        +publish(DomainEvent event) void
    }
    class EventBus {
        -CopyOnWriteArrayList~GameObserver~ observers
        +subscribe(GameObserver observer) void
        +unsubscribe(GameObserver observer) void
        +publish(DomainEvent event) void
    }
    class GameObserver {
        <<interface>>
        +onEvent(DomainEvent event) void
    }
    class DomainEvent {
        <<sealed interface>>
        +turn() int
    }
    class HeroMoved {
        <<record>>
        +int turn
        +Position from
        +Position to
    }
    class LifeLost {
        <<record>>
        +int turn
        +int livesRemaining
    }
    class GemCollected {
        <<record>>
        +int turn
        +Position position
        +int livesAfter
    }
    class TeleportedThroughLoophole {
        <<record>>
        +int turn
        +Position from
        +Position to
    }
    class GameEnded {
        <<record>>
        +int turn
        +GameOutcome outcome
    }
    class TurnEngine
    EventPublisher <|.. EventBus
    EventBus o-- "0..*" GameObserver : notifies in order
    TurnEngine --> EventPublisher : publish(event)
    EventPublisher ..> DomainEvent : delivers
    GameObserver ..> DomainEvent : receives
    DomainEvent <|.. HeroMoved
    DomainEvent <|.. LifeLost
    DomainEvent <|.. GemCollected
    DomainEvent <|.. TeleportedThroughLoophole
    DomainEvent <|.. GameEnded
```

## 4. Enemies - the Strategy pattern, pathfinding and randomness

The Strategy pattern. An `Enemy` holds one `EnemyMovementStrategy`; Easy, Medium and Hard are three implementations. `GreedyChaseStrategy` falls back to another strategy when the hero is out of range.

```mermaid
classDiagram
    direction TB
    class Enemy {
        -Position start
        -Position position
        -EnemyMovementStrategy strategy
        +Enemy(Position start, EnemyMovementStrategy strategy)
        +position() Position
        +moveTo(Position target) void
        +resetToStart() void
        +strategy() EnemyMovementStrategy
    }
    class EnemyMovementStrategy {
        <<interface>>
        +nextPosition(MoveContext context) Position
    }
    class MoveContext {
        <<record>>
        +Position enemy
        +Position hero
        +Predicate~Position~ canEnter
        +RandomSource random
        +legalMoves() List~Position~
    }
    class RandomWalkStrategy {
        +nextPosition(MoveContext context) Position
    }
    class GreedyChaseStrategy {
        -int sensingRadius
        -EnemyMovementStrategy fallback
        +GreedyChaseStrategy(int sensingRadius, EnemyMovementStrategy fallback)
        +nextPosition(MoveContext context) Position
    }
    class ShortestPathChaseStrategy {
        -PathFinder pathFinder
        +ShortestPathChaseStrategy(PathFinder pathFinder)
        +nextPosition(MoveContext context) Position
    }
    class PathFinder {
        <<interface>>
        +findPath(Position from, Position to, Predicate~Position~ walkable) Optional~List~
    }
    class BfsPathFinder {
        +findPath(Position from, Position to, Predicate~Position~ walkable) Optional~List~
    }
    class RandomSource {
        <<interface>>
        +nextInt(int bound) int
        +nextDouble() double
    }
    class SeededRandomSource {
        -Random random
        +SeededRandomSource(long seed)
        +nextInt(int bound) int
        +nextDouble() double
    }
    Enemy --> "1" EnemyMovementStrategy : moves with
    EnemyMovementStrategy ..> MoveContext : decides from
    EnemyMovementStrategy <|.. RandomWalkStrategy : Easy
    EnemyMovementStrategy <|.. GreedyChaseStrategy : Medium
    EnemyMovementStrategy <|.. ShortestPathChaseStrategy : Hard
    GreedyChaseStrategy --> "1" EnemyMovementStrategy : fallback when hero far away
    ShortestPathChaseStrategy --> "1" PathFinder
    PathFinder <|.. BfsPathFinder
    MoveContext --> "1" RandomSource
    RandomSource <|.. SeededRandomSource
```

## 5. Maze loading - MazeSource and the text loader

Maze loading. `TextMazeLoader` implements `MazeSource`, so a second file format would be one more implementation; invalid files raise `InvalidMazeException`.

```mermaid
classDiagram
    direction LR
    class MazeSource {
        <<interface>>
        +load() Maze
    }
    class TextMazeLoader {
        +int MIN_SIZE = 8$
        +int MAX_SIZE = 40$
        -String name
        -String text
        -PathFinder pathFinder
        +TextMazeLoader(String name, String text, PathFinder pathFinder)
        +fromClasspath(String id, PathFinder pathFinder)$ TextMazeLoader
        +load() Maze
    }
    class InvalidMazeException {
        +InvalidMazeException(String message)
    }
    class RuntimeException
    class Maze
    class PathFinder {
        <<interface>>
    }
    MazeSource <|.. TextMazeLoader
    MazeSource ..> Maze : creates
    TextMazeLoader --> "1" PathFinder : checks exits are reachable
    TextMazeLoader ..> InvalidMazeException : throws
    RuntimeException <|-- InvalidMazeException
```
