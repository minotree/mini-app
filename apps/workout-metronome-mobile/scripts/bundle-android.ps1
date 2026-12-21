$ErrorActionPreference = 'Stop'
$appDirectory = Split-Path -Parent $PSScriptRoot
$signingDirectory = Join-Path $appDirectory '.signing'
$passwordPath = Join-Path $signingDirectory 'upload-password.dpapi'
$keyStore = Join-Path $signingDirectory 'upload.jks'

if (!(Test-Path -LiteralPath $passwordPath) -or !(Test-Path -LiteralPath $keyStore)) {
    throw 'The local Play upload keystore and password file are required. See AGENTS.md.'
}

Push-Location $appDirectory
try {
    pnpm.cmd run android:sync
    if ($LASTEXITCODE -ne 0) { throw 'Android asset sync failed.' }

    $password = Get-Content -LiteralPath $passwordPath | ConvertTo-SecureString
    $credential = New-Object System.Management.Automation.PSCredential('play-upload', $password)
    $env:METRONOME_UPLOAD_STORE = $keyStore
    $env:METRONOME_UPLOAD_PASSWORD = $credential.GetNetworkCredential().Password

    Set-Location (Join-Path $appDirectory 'android')
    .\gradlew.bat --no-daemon bundleRelease
    if ($LASTEXITCODE -ne 0) { throw 'Android release bundle build failed.' }
} finally {
    Remove-Item Env:METRONOME_UPLOAD_STORE, Env:METRONOME_UPLOAD_PASSWORD -ErrorAction SilentlyContinue
    Pop-Location
}
