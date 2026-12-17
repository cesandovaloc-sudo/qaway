<#
.SYNOPSIS
  Configura de forma segura (fuera del repo) las credenciales E2E transversales del Qaway Hub.
  Guarda los datos en %USERPROFILE%\.qaway-e2e\credentials.env (nunca dentro del repositorio Git).
#>
$ErrorActionPreference = 'Stop'

$vaultDir = Join-Path $env:USERPROFILE '.qaway-e2e'
$authDir  = Join-Path $vaultDir 'auth'
$envFile  = Join-Path $vaultDir 'credentials.env'

New-Item -ItemType Directory -Force -Path $vaultDir, $authDir | Out-Null

# Cargar valores previos si ya existen para no sobrescribir lo que el usuario deje en blanco
$vars = [ordered]@{}
if (Test-Path $envFile) {
    Get-Content $envFile -Encoding UTF8 | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith('#') -and $line -match '^([A-Za-z0-9_]+)=(.*)$') {
            $vars[$matches[1]] = $matches[2]
        }
    }
}

function Read-SecretPlain([string]$prompt) {
    $sec = Read-Host -Prompt $prompt -AsSecureString
    if (-not $sec -or $sec.Length -eq 0) { return '' }
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

function Set-RoleCredentials([string]$prefix, [string]$label) {
    Write-Host ""
    Write-Host "=== $label ===" -ForegroundColor Cyan
    $emailKey = "${prefix}_EMAIL"
    $passKey  = "${prefix}_PASS"
    $currentEmail = if ($vars.Contains($emailKey)) { $vars[$emailKey] } else { '' }
    $emailPrompt = if ($currentEmail) { "Correo ($currentEmail) [Enter para conservar]" } else { "Correo (Enter para omitir)" }
    $email = Read-Host -Prompt $emailPrompt
    if ($email.Trim()) { $vars[$emailKey] = $email.Trim() }

    if ($vars.Contains($emailKey) -and $vars[$emailKey]) {
        $passPrompt = if ($vars.Contains($passKey)) { "Clave [Enter para conservar la actual]" } else { "Clave" }
        $pass = Read-SecretPlain $passPrompt
        if ($pass) { $vars[$passKey] = $pass }
    }
}

Write-Host "Boveda local E2E Qaway Hub -> $envFile" -ForegroundColor Green
Write-Host "(100% fuera del repo Git. Deja vacio lo que no quieras cambiar.)"

Set-RoleCredentials 'HUB_ADMIN_PLATAFORMA' 'Hub Global - Admin Plataforma'
Set-RoleCredentials 'ACADEMY_ADMIN_TENANT' 'Academy - Admin Tenant'
Set-RoleCredentials 'ACADEMY_TEACHER'      'Academy - Docente'
Set-RoleCredentials 'ACADEMY_STUDENT'      'Academy - Estudiante'

$lines = @('# Credenciales E2E locales de Qaway Hub (fuera del repo Git)')
foreach ($k in $vars.Keys) {
    $lines += "$k=$($vars[$k])"
}
Set-Content -Path $envFile -Value $lines -Encoding UTF8

Write-Host ""
Write-Host "Listo. Credenciales guardadas fuera del repo en: $envFile" -ForegroundColor Green
Write-Host "Sesiones storageState se guardaran en: $authDir" -ForegroundColor Green
