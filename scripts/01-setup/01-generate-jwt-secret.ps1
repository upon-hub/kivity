# Step 1: Generate JWT Secret for Backend (PowerShell)
# Usage: .\01-generate-jwt-secret.ps1

Write-Host "🔐 Step 1: Generating JWT Secret" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Generate random 32-byte secret
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
$SECRET = [Convert]::ToBase64String($bytes)

Write-Host "✅ Generated JWT Secret:" -ForegroundColor Green
Write-Host ""
Write-Host $SECRET -ForegroundColor Yellow
Write-Host ""
Write-Host "📝 Next Steps:" -ForegroundColor Cyan
Write-Host "1. Copy the secret above"
Write-Host "2. Add it to Render Dashboard → Environment Variables"
Write-Host "3. Variable name: JWT_SECRET"
Write-Host ""
