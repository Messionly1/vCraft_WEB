# Run one Codex task in an isolated git worktree.
# Usage: .\tools\codex\run-task.ps1 -TaskId TASK-PROD-02 -Brief path\to\brief.md [-Install] [-Model gpt-6.2-astra]
param(
    [Parameter(Mandatory = $true)][string]$TaskId,
    [Parameter(Mandatory = $true)][string]$Brief,
    [switch]$Install,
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
$briefPath = (Resolve-Path $Brief).Path

New-Item -ItemType Directory -Force $logDir | Out-Null

if (-not (Test-Path $wt)) {
    git -C $repo show-ref --verify --quiet "refs/heads/$branch"
    if ($LASTEXITCODE -eq 0) { git -C $repo worktree add $wt $branch }
    else { git -C $repo worktree add -b $branch $wt $Base }
    if ($LASTEXITCODE -ne 0) { throw "git worktree add failed" }
}

# AGENTS.md must be visible to Codex even if it is not committed yet.
if (-not (Test-Path (Join-Path $wt "AGENTS.md"))) {
    Copy-Item (Join-Path $repo "AGENTS.md") (Join-Path $wt "AGENTS.md")
}

if ($Install -or -not (Test-Path (Join-Path $wt "node_modules"))) {
    Push-Location $wt
    try {
        npm ci *> (Join-Path $logDir "npm-ci.log")
        if ($LASTEXITCODE -ne 0) { throw "npm ci failed, see $logDir\npm-ci.log" }
    } finally { Pop-Location }
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$log = Join-Path $logDir "$stamp.log"
$last = Join-Path $logDir "$stamp.last.md"
Copy-Item $briefPath (Join-Path $logDir "$stamp.brief.md")

$codexArgs = @("exec", "-C", $wt, "-s", "workspace-write", "-o", $last)
if ($Model) { $codexArgs += @("-m", $Model) }
$codexArgs += "-"

Get-Content $briefPath -Raw -Encoding utf8 | & codex.cmd @codexArgs *> $log
$code = $LASTEXITCODE

Write-Output "exit=$code"
Write-Output "worktree=$wt"
Write-Output "branch=$branch"
Write-Output "log=$log"
Write-Output "last=$last"
git -C $wt status --short
