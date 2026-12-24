# Saves a copy of the hosted database on this computer. Windows runs it every day (see "Backups" in README.md).
# The copies hold everyone's cases: never put them in this repository or in a shared folder.
$ErrorActionPreference = 'Stop'
$folder = Join-Path $env:LOCALAPPDATA 'cdu-tracker-backups'
$log = Join-Path $folder 'log.txt'
New-Item -ItemType Directory -Force $folder | Out-Null

try {
  $tools = Get-ChildItem "$env:ProgramFiles\PostgreSQL\*\bin\pg_dump.exe" | Sort-Object { [int]$_.Directory.Parent.Name } | Select-Object -Last 1
  if (-not $tools) { throw 'PostgreSQL is not installed, so there is no pg_dump.' }
  $line = Get-Content (Join-Path $PSScriptRoot '..\.env.hosted') | Where-Object { $_ -match '^SUPABASE_DB_PASSWORD=' }
  if (-not $line) { throw 'SUPABASE_DB_PASSWORD is missing in .env.hosted.' }
  $env:PGPASSWORD = ($line -replace '^SUPABASE_DB_PASSWORD=', '').Trim().Trim('"', "'")
  $env:PGCONNECT_TIMEOUT = '30'

  # The rows only. The tables themselves are in supabase/migrations. Without auth.users nobody could get back to their own cases.
  $new = Join-Path $folder 'new.partial'
  & $tools.FullName 'host=aws-1-ap-southeast-1.pooler.supabase.com port=5432 user=postgres.rvynwrcclwltplbglfbz dbname=postgres sslmode=require' --format=custom --data-only --table='public.*' --table=auth.users --table=auth.identities --file=$new
  if ($LASTEXITCODE) { throw "pg_dump stopped with code $LASTEXITCODE." }

  # Read it back, so a broken file never counts as a copy.
  $list = & (Join-Path $tools.DirectoryName 'pg_restore.exe') --list $new
  if ($LASTEXITCODE) { throw 'The new copy cannot be read.' }
  foreach ($table in 'auth users', 'auth identities', 'public profiles', 'public entries', 'public todos', 'public duties') {
    if (-not ($list -match "TABLE DATA $table ")) { throw "The new copy has no $table." }
  }

  Move-Item -Force $new (Join-Path $folder "$(Get-Date -Format 'yyyy-MM-dd-HHmm').dump")
  Get-ChildItem $folder -Filter '*.dump' | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item
  Add-Content $log "$(Get-Date -Format 's') saved"
} catch {
  Add-Content $log "$(Get-Date -Format 's') FAILED $_"
  # One missed day is no news. A window opens when there is no copy of the last 3 days.
  $last = Get-ChildItem $folder -Filter '*.dump' | Sort-Object LastWriteTime | Select-Object -Last 1
  if (-not $last -or $last.LastWriteTime -lt (Get-Date).AddDays(-3)) {
    Add-Type -AssemblyName System.Windows.Forms
    [void][System.Windows.Forms.MessageBox]::Show("My Case Tracker has no new backup.`n`n$_`n`nSee $log", 'Backup failed')
  }
  exit 1
}
