#!/usr/bin/env bash
# Plays a short game with curl. Start the server first: cd server && ./mvnw spring-boot:run
BASE=${BASE:-http://localhost:8080/api}
JSON='Content-Type: application/json'

echo "--- mazes"
curl -s "$BASE/mazes"; echo

echo "--- start a game"
GAME=$(curl -s -X POST "$BASE/games" -H "$JSON" \
  -d '{"playerName":"Ali","mazeId":"entrance-hall","level":"EASY","seed":42}')
echo "$GAME" | cut -c1-200
# take the game id out of the answer
ID=$(echo "$GAME" | sed -E 's/.*"gameId":"([^"]+)".*/\1/')

echo "--- move right"
curl -s -X POST "$BASE/games/$ID/moves" -H "$JSON" -d '{"direction":"RIGHT"}' | cut -c1-200

echo "--- HUD"
curl -s "$BASE/games/$ID/hud"; echo

echo "--- state"
curl -s "$BASE/games/$ID" | cut -c1-200

echo "--- restart"
curl -s -X POST "$BASE/games/$ID/restart" | cut -c1-200

echo "--- delete (expect 204)"
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE "$BASE/games/$ID"
