#Requires -Version 5.1
<#
.SYNOPSIS
    Windows (PowerShell) equivalent of install.sh: prepares .env, starts the
    Docker Compose stack and seeds development data.

.NOTES
    Run from the project folder:
        powershell -ExecutionPolicy Bypass -File .\install.ps1
    Works with Windows PowerShell 5.1 and PowerShell 7+. No OpenSSL needed.
#>
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$ScriptDir   = $PSScriptRoot
$EnvFile     = Join-Path $ScriptDir '.env'
$EnvExample  = Join-Path $ScriptDir '.env.example'
$ComposeFile = Join-Path $ScriptDir 'docker-compose.yml'

if ($env:COMPOSE_PROJECT_NAME) {
    $ProjectName = $env:COMPOSE_PROJECT_NAME
} else {
    $ProjectName = (Split-Path -Leaf $ScriptDir).ToLowerInvariant()
}
$DbVolume = "${ProjectName}_postgres_data"

$Utf8NoBom   = New-Object System.Text.UTF8Encoding($false)
$Interactive = [Environment]::UserInteractive -and -not [Console]::IsInputRedirected

# ---------------------------------------------------------------- helpers ---

function Fail([string]$Message) {
    foreach ($line in ($Message -split "`n")) { [Console]::Error.WriteLine($line) }
    exit 1
}

# Native commands write progress to stderr; Windows PowerShell 5.1 would turn
# that into terminating errors under 'Stop', so run them under 'Continue'.
function Invoke-Native([string]$File, [string[]]$Arguments) {
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & $File @Arguments | Out-Host
        return $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $old
    }
}

function Test-Native([string]$File, [string[]]$Arguments) {
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & $File @Arguments *> $null
        return ($LASTEXITCODE -eq 0)
    } finally {
        $ErrorActionPreference = $old
    }
}

function Read-EnvLines {
    if (-not (Test-Path -LiteralPath $EnvFile)) { return ,@() }
    return ,[System.IO.File]::ReadAllLines($EnvFile)
}

# Always write LF line endings without a BOM so Docker Compose parses it cleanly.
function Write-EnvLines([string[]]$Lines) {
    $tmp  = "$EnvFile.tmp"
    $text = ($Lines -join "`n") + "`n"
    [System.IO.File]::WriteAllText($tmp, $text, $Utf8NoBom)
    Move-Item -LiteralPath $tmp -Destination $EnvFile -Force
}

function Set-EnvValue([string]$Key, [string]$Value) {
    # Keep every dotenv value on one physical line. This also removes a CR/LF
    # accidentally included when a Stripe key is pasted into the prompt.
    $Value = $Value -replace '[\r\n]', ''
    $escaped = $Value.Replace('\', '\\').Replace('"', '\"')
    $newLine = "$Key=`"$escaped`""
    $found   = $false
    $out     = New-Object System.Collections.Generic.List[string]
    foreach ($line in (Read-EnvLines)) {
        if ($line.StartsWith("$Key=")) {
            $out.Add($newLine)
            $found = $true
        } else {
            $out.Add($line)
        }
    }
    if (-not $found) { $out.Add($newLine) }
    Write-EnvLines $out.ToArray()
}

function Get-EnvValue([string]$Key) {
    $line = $null
    foreach ($l in (Read-EnvLines)) {
        if ($l.StartsWith("$Key=")) { $line = $l; break }
    }
    if ($null -eq $line) { return '' }
    $value = $line.Substring($Key.Length + 1)
    $comment = [regex]::Match($value, '\s#')
    if ($comment.Success) { $value = $value.Substring(0, $comment.Index) }
    if ($value.StartsWith('"')) { $value = $value.Substring(1) }
    if ($value.EndsWith('"'))   { $value = $value.Substring(0, $value.Length - 1) }
    return ($value -replace '\\(["\\])', '$1')
}

# Equivalent of grep -qE '^KEY=.+$'
function Test-EnvKeySet([string]$Key) {
    foreach ($line in (Read-EnvLines)) {
        if ($line.StartsWith("$Key=") -and $line.Length -gt ($Key.Length + 1)) { return $true }
    }
    return $false
}

function Test-EnvLineMatch([string]$Pattern) {
    foreach ($line in (Read-EnvLines)) {
        if ($line -match $Pattern) { return $true }
    }
    return $false
}

function New-RandomHex([int]$Bytes) {
    $buffer = New-Object byte[] $Bytes
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($buffer) } finally { $rng.Dispose() }
    return (($buffer | ForEach-Object { $_.ToString('x2') }) -join '')
}

function Read-EnvPrompt([string]$Key, [string]$Label, [string]$Default = '', [switch]$Secret) {
    if (-not $Interactive) { return }
    if ($Secret) {
        $secure = Read-Host -Prompt "$Label [leave blank to keep current]" -AsSecureString
        $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
        try {
            $answer = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
        } finally {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
        }
    } else {
        $answer = Read-Host -Prompt "$Label [$Default]"
    }
    if ($answer -eq '-') {
        Set-EnvValue $Key ''
    } elseif ($answer) {
        Set-EnvValue $Key $answer
    } elseif ($Default) {
        Set-EnvValue $Key $Default
    }
}

# Match init.sh's chmod 600 on Unix; restrict the ACL on Windows.
function Protect-EnvFile {
    if ([Environment]::OSVersion.Platform -ne [PlatformID]::Win32NT) {
        if (-not (Test-Native 'chmod' @('600', $EnvFile))) {
            Write-Warning "Could not restrict permissions on $EnvFile."
        }
        return
    }

    $user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
    if (-not (Test-Native 'icacls.exe' @($EnvFile, '/inheritance:r', '/grant:r', "${user}:(F)"))) {
        Write-Warning "Could not restrict permissions on $EnvFile."
    }
}

# ------------------------------------------------------------ preflight ---

if (-not (Get-Command docker -ErrorAction SilentlyContinue) -or
    -not (Test-Native 'docker' @('compose', 'version'))) {
    Fail 'Docker Desktop (with the Compose plugin) is required and must be running.'
}

if (-not (Test-Path -LiteralPath $ComposeFile) -or -not (Test-Path -LiteralPath $EnvExample)) {
    Fail "Expected docker-compose.yml and .env.example in $ScriptDir."
}

$HasDbVolume = Test-Native 'docker' @('volume', 'inspect', $DbVolume)

# Clear example-only payment credentials in an existing .env as well.
if ((Get-EnvValue 'STRIPE_SECRET_KEY') -eq 'sk_test_replace_me') {
    Set-EnvValue 'STRIPE_SECRET_KEY' ''
}
if ((Get-EnvValue 'STRIPE_WEBHOOK_SECRET') -eq 'whsec_replace_me') {
    Set-EnvValue 'STRIPE_WEBHOOK_SECRET' ''
}

# ------------------------------------------------------------- .env file ---

if (-not (Test-Path -LiteralPath $EnvFile)) {
    if ($HasDbVolume) {
        Fail ("Database volume $DbVolume already exists but .env is missing.`n" +
              "Restore the .env used to initialize it; a new password would lock the app out of that database.")
    }
    Copy-Item -LiteralPath $EnvExample -Destination $EnvFile
    Set-EnvValue 'SESSION_SECRET'         (New-RandomHex 48)
    Set-EnvValue 'TWO_FACTOR_HMAC_SECRET' (New-RandomHex 32)
    Set-EnvValue 'SEED_PASSWORD'          (New-RandomHex 16)
    # Remove example credentials so users can opt in to SMTP and Stripe below.
    foreach ($key in 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'CONTACT_EMAIL',
                     'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET') {
        Set-EnvValue $key ''
    }
    Write-Host "Created $EnvFile from .env.example with generated local secrets."
} else {
    Write-Host "Keeping existing $EnvFile."
    if (Test-EnvLineMatch '^SESSION_SECRET="long-secret-aleatoire"$') {
        Set-EnvValue 'SESSION_SECRET' (New-RandomHex 48)
    }
    if (Test-EnvLineMatch '^TWO_FACTOR_HMAC_SECRET="secret-aleatoire"') {
        Set-EnvValue 'TWO_FACTOR_HMAC_SECRET' (New-RandomHex 32)
    }
    if (Test-EnvLineMatch '^SEED_PASSWORD="remplacer-avec-un-long-mot-de-passe-seed"') {
        Set-EnvValue 'SEED_PASSWORD' (New-RandomHex 16)
    }
}

foreach ($key in 'POSTGRES_DB', 'POSTGRES_USER', 'POSTGRES_PASSWORD') {
    if (-not (Test-EnvKeySet $key) -and $HasDbVolume) {
        Fail ("$EnvFile is missing $key while $DbVolume already exists.`n" +
              "Set the original PostgreSQL credentials in .env before continuing.")
    }
}

if (-not $HasDbVolume) {
    if (-not (Test-EnvKeySet 'POSTGRES_DB'))       { Set-EnvValue 'POSTGRES_DB' 'ashes_and_steam' }
    if (-not (Test-EnvKeySet 'POSTGRES_USER'))     { Set-EnvValue 'POSTGRES_USER' 'ashes' }
    if (-not (Test-EnvKeySet 'POSTGRES_PASSWORD')) { Set-EnvValue 'POSTGRES_PASSWORD' 'ashes_dev_password' }
}

if (-not (Test-EnvKeySet 'FRONTEND_PORT'))     { Set-EnvValue 'FRONTEND_PORT' '8080' }
if (-not (Test-EnvKeySet 'PUBLIC_APP_ORIGIN')) { Set-EnvValue 'PUBLIC_APP_ORIGIN' 'http://localhost:8080' }

# ---------------------------------------------------------- interactive ---

if ($Interactive) {
    Write-Host ''
    Write-Host 'Configure the values for this local Docker setup. Press Enter to keep the shown value; enter - to clear an optional value.'
    if (-not $HasDbVolume) {
        Read-EnvPrompt 'POSTGRES_DB'       'PostgreSQL database name' (Get-EnvValue 'POSTGRES_DB')
        Read-EnvPrompt 'POSTGRES_USER'     'PostgreSQL user'          (Get-EnvValue 'POSTGRES_USER')
        Read-EnvPrompt 'POSTGRES_PASSWORD' 'PostgreSQL password'      (Get-EnvValue 'POSTGRES_PASSWORD') -Secret
    } else {
        Write-Host "Keeping PostgreSQL credentials because database volume $DbVolume already exists."
    }
    Read-EnvPrompt 'FRONTEND_PORT'     'App port on this computer' (Get-EnvValue 'FRONTEND_PORT')
    Read-EnvPrompt 'PUBLIC_APP_ORIGIN' 'Public app origin (for example http://localhost:8080)' (Get-EnvValue 'PUBLIC_APP_ORIGIN')

    Write-Host ''
    Write-Host 'Stripe is optional. Enter Stripe test keys to enable test payments; leave blank to keep the current value.'
    Read-EnvPrompt 'STRIPE_SECRET_KEY'     'Stripe secret key (sk_test_...)'           (Get-EnvValue 'STRIPE_SECRET_KEY') -Secret
    Read-EnvPrompt 'STRIPE_WEBHOOK_SECRET' 'Stripe webhook signing secret (whsec_...)' (Get-EnvValue 'STRIPE_WEBHOOK_SECRET') -Secret
    Read-EnvPrompt 'STRIPE_CURRENCY'       'Stripe currency'                           (Get-EnvValue 'STRIPE_CURRENCY')

    Write-Host ''
    Write-Host 'SMTP is optional. Enter your mail server settings to enable e-mail and 2FA delivery.'
    Read-EnvPrompt 'SMTP_HOST'     'SMTP host'                     (Get-EnvValue 'SMTP_HOST')
    Read-EnvPrompt 'SMTP_PORT'     'SMTP port'                     (Get-EnvValue 'SMTP_PORT')
    Read-EnvPrompt 'SMTP_USER'     'SMTP username'                 (Get-EnvValue 'SMTP_USER')
    Read-EnvPrompt 'SMTP_PASS'     'SMTP password / app password'  (Get-EnvValue 'SMTP_PASS') -Secret
    Read-EnvPrompt 'SMTP_FROM'     'Sender e-mail address'         (Get-EnvValue 'SMTP_FROM')
    Read-EnvPrompt 'CONTACT_EMAIL' 'Contact form recipient e-mail' (Get-EnvValue 'CONTACT_EMAIL')
}

$seedPassword = Get-EnvValue 'SEED_PASSWORD'
if ($seedPassword.Length -lt 12) {
    $seedPassword = New-RandomHex 16
    if ($seedPassword.Length -lt 12) {
        Fail 'Failed to generate a valid SEED_PASSWORD.'
    }
    Set-EnvValue 'SEED_PASSWORD' $seedPassword
    Write-Host 'SEED_PASSWORD was missing or too short; generated a new development seed password.'
}
# Make the validated .env value win over any stale SEED_PASSWORD exported by the shell.
$env:SEED_PASSWORD = $seedPassword
$frontendPort = Get-EnvValue 'FRONTEND_PORT'
if (-not $frontendPort) { $frontendPort = '8080' }

Protect-EnvFile

# ---------------------------------------------------------------- docker ---

$compose = @('compose', '--env-file', $EnvFile, '--project-directory', $ScriptDir, '-f', $ComposeFile)

function Show-ComposeDiagnostics([string[]]$ComposeArgs, [string[]]$Services) {
    [Console]::Error.WriteLine('Recent Docker Compose service status and logs follow:')
    Invoke-Native 'docker' ($ComposeArgs + @('ps', '-a')) | Out-Null
    Invoke-Native 'docker' (($ComposeArgs + @('logs', '--no-color', '--tail', '80')) + $Services) | Out-Null
}

if (-not (Test-Native 'docker' ($compose + @('config', '--quiet')))) {
    Invoke-Native 'docker' ($compose + @('config', '--quiet')) | Out-Null
    Fail "Compose configuration is invalid. Check the values in $EnvFile."
}

Write-Host 'Building and starting the app, database, and migrations...'
if ((Invoke-Native 'docker' ($compose + @('up', '--build', '-d'))) -ne 0) {
    Show-ComposeDiagnostics $compose @('db', 'migrate', 'backend')
    Fail 'docker compose up failed.'
}

Write-Host 'Seeding development accounts and sample data...'
$seedArgs = $compose + @('run', '--rm', '--no-deps', 'backend',
                         './node_modules/.bin/prisma', 'db', 'seed', '--config', 'prisma7.config.ts')
if ((Invoke-Native 'docker' $seedArgs) -ne 0) {
    Show-ComposeDiagnostics $compose @('db', 'migrate', 'backend')
    Fail 'Seeding failed.'
}

$composeCmd = "docker compose --env-file `"$EnvFile`" --project-directory `"$ScriptDir`" -f `"$ComposeFile`""

Write-Host @"

The app is available at http://localhost:$frontendPort.
Seeded account emails: user@seed.ashes-and-steam.local, editor@seed.ashes-and-steam.local, admin@seed.ashes-and-steam.local
Their password is the SEED_PASSWORD value in $EnvFile.
Configure SMTP and Stripe values there if you need e-mail or Stripe payments.
"@
Write-Host "To view logs: $composeCmd logs -f"
Write-Host "To stop the containers: $composeCmd down"
