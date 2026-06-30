# Test scripts

`run_test.ps1` — PowerShell helper to upload files, send a chat message, and print session history.

Usage examples (from repository root):

```powershell
# Basic run with default session id and test file
pwsh -File portfolio-cms/backend/test/run_test.ps1

# Provide session id, message, and files
pwsh -File portfolio-cms/backend/test/run_test.ps1 -SessionId "test-session-123" -Message "Hello from script" -Files "portfolio-cms/backend/test/test-upload.txt"

# Multiple files
pwsh -File portfolio-cms/backend/test/run_test.ps1 -Files "file1.txt","file2.jpg"
```

Notes:
- The script uses `Invoke-RestMethod` for uploads (PowerShell sends multipart/form-data when `-Form` contains a `Get-Item` file object).
- Ensure the backend server is running (`node server.js` in `portfolio-cms/backend`).
- The script prints server responses and session history JSON.
