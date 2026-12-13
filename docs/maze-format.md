# Maze file format (text)

A maze is a plain text file: one line per row, one character per cell.
The first line is the top row (y = 0), and the first character is the left column (x = 0).

## Characters

| Char | Meaning |
|------|---------|
| `#` | Wall |
| `.` | Floor |
| `S` | Entrance (start). Exactly one per maze |
| `E` | Exit. At least one per maze |
| `W` | Well (pit): costs the hero a life |
| `1`-`9` | Loophole. Two cells with the same digit are partners |

## Rules (the loader rejects a file that breaks any of them)

1. Width and height are each between 8 and 40.
2. Every line has the same length. No blank lines, no trailing spaces, no comments.
3. Only the characters above are allowed.
4. Exactly one `S`, and at least one `E`.
5. Each loophole digit appears exactly twice, or not at all. Up to nine pairs are possible.
6. Every E must be reachable by the hero from S. The hero walks up, down, left or right over floor, entrance and exit cells. Stepping on a loophole teleports him to its partner, so a maze may rely on loopholes to reach an exit. Walls and wells block. A loophole cell is never walked over, only used to jump.

Border walls are customary but not required.

Gems and enemies are not in the file. They are placed at runtime.

## Location and ids

- Shipped mazes: `server/src/main/resources/mazes/<id>.txt`. The id is the file name without `.txt`.
- Test mazes: `server/src/test/resources/mazes/`.

## Example (`example.txt`, 8x8)

```
########
#S...#E#
#.##.#.#
#.#1.W.#
#.#..#.#
#...##.#
#1.....#
########
```

Entrance at (1,1), exit at (6,1), one well, one loophole pair (the two `1`s).
The exit is reachable by walking down the left column and along the bottom row.
A single trailing newline at the end of the file is allowed. Any other blank line is rejected.