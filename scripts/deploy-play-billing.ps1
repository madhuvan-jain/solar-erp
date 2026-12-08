param(
  [string]$ProjectRef,
  [string]$ServiceAccountJson
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $ProjectRoot '.env'
Set-Location $ProjectRoot

if (-not $ProjectRef -and (Test-Path -LiteralPath $envFile)) {
  $supabaseUrl = ((Get-Content -LiteralPath $envFile | Where-Object { $_ -match '^VITE_SUPABASE_URL=' } | Select-Object -First 1) -replace '^VITE_SUPABASE_URL=', '').Trim().Trim('"').Trim("'")
  if ($supabaseUrl -match '^https://([a-z0-9]+)\.supabase\.co/?$') { $ProjectRef = $Matches[1] }
}
if ($ProjectRef -notmatch '^[a-z0-9]{20}$') {
  throw 'Pass the 20-character Supabase project ref, or set VITE_SUPABASE_URL in .env.'
}

if (-not $ServiceAccountJson) { $ServiceAccountJson = Read-Host 'Path to the Google Play service-account JSON file' }
if (-not (Test-Path -LiteralPath $ServiceAccountJson -PathType Leaf)) { throw 'The service-account JSON file was not found.' }
$serviceAccountText = [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $ServiceAccountJson))
try {
  $serviceAccount = $serviceAccountText | ConvertFrom-Json
} catch {
  throw 'The service-account file is not valid JSON.'
}
if ($serviceAccount.type -ne 'service_account' -or
    -not $serviceAccount.client_email -or
    -not $serviceAccount.private_key) {
  throw 'The file must be a Google Cloud service-account JSON with a client_email and private_key.'
}

$npx = Get-Command npx.cmd -ErrorAction SilentlyContinue
if (-not $npx) { throw 'Node.js npx.cmd was not found. Install Node.js 22 or newer and reopen PowerShell.' }

$encodedAccount = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($serviceAccountText))
$tempFile = Join-Path $env:TEMP ("suryasetu-play-billing-" + [Guid]::NewGuid().ToString('N') + '.env')
try {
  New-Item -ItemType File -Path $tempFile | Out-Null
  $acl = New-Object System.Security.AccessControl.FileSecurity
  $acl.SetAccessRuleProtection($true, $false)
  $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $rule = New-Object System.Security.AccessControl.FileSystemAccessRule(
    $sid, [System.Security.AccessControl.FileSystemRights]::FullControl, [System.Security.AccessControl.AccessControlType]::Allow)
  $acl.AddAccessRule($rule)
  Set-Acl -LiteralPath $tempFile -AclObject $acl
  $contents = "GOOGLE_PLAY_SERVICE_ACCOUNT_B64=$encodedAccount`nGOOGLE_PLAY_PACKAGE_NAME=in.suryasetu.erp`n"
  [System.IO.File]::WriteAllText($tempFile, $contents, (New-Object System.Text.UTF8Encoding($false)))

  & $npx.Source --yes supabase@3.1.0 secrets set "--remote=$ProjectRef" --env-file $tempFile --yes
  if ($LASTEXITCODE -ne 0) { throw 'Could not set Play Billing secrets. Confirm Supabase CLI login and project access.' }

  & $npx.Source --yes supabase@3.1.0 functions deploy verify-play-purchase "--remote=$ProjectRef" --use-api --no-verify-jwt --yes
  if ($LASTEXITCODE -ne 0) { throw 'Deployment failed for verify-play-purchase.' }
}
finally {
  if (Test-Path -LiteralPath $tempFile) { Remove-Item -LiteralPath $tempFile -Force }
  $serviceAccountText = $null
  $serviceAccount = $null
  $encodedAccount = $null
  $contents = $null
}

Write-Output ''
Write-Output 'Google Play purchase verification is deployed for package in.suryasetu.erp.'
Write-Output 'Create the one-time products 1m, 3m, 6m, and 12m in Play Console with prices matching the app plans.'
Write-Output 'Install the AAB from a Play testing track to exercise Google Play Billing.'
