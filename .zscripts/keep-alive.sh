#!/bin/bash
cd /home/z/my-project
while true; do
  rm -f dev.log
  npx next dev -p 3000 2>&1 | tee dev.log &
  SERVER_PID=$!
  echo "[$(date)] Started next dev with PID $SERVER_PID"
  
  # Wait for the server to be ready
  for i in $(seq 1 30); do
    if curl -s -o /dev/null http://localhost:3000/ --max-time 2 2>/dev/null; then
      echo "[$(date)] Server is ready!"
      break
    fi
    sleep 1
  done
  
  # Keep checking if server is alive
  while kill -0 $SERVER_PID 2>/dev/null; do
    sleep 5
  done
  
  echo "[$(date)] Server died, restarting in 3s..."
  sleep 3
done
