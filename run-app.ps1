# ReachInbox Scheduler Quickstart Launcher
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "🚀 Starting ReachInbox Email Job Scheduler Environment..." -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

$root = $PSScriptRoot
$redisExe = Join-Path $root "backend\bin\redis\redis-server.exe"

# 1. Start Redis Server
if (Test-Path $redisExe) {
    Write-Host "[1/3] Starting Native Redis Server on port 6379..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host '--- Redis Server (Port 6379) ---' -ForegroundColor Green; & '$redisExe' --port 6379"
} else {
    Write-Host "[1/3] Native Redis executable not found, assuming Redis runs on localhost:6379 (e.g. Docker)..." -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# 2. Start Backend
Write-Host "[2/3] Starting Express & BullMQ Backend on port 5000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; Write-Host '--- Backend Server (Port 5000) ---' -ForegroundColor Cyan; npm run dev"

Start-Sleep -Seconds 3

# 3. Start Frontend
Write-Host "[3/3] Starting React + Vite Frontend on port 5173..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; Write-Host '--- Frontend App (Port 5173) ---' -ForegroundColor Magenta; npm run dev"

Write-Host "==========================================================" -ForegroundColor Green
Write-Host "🎉 All services launched!" -ForegroundColor Green
Write-Host "• Frontend App:     http://localhost:5173" -ForegroundColor Cyan
Write-Host "• Backend API:      http://localhost:5000" -ForegroundColor Cyan
Write-Host "• Bull-Board Queue: http://localhost:5000/admin/queues" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Green
