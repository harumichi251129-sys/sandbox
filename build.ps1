$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$fx = (Resolve-Path ".\javafx\javafx-sdk-27.0.1.1\lib").Path
$fxBin = Join-Path (Split-Path $fx -Parent) "bin"
$build = Join-Path $PSScriptRoot "build_temp"
$classes = Join-Path $build "classes"
$inputDir = Join-Path $build "input"
$runtime = Join-Path $build "runtime"
$dist = Join-Path $PSScriptRoot "dist"
$iconPath = Join-Path $PSScriptRoot "src\texture\app-icon.png"
$exeIconPath = Join-Path $build "app-icon.ico"

function New-IcoFromPng {
    param(
        [string]$PngPath,
        [string]$IcoPath
    )

    $pngBytes = [System.IO.File]::ReadAllBytes($PngPath)
    if ($pngBytes.Length -lt 24 -or
        $pngBytes[0] -ne 0x89 -or $pngBytes[1] -ne 0x50 -or
        $pngBytes[2] -ne 0x4E -or $pngBytes[3] -ne 0x47) {
        throw "Application icon is not a valid PNG: $PngPath"
    }

    Add-Type -AssemblyName System.Drawing
    $sourceImage = [System.Drawing.Image]::FromFile($PngPath)
    $canvas = $null
    $graphics = $null
    $pngStream = $null
    $stream = $null
    $writer = $null
    try {
        $canvas = [System.Drawing.Bitmap]::new(
            256,
            256,
            [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
        )
        $graphics = [System.Drawing.Graphics]::FromImage($canvas)
        $graphics.Clear([System.Drawing.Color]::Transparent)
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

        $scale = [Math]::Min(256.0 / $sourceImage.Width, 256.0 / $sourceImage.Height)
        $drawWidth = [Math]::Max(1, [int][Math]::Round($sourceImage.Width * $scale))
        $drawHeight = [Math]::Max(1, [int][Math]::Round($sourceImage.Height * $scale))
        $graphics.DrawImage(
            $sourceImage,
            [int]((256 - $drawWidth) / 2),
            [int]((256 - $drawHeight) / 2),
            $drawWidth,
            $drawHeight
        )

        $pngStream = [System.IO.MemoryStream]::new()
        $canvas.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)
        $iconPngBytes = $pngStream.ToArray()

        $stream = [System.IO.File]::Create($IcoPath)
        $writer = [System.IO.BinaryWriter]::new($stream)
        $writer.Write([UInt16]0)
        $writer.Write([UInt16]1)
        $writer.Write([UInt16]1)
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([UInt16]1)
        $writer.Write([UInt16]32)
        $writer.Write([UInt32]$iconPngBytes.Length)
        $writer.Write([UInt32]22)
        $writer.Write($iconPngBytes)
    }
    finally {
        if ($null -ne $writer) {
            $writer.Dispose()
        } elseif ($null -ne $stream) {
            $stream.Dispose()
        }
        if ($null -ne $pngStream) { $pngStream.Dispose() }
        if ($null -ne $graphics) { $graphics.Dispose() }
        if ($null -ne $canvas) { $canvas.Dispose() }
        $sourceImage.Dispose()
    }
}

function Remove-PathWithRetry {
    param([string]$Path)
    for ($i = 1; $i -le 5; $i++) {
        if (-not (Test-Path -LiteralPath $Path)) {
            return
        }
        try {
            Remove-Item -LiteralPath $Path -Recurse -Force -ErrorAction Stop
            return
        }
        catch {
            Write-Host "Removal attempt $i failed."
            Start-Sleep -Seconds 2
        }
    }
    if (Test-Path -LiteralPath $Path) {
        throw "Cannot remove: $Path"
    }
}

try {
    foreach ($cmd in @("javac", "jar", "jlink", "jpackage")) {
        if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
            throw "$cmd was not found."
        }
    }

    if (-not (Test-Path ".\src\Main.java")) {
        throw "Main.java was not found."
    }

    if (-not (Test-Path ".\src\index.html")) {
        throw "index.html was not found."
    }

    $htmlPath = Join-Path $PSScriptRoot "src\index.html"
    $html = [System.IO.File]::ReadAllText($htmlPath, [System.Text.Encoding]::UTF8)
    $titleMatch = [regex]::Match($html, '(?is)<title\b[^>]*>(.*?)</title>')
    if (-not $titleMatch.Success) {
        throw "A non-empty <title> is required in index.html."
    }

    $appTitle = [System.Net.WebUtility]::HtmlDecode($titleMatch.Groups[1].Value).Trim()
    if ([string]::IsNullOrWhiteSpace($appTitle)) {
        throw "A non-empty <title> is required in index.html."
    }

    $name = ($appTitle -replace '[<>:"/\\|?*]', '_').Trim().TrimEnd([char[]]@(' ', '.'))
    if ([string]::IsNullOrWhiteSpace($name)) {
        throw "The <title> does not contain a valid application name."
    }
    if ($name -match '^(?i:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$') {
        $name = "_$name"
    }
    $appDir = Join-Path $dist $name
    $zipFile = Join-Path $dist "$name.zip"

    if (-not (Test-Path $iconPath)) {
        throw "Application icon was not found: $iconPath"
    }

    $svgPath = Join-Path $PSScriptRoot "src\texture\rogo.svg"
    if (-not (Test-Path $svgPath)) {
        throw "Favicon was not found: $svgPath"
    }

    if (-not (Test-Path $fxBin)) {
        throw "JavaFX bin folder was not found: $fxBin"
    }

    # Stop previous application
    Write-Host "Stopping previous application..."

    Get-Process -Name $name -ErrorAction SilentlyContinue |
        Stop-Process -Force -ErrorAction SilentlyContinue

    Start-Sleep -Seconds 2

    New-Item -ItemType Directory -Force $dist | Out-Null

    # Clean
    Write-Host "Cleaning old files..."

    Remove-PathWithRetry $build
    Remove-PathWithRetry $appDir
    Remove-PathWithRetry $zipFile

    New-Item -ItemType Directory -Force $classes | Out-Null
    New-Item -ItemType Directory -Force $inputDir | Out-Null

    Write-Host "Generating Windows executable icon from PNG..."
    New-IcoFromPng -PngPath $iconPath -IcoPath $exeIconPath

    # Compile
    Write-Host "1. Compiling Java..."

    $drawPath = Join-Path $PSScriptRoot "src\lib\Draw.js"
    $generatedMainPath = Join-Path $build "Main.java"

    $drawJs = [System.IO.File]::ReadAllText($drawPath, [System.Text.Encoding]::UTF8)

    $html = [regex]::Replace(
        $html,
        '(?is)<script\s+[^>]*lib/Draw\.js[^>]*>\s*</script>',
        "<script>`n$drawJs`n</script>"
    )
    function Convert-ToJavaStringExpression {
        param([string]$Value)

        if ($Value.Length -eq 0) {
            return '""'
        }

        $chunks = @()
        for ($i = 0; $i -lt $Value.Length; $i += 4000) {
            $length = [Math]::Min(4000, $Value.Length - $i)
            $chunk = $Value.Substring($i, $length).Replace('\', '\\').Replace('"', '\"')
            $chunks += "`"$chunk`""
        }
        return ('String.join("", ' + ($chunks -join ", ") + ')')
    }

    $iconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($iconPath))
    $iconJavaExpression = Convert-ToJavaStringExpression $iconBase64
    $svgBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($svgPath))
    if ($html.Contains("texture/rogo.svg")) {
        $html = $html.Replace("texture/rogo.svg", "data:image/svg+xml;base64,$svgBase64")
    }
    if ($html.Contains("texture/app-icon.png")) {
        $html = $html.Replace("texture/app-icon.png", "data:image/png;base64,$iconBase64")
    }
    $htmlBytes = [System.Text.Encoding]::UTF8.GetBytes($html)
    $htmlBase64 = [Convert]::ToBase64String($htmlBytes)
    $htmlJavaExpression = Convert-ToJavaStringExpression $htmlBase64

    $mainSource = [System.IO.File]::ReadAllText(
        (Join-Path $PSScriptRoot "src\Main.java"),
        [System.Text.Encoding]::UTF8
    )

    $mainSource = $mainSource.Replace(
        "import java.net.URL;",
        "import java.io.ByteArrayInputStream;`r`nimport java.net.URL;"
    )
    $mainSource = $mainSource.Replace(
        "import java.nio.file.Path;`r`nimport java.nio.file.Paths;",
        "import java.nio.charset.StandardCharsets;"
    )
    $mainSource = $mainSource.Replace(
        "import java.util.Optional;",
        "import java.util.Base64;`r`nimport java.util.Optional;"
    )
    $mainSource = $mainSource.Replace(
        "public class Main extends Application {",
        "public class Main extends Application {`r`n    private static final String EMBEDDED_HTML_BASE64 = $htmlJavaExpression;`r`n    private static final String EMBEDDED_ICON_BASE64 = $iconJavaExpression;"
    )

    $mainSource = [regex]::Replace(
        $mainSource,
        '(?s)\s*URL location = Main\.class\.getProtectionDomain\(\)\.getCodeSource\(\)\.getLocation\(\);.*?if \(!html\.toFile\(\)\.exists\(\)\) \{ throw new RuntimeException\("index\.html not found: " \+ html\); \}',
        "`r`n        java.net.URI htmlUri = java.net.URI.create(`"data:text/html;charset=utf-8;base64,`" + EMBEDDED_HTML_BASE64);"
    )

    $mainSource = [regex]::Replace(
        $mainSource,
        '(?s)        Path iconPath = baseDir\.resolve\("texture"\)\.resolve\("app-icon\.png"\);.*?        stage\.getIcons\(\)\.setAll\(iconImage\);',
        '        Image iconImage = new Image(new ByteArrayInputStream(Base64.getDecoder().decode(EMBEDDED_ICON_BASE64)));' + "`r`n" +
        '        if (iconImage.isError()) {' + "`r`n" +
        '            throw new IllegalStateException("Embedded application icon could not be loaded.", iconImage.getException());' + "`r`n" +
        '        }' + "`r`n" +
        '        stage.getIcons().setAll(iconImage);'
    )
    $mainSource = $mainSource.Replace(
        'engine.load(html.toUri().toString());',
        '        String embeddedHtml = new String(Base64.getDecoder().decode(EMBEDDED_HTML_BASE64), StandardCharsets.UTF_8);' + "`r`n" +
        '        engine.loadContent(embeddedHtml, "text/html");'
    )

    [System.IO.File]::WriteAllText(
        $generatedMainPath,
        $mainSource,
        [System.Text.UTF8Encoding]::new($false)
    )

    & javac -encoding UTF-8 `
        --module-path "$fx" `
        --add-modules javafx.controls,javafx.web `
        -d "$classes" `
        "$generatedMainPath"

    if ($LASTEXITCODE -ne 0) {
        throw "Java compilation failed."
    }

    Write-Host "2. HTML and JavaScript embedded in JAR..."

    # Create JAR
    Write-Host "3. Creating JAR..."

    & jar --create `
        --file "$inputDir\Main.jar" `
        -C "$classes" .

    if ($LASTEXITCODE -ne 0) {
        throw "JAR creation failed."
    }

    # Create runtime with jlink
    Write-Host "4. Creating JavaFX runtime..."

    & jlink `
        --module-path "$fx" `
        --add-modules javafx.controls,javafx.web `
        --output "$runtime" `
        --strip-debug `
        --no-header-files `
        --no-man-pages `
        --verbose

    if ($LASTEXITCODE -ne 0) {
        throw "jlink failed."
    }

    # Check runtime
    Write-Host "5. Checking runtime..."

    $runtimeJava = Join-Path $runtime "bin\java.exe"
    $jvmDll = Join-Path $runtime "bin\server\jvm.dll"
    $runtimeModules = Join-Path $runtime "lib\modules"

    if (-not (Test-Path $runtimeJava)) {
        throw "Runtime java.exe was not found."
    }

    if (-not (Test-Path $jvmDll)) {
        throw "JVM library was not found."
    }

    if (-not (Test-Path $runtimeModules)) {
        throw "Runtime modules were not found."
    }

    # Copy JavaFX native libraries
    Write-Host "6. Copying JavaFX DLLs..."

    Get-ChildItem -Path $fxBin -Filter "*.dll" -File |
        Copy-Item -Destination "$runtime\bin" -Force

    # Test Java
    Write-Host "7. Testing runtime..."

    & $runtimeJava --version

    if ($LASTEXITCODE -ne 0) {
        throw "Runtime test failed."
    }

    # Create application
    Write-Host "8. Creating application..."

    & jpackage `
        --type app-image `
        --name $name `
        --input $inputDir `
        --main-jar Main.jar `
        --main-class Main `
        --runtime-image "$runtime" `
        --icon "$exeIconPath" `
        --java-options "--add-modules=javafx.controls,javafx.web" `
        --java-options "--enable-native-access=javafx.graphics,javafx.web" `
        --win-console `
        --dest $dist

    if ($LASTEXITCODE -ne 0) {
        throw "jpackage failed."
    }

    # Check EXE
    $exe = Join-Path $appDir "$name.exe"

    if (-not (Test-Path $exe)) {
        throw "Application EXE was not found."
    }

    # Create ZIP
    Write-Host "9. Creating ZIP..."

    if (Test-Path -LiteralPath $zipFile) {
        Remove-Item -LiteralPath $zipFile -Force -ErrorAction SilentlyContinue
    }

    $zipCreated = $false
    for ($i = 1; $i -le 5; $i++) {
        & tar.exe "-a" "-c" "-f" "$zipFile" "-C" "$appDir" "."
        if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $zipFile)) {
            $zipCreated = $true
            break
        }
        Write-Host "ZIP attempt $i failed; retrying..."
        Start-Sleep -Seconds 2
    }

    if (-not $zipCreated) {
        throw "ZIP creation failed."
    }

    Write-Host ""
    Write-Host "BUILD SUCCESS!" -ForegroundColor Green
    Write-Host "EXE: $exe"
    Write-Host "ZIP: $zipFile"
}
catch {
    Write-Host ""
    Write-Host "BUILD FAILED: $_" -ForegroundColor Red
}
finally {
    if (Test-Path $build) {
        Remove-Item $build -Recurse -Force -ErrorAction SilentlyContinue
    }

    Write-Host "Temporary files cleaned."
}
