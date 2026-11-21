# Run typecheck, lint, test quietly; print one line per step, and only the tail of a failing step.
# Usage: .\tools\codex\verify.ps1 [-Path <worktree>] [-Tail 40]
param([string]$Path = ".", [int]$Tail = 40)
$ErrorActionPreference = "Continue"
$logDir = Join-Path ([System.IO.Path]::GetTempPath()) "vcraft-verify"
New-Item -ItemType Directory -Force $logDir | Out-Null
$failed = 0
Push-Location $Path
try {
    foreach ($step in @("typecheck", "lint", "test")) {
        $log = Join-Path $logDir "$step.log"
        npm run $step *> $log
        if ($LASTEXITCODE -eq 0) { Write-Output "PASS $step" }
        else {
            $failed++
            Write-Output "FAIL $step (full log: $log)"
            Get-Content $log -Tail $Tail
        }
    }
} finally { Pop-Location }
exit $failed
