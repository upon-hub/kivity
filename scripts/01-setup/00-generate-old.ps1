# Generate JWT Secret (PowerShell)
Write-Host "Generating JWT Secret..." -ForegroundColor Cyan

# Generate random 32-byte secret
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
$SECRET = [Convert]::ToBase64String($bytes)

Write-Host ""
Write-Host "✅ Generated JWT Secret:" -ForegroundColor Green
Write-Host $SECRET -ForegroundColor Yellow
Write-Host ""
Write-Host "Add this to your Render environment variables as JWT_SECRET"
