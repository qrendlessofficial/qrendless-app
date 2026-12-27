#!/bin/bash
cd /home/z/my-project
pair() {
  pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null; sleep 2
  nohup bun run dev > dev.log 2>&1 &
  sleep 5
  curl -sL -o /dev/null -w "warm1 $1 %{http_code}\n" -m 150 "http://localhost:3000$1"
  curl -sL -o /dev/null -w "warm2 $2 %{http_code}\n" -m 150 "http://localhost:3000$2"
  NAME1=$1 NAME2=$2 node scripts/pair-shoot.mjs 2>&1 | tail -2
}
pair /qr-generator/communication /bulk-qr/communication
pair /qr-customize/communication /barcode-generator/ean-13
pair /blog/how-qr-codes-work /qr-decoder
pair /pdf /calculators
pkill -f "next-server" 2>/dev/null; pkill -f "bun run dev" 2>/dev/null
