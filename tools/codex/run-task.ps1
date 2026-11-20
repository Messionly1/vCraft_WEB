# Run one Codex task in an isolated git worktree, then check the changed files against the brief's scope.
# New task:  .\tools\codex\run-task.ps1 -TaskId TASK-PROD-02 -Brief brief.md [-Install] [-Model gpt-6.2-astra]
# Fix round: .\tools\codex\run-task.ps1 -TaskId TASK-PROD-02 -Brief fix.md -Resume   (continues the same Codex session)
# Cleanup:   .\tools\codex\run-task.ps1 -TaskId TASK-PROD-02 -Remove                  (deletes worktree, branch, logs)
param(
    [Parameter(Mandatory = $true)][string]$TaskId,
    [string]$Brief = "",
    [switch]$Resume,
    [switch]$Install,
    [switch]$Remove,
    [string]$Model = "",
    [string]$Base = "main"
)
$ErrorActionPreference = "Stop"

if ($TaskId -notmatch '^TASK-([A-Z]+)-\d+$') { throw "TaskId must look like TASK-MOD-01" }
$mod = $Matches[1].ToLower()
$repo = (git rev-parse --show-toplevel).Trim()
$wtRoot = Join-Path (Split-Path $repo -Parent) "vcraft-wt"
$wt = Join-Path $wtRoot $TaskId
$branch = "feat/$mod-$TaskId"
$logDir = Join-Path $wtRoot "_logs\$TaskId"
$sessionFile = Join-Path $logDir "session.txt"

if ($Remove) {
    if (Test-Path $wt) { git -C $repo worktree remove --force $wt }
    if (Test-Path $wt) { Remove-Item -Recurse -Force $wt }  # git may leave node_modules behind on Windows
    git -C $repo worktree prune
    git -C $repo show-ref --verify --quiet "refs/heads/$branch"
    if ($LASTEXITCODE -eq 0) { git -C $repo branch -D $branch }
    if (Test-Path $logDir) { Remove-Item -Recurse -Force $logDir }
    Write-Output "removed $TaskId"
    exit 0
}

if (-not $Brief) { throw "-Brief is required" }
$briefPath = (Resolve-Path $Brief).Path
New-Item -ItemType Directory -Force $logDir | Out-Null

# One run per task at a time: a second run on the same worktree would race the first.
$lock = Join-Path $logDir "run.lock"
try { $lockStream = [System.IO.File]::Open($lock, 'OpenOrCreate', 'ReadWrite', 'None') }
catch { throw "Another run of $TaskId is in progress ($lock)" }

if (-not (Test-Path $wt)) {
    if ($Resume) { throw "No worktree for $TaskId; run without -Resume first" }
    git -C $repo show-ref --verify --quiet "refs/heads/$branch"
    if ($LASTEXITCODE -eq 0) { git -C $repo worktree add $wt $branch }
    else { git -C $repo worktree add -b $branch $wt $Base }
    if ($LASTEXITCODE -ne 0) { throw "git worktree add failed" }
}

# AGENTS.md must be visible to Codex even if it is not on $Base yet.
$agents = Join-Path $wt "AGENTS.md"
if (-not (Test-Path $agents)) { Copy-Item (Join-Path $repo "AGENTS.md") $agents }
cmd /c "git -C `"$wt`" ls-files --error-unmatch AGENTS.md >nul 2>&1"  # via cmd: PS 5.1 + Stop turns git stderr into a terminating error
$copiedAgents = ($LASTEXITCODE -ne 0)

if ($Install -or -not (Test-Path (Join-Path $wt "node_modules"))) {
    cmd /c "cd /d `"$wt`" && npm ci > `"$logDir\npm-ci.log`" 2>&1"
    if ($LASTEXITCODE -ne 0) { throw "npm ci failed, see $logDir\npm-ci.log" }
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$log = Join-Path $logDir "$stamp.log"
$last = Join-Path $logDir "$stamp.last.md"
Copy-Item $briefPath (Join-Path $logDir "$stamp.brief.md")
$m = if ($Model) { "-m $Model" } else { "" }

# cmd redirection passes the brief bytes unchanged (UTF-8) and writes a UTF-8 log.
if ($Resume) {
    if (-not (Test-Path $sessionFile)) { throw "No session id saved for $TaskId" }
    $sid = (Get-Content $sessionFile -Raw).Trim()
    $cmdline = "cd /d `"$wt`" && codex.cmd exec resume $m -c sandbox_mode=`"workspace-write`" -o `"$last`" $sid - < `"$briefPath`" > `"$log`" 2>&1"
} else {
    $cmdline = "codex.cmd exec $m -C `"$wt`" -s workspace-write -o `"$last`" - < `"$briefPath`" > `"$log`" 2>&1"
}
cmd /c $cmdline
$code = $LASTEXITCODE

$sidMatch = Select-String -Path $log -Pattern 'session id:\s*([0-9a-fA-F-]{36})' | Select-Object -First 1
if ($sidMatch -and -not $Resume) { $sidMatch.Matches[0].Groups[1].Value | Set-Content -Encoding ascii $sessionFile }

# Scope check: every changed file must match a pattern under "## Allowed files" in the original brief.
# Scope = the most recent brief that has an "## Allowed files" section (fix briefs usually don't).
$firstBrief = Get-ChildItem $logDir -Filter "*.brief.md" | Sort-Object Name -Descending |
    Where-Object { Select-String -Path $_.FullName -Pattern '^##\s+Allowed files' -Quiet } | Select-Object -First 1
$allowed = @()
$inSection = $false
foreach ($line in Get-Content $firstBrief.FullName -Encoding utf8) {
    if ($line -match '^##\s') { $inSection = $line -match '^##\s+Allowed files' ; continue }
    if (-not $inSection -or $line -notmatch '^\s*-\s+') { continue }
    # Every `backticked` path on the bullet counts (a bullet may list several); else the first word.
    $ticked = [regex]::Matches($line, '`([^`\s]+)`') | ForEach-Object { $_.Groups[1].Value }
    if ($ticked) { $allowed += $ticked } elseif ($line -match '^\s*-\s+(\S+)') { $allowed += $Matches[1] }
}
$protected = @("docs/*", "apps/api/prisma/schema.prisma", "CLAUDE.md", "context.md", "AGENTS.md", ".github/*",
    "package.json", "package-lock.json", "*/package.json", "tsconfig*.json", "*/tsconfig*.json", "eslint.config.mjs",
    "docker-compose*.yml", "*.gen.ts")
$changed = git -C $wt status --porcelain -uall | ForEach-Object { $_.Substring(3).Trim('"') -replace '^.* -> ', '' }
if ($copiedAgents) { $changed = $changed | Where-Object { $_ -ne "AGENTS.md" } }
$violations = @()
foreach ($f in $changed) {
    $isProtected = ($protected | Where-Object { $f -like $_ }).Count -gt 0
    $isAllowed = ($allowed | Where-Object { $f -like $_ }).Count -gt 0
    if ($isProtected -or -not $isAllowed) { $violations += $(if ($isProtected) { "PROTECTED $f" } else { "OUTSIDE $f" }) }
}

Write-Output "exit=$code"
Write-Output "worktree=$wt"
Write-Output "last=$last"
Write-Output "changed=$(@($changed).Count) files"
$changed | ForEach-Object { Write-Output "  $_" }
if ($violations.Count -eq 0) { Write-Output "SCOPE OK" } else { Write-Output "SCOPE VIOLATIONS:"; $violations | ForEach-Object { Write-Output "  $_" } }
$tokens = Select-String -Path $log -Pattern '^tokens used' -Context 0, 1 | Select-Object -Last 1
if ($tokens) { Write-Output "codex_tokens=$($tokens.Context.PostContext[0].Trim())" }
$lockStream.Close()
