$ErrorActionPreference = 'Stop'

function Get-ArchiveHash([string] $path) {
    $stream = [IO.File]::OpenRead($path)
    try {
        $sha256 = [Security.Cryptography.SHA256]::Create()
        try {
            return [BitConverter]::ToString($sha256.ComputeHash($stream)).Replace('-', '')
        } finally {
            $sha256.Dispose()
        }
    } finally {
        $stream.Dispose()
    }
}

$version = '24.22.3'
$architectures = @{
    AMD64 = @{ Name = 'x64'; Hash = 'e612af99f626ab415ea225af6bce5c971feb448cb5cae250bb1c3fa50c5f7d9f' }
    ARM64 = @{ Name = 'arm64'; Hash = 'b3cc74a295b39d4f273271e96f58c06dd2b35757ca12abec64c7d0598b434f14' }
}
$architecture = $architectures[$env:PROCESSOR_ARCHITECTURE]
if ($env:PROCESSOR_ARCHITEW6432) {
    $architecture = $architectures[$env:PROCESSOR_ARCHITEW6432]
}
if (-not $architecture) {
    throw 'Install a compatible Node.js distribution with npm, then run setup.bat again.'
}

$root = Join-Path $PSScriptRoot '..\.tools'
$archiveName = "node-v$version-win-$($architecture.Name)"
$archive = Join-Path $root "$archiveName.zip"
$destination = Join-Path $root 'node'
New-Item -Type Directory -Path $root -Force | Out-Null
if ((Test-Path $archive) -and (Get-ArchiveHash $archive) -eq $architecture.Hash) {
    Write-Host 'Using verified portable Node.js archive.'
} else {
    Write-Host "Downloading portable Node.js $version ($($architecture.Name))..."
    curl.exe -fSL --retry 2 --max-time 120 "https://nodejs.org/dist/v$version/$archiveName.zip" -o $archive
    if ($LASTEXITCODE -ne 0) { throw 'Could not download portable Node.js.' }
    if ((Get-ArchiveHash $archive) -ne $architecture.Hash) {
        throw 'Portable Node.js archive failed SHA-256 verification.'
    }
}

New-Item -Type Directory -Path $destination -Force | Out-Null
tar.exe -xf $archive -C $destination --strip-components 1
if ($LASTEXITCODE -ne 0) { throw 'Could not extract portable Node.js.' }
& (Join-Path $destination 'node.exe') --version
if ($LASTEXITCODE -ne 0) { throw 'Portable Node.js failed to start.' }
& (Join-Path $destination 'npm.cmd') --version
if ($LASTEXITCODE -ne 0) { throw 'Portable npm failed to start.' }
New-Item -Type File -Path (Join-Path $destination 'ready') -Force | Out-Null
