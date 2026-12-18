$url = "https://draw-js.oneapp.dev/Draw.js"
$outFile = ".\src\js\Draw.js"

try {
    $dir = Split-Path -Path $outFile -Parent
    if ($dir -and -not (Test-Path -Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }

    $response = Invoke-WebRequest -Uri $url -UseBasicParsing -ErrorAction Stop
    $tempFile = "$outFile.tmp"

    $response.Content | Out-File -FilePath $tempFile -Encoding UTF8 -Force
    Move-Item -Path $tempFile -Destination $outFile -Force

    Write-Host "保存完了: $outFile"
}
catch {
    if (Test-Path -Path "$outFile.tmp") {
        Remove-Item -Path "$outFile.tmp" -Force -ErrorAction SilentlyContinue
    }
    Write-Error "取得・保存に失敗しました: $($_.Exception.Message)"
}