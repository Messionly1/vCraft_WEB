param(
    [ValidatePattern('^[A-Za-z0-9_-]+$')]
    [string]$Name = 'initial'
)

$ErrorActionPreference = 'Stop'
function Invoke-Compose([string[]]$Command, [string]$ShellInput) {
    $ErrorActionPreference = 'Continue'
    if ($ShellInput) {
        # PS 5.1 writes piped stdin with the console input encoding; a UTF-8 BOM there breaks sh.
        $OutputEncoding = New-Object System.Text.UTF8Encoding $false
        $previous = [Console]::InputEncoding
        try {
            [Console]::InputEncoding = $OutputEncoding
            # Keep PowerShell's trailing CRLF in a shell comment.
            ($ShellInput + "`n#") | docker compose -f docker-compose.prod.yml @Command
        } finally {
            [Console]::InputEncoding = $previous
        }
    } else {
        docker compose -f docker-compose.prod.yml @Command
    }
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose failed (exit $LASTEXITCODE)." }
}

Push-Location (Join-Path $PSScriptRoot '..')
try {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $snapshot = Join-Path (Join-Path $PSScriptRoot 'snapshots') $Name
    foreach ($file in 'database.dump','uploads.tar') {
        $path = Join-Path $snapshot $file
        if (!(Test-Path -LiteralPath $path -PathType Leaf) -or (Get-Item -LiteralPath $path).Length -eq 0) {
            throw "Missing or incomplete snapshot: $Name"
        }
    }

    $dump = '/tmp/' + [guid]::NewGuid().ToString('N') + '.dump'
    try {
        Invoke-Compose @('cp',(Join-Path $snapshot 'database.dump'),"db:$dump")
        Invoke-Compose @('stop','api','web')
        Invoke-Compose @('exec','-T','db','sh','-se') 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SET client_min_messages = warning; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public AUTHORIZATION pg_database_owner;"'
        Invoke-Compose @('exec','-T','db','sh','-se','--',$dump) 'pg_restore --clean --if-exists --no-owner --single-transaction -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$1"'
    } finally {
        Invoke-Compose @('exec','-T','db','rm','-f',$dump)
    }
    Invoke-Compose @('run','--rm','--no-deps','-T','--user','0','-v',"${snapshot}:/snapshot:ro",'--entrypoint','sh','api','-se') 'cd "${UPLOAD_DIR:?}"; find . -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +; tar -xf /snapshot/uploads.tar'
    Invoke-Compose @('exec','-T','redis','redis-cli','-e','FLUSHALL')
    Invoke-Compose @('up','-d','--wait','api','web')
    $url = Invoke-Compose @('exec','-T','api','printenv','PUBLIC_BASE_URL')
    curl.exe -fsS --retry 5 --retry-connrefused ($url.TrimEnd('/') + '/api/v1/health')
    if ($LASTEXITCODE -ne 0) { throw "Health check failed (exit $LASTEXITCODE)." }
    Write-Host ("`nRestored {0} in {1:F1} seconds." -f $Name, $timer.Elapsed.TotalSeconds)
} finally {
    Pop-Location
}
