param(
  [string]$ProjectRef
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $ProjectRoot '.env'
Set-Location $ProjectRoot

if (-not $ProjectRef) {
  if (Test-Path -LiteralPath $envFile) {
    $supabaseUrl = ((Get-Content -LiteralPath $envFile | Where-Object { $_ -match '^VITE_SUPABASE_URL=' } | Select-Object -First 1) -replace '^VITE_SUPABASE_URL=', '').Trim().Trim('"').Trim("'")
    if ($supabaseUrl -match '^https://([a-z0-9]+)\.supabase\.co/?$') { $ProjectRef = $Matches[1] }
  }
}

if ($ProjectRef -notmatch '^[a-z0-9]{20}$') {
  throw 'Pass the 20-character Supabase project ref, or set VITE_SUPABASE_URL in .env.'
}

$keyMode = (Read-Host 'Razorpay key mode: TEST or LIVE').Trim().ToUpperInvariant()
if ($keyMode -notin @('TEST', 'LIVE')) { throw 'Enter TEST or LIVE.' }
$keyPrefix = if ($keyMode -eq 'LIVE') { 'rzp_live_' } else { 'rzp_test_' }
$keyId = Read-Host "Razorpay $keyMode Key Id ($keyPrefix...)"
if ($keyId -notmatch "^$([regex]::Escape($keyPrefix))[A-Za-z0-9]+$") {
  throw "A Razorpay $keyMode Key Id is required."
}

if ($keyMode -eq 'LIVE') {
  $liveConfirmation = Read-Host 'Type LIVE to confirm these keys will charge real customers'
  if ($liveConfirmation -cne 'LIVE') { throw 'Live deployment cancelled.' }
}

$keySecretSecure = Read-Host "Razorpay $keyMode Key Secret (input hidden)" -AsSecureString
$webhookSecretSecure = Read-Host 'Webhook secret (input hidden; use the same value in Razorpay)' -AsSecureString
if ($keySecretSecure.Length -eq 0 -or $webhookSecretSecure.Length -lt 16) {
  throw 'The Key Secret must not be empty; the webhook secret must be at least 16 characters.'
}

$defaultOrigin = 'https://suryasetu-l93p.netlify.app'
if ($envFile -and (Test-Path -LiteralPath $envFile)) {
  $publicUrl = ((Get-Content -LiteralPath $envFile | Where-Object { $_ -match '^VITE_PUBLIC_URL=' } | Select-Object -First 1) -replace '^VITE_PUBLIC_URL=', '').Trim().Trim('"').Trim("'")
  if ($publicUrl -match '^https://[^/]+/?$') { $defaultOrigin = $publicUrl.TrimEnd('/') }
}
$originInput = Read-Host "Public website origin(s), comma-separated [$defaultOrigin]"
if (-not $originInput.Trim()) { $originInput = $defaultOrigin }
$origins = @($originInput.Split(',') | ForEach-Object { $_.Trim().TrimEnd('/') } | Where-Object { $_ })
if ($origins.Count -eq 0) { throw 'At least one HTTPS website origin is required.' }
foreach ($origin in $origins) {
  $uri = $null
  if (-not [Uri]::TryCreate($origin, [UriKind]::Absolute, [ref]$uri) -or
      $uri.Scheme -ne 'https' -or $uri.AbsolutePath -ne '/' -or $uri.Query -or $uri.Fragment) {
    throw "Invalid website origin: $origin. Enter HTTPS origins only, without a path."
  }
}

$npx = Get-Command npx.cmd -ErrorAction SilentlyContinue
if (-not $npx) { throw 'Node.js npx.cmd was not found. Install Node.js 22 or newer and reopen PowerShell.' }

function ConvertTo-PlainText([System.Security.SecureString]$Value) {
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

$keySecret = ConvertTo-PlainText $keySecretSecure
$webhookSecret = ConvertTo-PlainText $webhookSecretSecure
$tempFile = Join-Path $env:TEMP ("suryasetu-payments-" + [Guid]::NewGuid().ToString('N') + '.env')
try {
  New-Item -ItemType File -Path $tempFile | Out-Null
  $acl = New-Object System.Security.AccessControl.FileSecurity
  $acl.SetAccessRuleProtection($true, $false)
  $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
  $rule = New-Object System.Security.AccessControl.FileSystemAccessRule(
    $sid, [System.Security.AccessControl.FileSystemRights]::FullControl, [System.Security.AccessControl.AccessControlType]::Allow)
  $acl.AddAccessRule($rule)
  Set-Acl -LiteralPath $tempFile -AclObject $acl

  $contents = "RAZORPAY_KEY_ID=$keyId`nRAZORPAY_KEY_SECRET=$keySecret`nRAZORPAY_WEBHOOK_SECRET=$webhookSecret`nALLOWED_ORIGINS=$($origins -join ',')`n"
  [System.IO.File]::WriteAllText($tempFile, $contents, (New-Object System.Text.UTF8Encoding($false)))

  & $npx.Source --yes supabase@3.1.0 secrets set "--remote=$ProjectRef" --env-file $tempFile --yes
  if ($LASTEXITCODE -ne 0) { throw 'Could not set Supabase secrets. Confirm Supabase CLI login and project access.' }

  foreach ($functionName in @('create-order', 'verify-payment', 'razorpay-webhook')) {
    & $npx.Source --yes supabase@3.1.0 functions deploy $functionName "--remote=$ProjectRef" --use-api --no-verify-jwt --yes
    if ($LASTEXITCODE -ne 0) { throw "Deployment failed for $functionName." }
  }
}
finally {
  if (Test-Path -LiteralPath $tempFile) { Remove-Item -LiteralPath $tempFile -Force }
  $keySecret = $null
  $webhookSecret = $null
  $contents = $null
}

Write-Output ''
Write-Output "Payment functions deployed with $keyMode Razorpay keys."
if ($keyMode -eq 'LIVE') { $dashboardMode = 'Live' } else { $dashboardMode = 'Test' }
Write-Output "In Razorpay $dashboardMode mode, add webhook URL: https://$ProjectRef.supabase.co/functions/v1/razorpay-webhook"
Write-Output 'Enable payment.captured and order.paid events, and use the webhook secret entered above.'
if ($keyMode -eq 'LIVE') {
  Write-Output 'Make a small real payment yourself and verify the plan and payment history before announcing checkout.'
} else {
  Write-Output 'Make a test payment and verify the plan and payment history before switching to LIVE.'
}
