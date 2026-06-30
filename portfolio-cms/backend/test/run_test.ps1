param(
  [string]$SessionId = [guid]::NewGuid().Guid,
  [string]$Message = "Hello from automated test",
  [string[]]$Files = @("test/test-upload.txt"),
  [string]$ApiBase = "http://127.0.0.1:5000/api/chat"
)

Write-Host "Using SessionId: $SessionId"

# Upload files (if any)
if ($Files -and $Files.Count -gt 0) {
  foreach ($f in $Files) {
    if (-not (Test-Path $f)) { Write-Warning "File not found: $f"; continue }
    Write-Host "Uploading $f ..."
    try {
      $form = @{ sessionId = $SessionId; files = Get-Item $f }
      $res = Invoke-RestMethod -Uri "$ApiBase/upload" -Method Post -Form $form -ErrorAction Stop
      Write-Host "Upload response:`n" ($res | ConvertTo-Json -Depth 3)
    } catch {
      Write-Error ("Upload failed for {0}: {1}" -f $f, $_)
    }
  }
}

# Send message
try {
  $payload = @{ sessionId = $SessionId; message = $Message }
  $res = Invoke-RestMethod -Uri "$ApiBase/message" -Method Post -Body ($payload | ConvertTo-Json) -ContentType 'application/json' -ErrorAction Stop
  Write-Host "Message response:`n" ($res | ConvertTo-Json -Depth 3)
} catch {
  Write-Error "Message post failed: $_"
}

# Fetch history
try {
  Start-Sleep -Seconds 1
  $hist = Invoke-RestMethod -Uri "$ApiBase/history/$SessionId" -Method Get -ErrorAction Stop
  Write-Host "Session history:`n" ($hist | ConvertTo-Json -Depth 5)
} catch {
  Write-Error "Failed to fetch history: $_"
}
