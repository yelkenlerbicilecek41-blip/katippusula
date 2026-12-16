param(
  [int]$Port = 8080,
  [switch]$NoBrowser
)

$Root = $PSScriptRoot
$Url = "http://127.0.0.1:$Port/"

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".ico"  = "image/x-icon"
  ".txt"  = "text/plain; charset=utf-8"
  ".xml"  = "application/xml; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
}

$Listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
$Listener.Start()

Write-Host "==============================================" -ForegroundColor Yellow
Write-Host "  KatipPusula hazir: $Url" -ForegroundColor Green
Write-Host "  Kapatmak icin Ctrl+C tuslarina basin." -ForegroundColor Gray
Write-Host "==============================================" -ForegroundColor Yellow

if (-not $NoBrowser) {
  Start-Process $Url
}

try {
  while ($true) {
    $Client = $Listener.AcceptTcpClient()
    try {
      $Client.ReceiveTimeout = 3000
      $Stream = $Client.GetStream()
      $Reader = New-Object System.IO.StreamReader($Stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $RequestLine = $Reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($RequestLine)) {
        $Client.Close()
        continue
      }
      # Drain headers
      while ($true) {
        $Line = $Reader.ReadLine()
        if ([string]::IsNullOrEmpty($Line)) { break }
      }

      $Parts = $RequestLine.Split(' ')
      $RawPath = if ($Parts.Length -ge 2) { $Parts[1] } else { "/" }
      $PathOnly = ($RawPath -split '\?')[0]
      $RelPath = [System.Uri]::UnescapeDataString($PathOnly.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($RelPath)) { $RelPath = "index.html" }
      $SafeRel = $RelPath -replace '\.\.', ''
      $FullPath = Join-Path $Root ($SafeRel -replace '/', '\')
      if ((-not (Test-Path $FullPath)) -and (Test-Path "$FullPath.html")) {
        $FullPath = "$FullPath.html"
      }

      if ((Test-Path $FullPath) -and -not (Get-Item $FullPath).PSIsContainer) {
        $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
        $ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
        $Body = [System.IO.File]::ReadAllBytes($FullPath)
        $Header = "HTTP/1.1 200 OK`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
        $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($Header)
        $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
        $Stream.Write($Body, 0, $Body.Length)
      } else {
        $NotFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $Header = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($NotFound.Length)`r`nConnection: close`r`n`r`n"
        $HeaderBytes = [System.Text.Encoding]::ASCII.GetBytes($Header)
        $Stream.Write($HeaderBytes, 0, $HeaderBytes.Length)
        $Stream.Write($NotFound, 0, $NotFound.Length)
      }
      $Stream.Flush()
    } catch {
      # Ignore aborted client connections
    } finally {
      $Client.Close()
    }
  }
} finally {
  $Listener.Stop()
}
