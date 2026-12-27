#!/bin/bash
# Sequential route warm-up with watchdog: if the dev server dies mid-run,
# restart it and continue. Routes come from /tmp/routes.txt (one per line).
cd /home/z/my-project
total=$(wc -l < /tmp/routes.txt)
i=0
while IFS= read -r route; do
  i=$((i+1))
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 90 "http://localhost:3000${route}")
  if [ "$code" != "200" ]; then
    echo "RETRY-NEEDED $code $route"
    # check server alive; restart if dead
    ping=$(curl -s -o /dev/null -w "%{http_code}" --max-time 15 "http://localhost:3000/")
    if [ "$ping" = "000" ]; then
      echo "SERVER DOWN — restarting"
      nohup ./node_modules/.bin/next dev -p 3000 >> dev.log 2>&1 < /dev/null &
      disown
      sleep 12
    fi
    # one retry for the route
    code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 90 "http://localhost:3000${route}")
    [ "$code" != "200" ] && echo "STILL-BAD $code $route"
  fi
done < /tmp/routes.txt
echo "WARMUP COMPLETE ($total routes)"
