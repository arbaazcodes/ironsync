param(
    [string]$ServerUrl = 'http://localhost:3100',
    [string]$DeviceSerial = ''
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
if ($ServerUrl -notmatch '^http://(localhost|127\.0\.0\.1):\d+/?$') { throw 'Use a local loopback development server.' }
$previousServer = $env:IRONSYNC_DEV_SERVER_URL
$previousJava = $env:JAVA_HOME
Push-Location $projectRoot
try {
    $env:IRONSYNC_DEV_SERVER_URL = $ServerUrl
    $env:JAVA_HOME = 'C:/Program Files/Android/Android Studio/jbr'
    npx cap sync android
    if ($LASTEXITCODE -ne 0) { throw 'Capacitor sync failed.' }
    & ./android/gradlew.bat -p android assembleDebug --console=plain
    if ($LASTEXITCODE -ne 0) { throw 'Android development build failed.' }
    $output = Join-Path $projectRoot 'build/android-dev'
    New-Item -ItemType Directory -Path $output -Force | Out-Null
    $apk = Join-Path $output 'IronSync-trainer-dev.apk'
    Copy-Item -LiteralPath 'android/app/build/outputs/apk/debug/app-debug.apk' -Destination $apk -Force
    if ($DeviceSerial) {
        $adb = Join-Path $env:LOCALAPPDATA 'Android/Sdk/platform-tools/adb.exe'
        $port = ([uri]$ServerUrl).Port
        & $adb -s $DeviceSerial reverse "tcp:$port" "tcp:$port"
        if ($LASTEXITCODE -ne 0) { throw 'Could not connect the development server.' }
        & $adb -s $DeviceSerial install -r $apk
        if ($LASTEXITCODE -ne 0) { throw 'APK installation failed.' }
    }
    Get-FileHash -LiteralPath $apk -Algorithm SHA256
} finally {
    # Generated native assets always return to the secure production configuration.
    $env:IRONSYNC_DEV_SERVER_URL = $null
    npx cap sync android
    $env:IRONSYNC_DEV_SERVER_URL = $previousServer
    $env:JAVA_HOME = $previousJava
    Pop-Location
}
