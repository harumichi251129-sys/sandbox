
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

# Settings
$fx = (Resolve-Path ".\javafx\javafx-sdk-27.0.1.1\lib").Path
$fxBin = Join-Path (Split-Path $fx -Parent) "bin"

$build = Join-Path $PSScriptRoot "build_temp"
$classes = Join-Path $build "classes"
$inputDir = Join-Path $build "input"
$runtime = Join-Path $build "runtime"

$dist = Join-Path $PSScriptRoot "dist"
$name = "HTMLViewer"
$appDir = Join-Path $dist $name
$zipFile = Join-Path $dist "$name.zip"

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
    # Check commands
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

    # Compile
    Write-Host "1. Compiling Java..."

    & javac -encoding UTF-8 `
        --module-path "$fx" `
        --add-modules javafx.controls,javafx.web `
        -d "$classes" `
        .\src\Main.java

    if ($LASTEXITCODE -ne 0) {
        throw "Java compilation failed."
    }

    # Copy HTML and assets outside JAR
Write-Host "2. Copying HTML and assets..."

Copy-Item .\src "$inputDir\src" -Recurse -Force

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

    Compress-Archive `
        -Path "$appDir\*" `
        -DestinationPath $zipFile `
        -Force

    if (-not (Test-Path $zipFile)) {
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
