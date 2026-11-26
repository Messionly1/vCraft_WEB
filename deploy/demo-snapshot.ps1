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
    $root = Join-Path $PSScriptRoot 'snapshots'
    $target = Join-Path $root $Name
    if (Test-Path -LiteralPath $target) { throw "Snapshot already exists: $Name" }
    $id = [guid]::NewGuid().ToString('N')
    $stage = Join-Path $root ".snapshot.$id"
    $dump = "/tmp/$id.dump"
    [IO.Directory]::CreateDirectory($stage) | Out-Null
    try {
        try {
            Invoke-Compose @('exec','-T','db','sh','-se','--',$dump) 'umask 077; pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f "$1"'
            Invoke-Compose @('cp',"db:$dump",(Join-Path $stage 'database.dump'))
        } finally {
            Invoke-Compose @('exec','-T','db','rm','-f',$dump)
        }
        Invoke-Compose @('run','--rm','--no-deps','-T','--user','0','-v',"${stage}:/snapshot",'--entrypoint','sh','api','-se') 'tar -cf /snapshot/uploads.tar -C "$UPLOAD_DIR" .'
        [IO.Directory]::Move($stage, $target)
        Write-Host "Created snapshot: $Name"
    } finally {
        if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
    }
} finally {
    Pop-Location
}
