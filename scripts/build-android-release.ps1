[CmdletBinding()]
param(
    [string]$JavaHome = 'C:/Program Files/Android/Android Studio/jbr',
    [string]$AndroidSdk = "$env:LOCALAPPDATA/Android/Sdk",
    [string]$SigningProperties,
    [string]$Bundletool,
    [string]$DeviceSerial,
    [string]$OutputDirectory,
    [ValidateRange(1, 8)][int]$MaxWorkers = 2
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (-not $OutputDirectory) {
    $OutputDirectory = Join-Path $projectRoot ("build/android-release-" + [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss-fff'))
}
if (-not [System.IO.Path]::IsPathRooted($OutputDirectory)) { $OutputDirectory = Join-Path $projectRoot $OutputDirectory }
$outputDirectory = [System.IO.Path]::GetFullPath($OutputDirectory)
if (Test-Path -LiteralPath $outputDirectory) { throw "Output directory already exists; preserving existing artifacts: $outputDirectory" }
$previousLocation = Get-Location
$previousJava = $env:JAVA_HOME
$previousSdk = $env:ANDROID_HOME
$previousSigning = $env:IRONSYNC_SIGNING_PROPERTIES
$previousDevServer = $env:IRONSYNC_DEV_SERVER_URL

function Invoke-Checked([string]$Command, [string[]]$Arguments, [string]$Log) {
    & $Command @Arguments 2>&1 | Tee-Object -FilePath $Log
    if ($LASTEXITCODE -ne 0) { throw "Command failed (exit $LASTEXITCODE): $Command. See $Log" }
}

try {
    Set-Location $projectRoot
    if (-not (Test-Path -LiteralPath "$JavaHome/bin/java.exe")) { throw 'Android Studio JBR not found. Supply -JavaHome.' }
    if (-not (Test-Path -LiteralPath "$AndroidSdk/platform-tools/adb.exe")) { throw 'Android SDK not found. Supply -AndroidSdk.' }
    $env:JAVA_HOME = $JavaHome
    $env:ANDROID_HOME = $AndroidSdk
    # A local preview must never leak into the production shell or block release sync.
    $env:IRONSYNC_DEV_SERVER_URL = $null
    if ($SigningProperties) { $env:IRONSYNC_SIGNING_PROPERTIES = (Resolve-Path -LiteralPath $SigningProperties).Path }
    New-Item -ItemType Directory -Path $outputDirectory | Out-Null
    $buildTools = Get-ChildItem -LiteralPath "$AndroidSdk/build-tools" -Directory |
        Where-Object { $_.Name -match '^\d+\.\d+\.\d+$' } |
        Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
    if (-not $buildTools) { throw 'Install Android SDK Build Tools first.' }

    Invoke-Checked 'npm.cmd' @('run', 'cap:sync') "$outputDirectory/cap-sync.log"
    Invoke-Checked './android/gradlew.bat' @('-p', 'android', '--no-daemon', "--max-workers=$MaxWorkers", '-PandroidTestBuildType=release',
        ':app:bundleRelease', ':app:assembleRelease', ':app:lintRelease', ':app:assembleReleaseAndroidTest') "$outputDirectory/gradle.log"

    $apk = Join-Path $projectRoot 'android/app/build/outputs/apk/release/app-release.apk'
    $aab = Join-Path $projectRoot 'android/app/build/outputs/bundle/release/app-release.aab'
    Invoke-Checked "$($buildTools.FullName)/apksigner.bat" @('verify', '--verbose', '--print-certs', $apk) "$outputDirectory/apk-signature.txt"
    Invoke-Checked "$JavaHome/bin/jarsigner.exe" @('-verify', $aab) "$outputDirectory/aab-signature.txt"
    if (-not (Select-String -LiteralPath "$outputDirectory/aab-signature.txt" -SimpleMatch 'jar verified.' -Quiet)) {
        throw 'AAB signature was not verified.'
    }
    Invoke-Checked "$($buildTools.FullName)/aapt.exe" @('dump', 'badging', $apk) "$outputDirectory/apk-manifest.txt"
    $badging = Get-Content -LiteralPath "$outputDirectory/apk-manifest.txt" -Raw
    if ($badging -notmatch "package: name='com.ironsync.app' versionCode='(\d+)' versionName='([^']+)'") { throw 'Unexpected package metadata.' }
    $versionCode = [int]$Matches[1]
    $versionName = $Matches[2]
    if ($badging -match 'application-debuggable' -or $badging -notmatch "targetSdkVersion:'36'") { throw 'Unexpected release flags or target SDK.' }

    if ($Bundletool) {
        $bundletoolPath = (Resolve-Path -LiteralPath $Bundletool).Path
        Invoke-Checked "$JavaHome/bin/java.exe" @('-jar', $bundletoolPath, 'validate', "--bundle=$aab") "$outputDirectory/bundle-validation.txt"
    }

    # Do not uninstall an existing app. A signature mismatch aborts and preserves data.
    if ($DeviceSerial) {
        $adb = "$AndroidSdk/platform-tools/adb.exe"
        Invoke-Checked $adb @('-s', $DeviceSerial, 'install', '-r', $apk) "$outputDirectory/device-install.txt"
        Invoke-Checked $adb @('-s', $DeviceSerial, 'install', '-r',
            "$projectRoot/android/app/build/outputs/apk/androidTest/release/app-release-androidTest.apk") "$outputDirectory/device-test-install.txt"
        Invoke-Checked $adb @('-s', $DeviceSerial, 'shell', 'am', 'instrument', '-w',
            'com.ironsync.app.test/com.ironsync.app.ReleaseSmokeRunner') "$outputDirectory/device-tests.txt"
        if (-not (Select-String -LiteralPath "$outputDirectory/device-tests.txt" -Pattern 'OK \(3 tests\)' -Quiet)) {
            throw 'Release tests did not execute all three checks successfully.'
        }
    }

    Copy-Item -LiteralPath $apk -Destination "$outputDirectory/IronSync-$versionName-release.apk" -Force
    Copy-Item -LiteralPath $aab -Destination "$outputDirectory/IronSync-$versionName-release.aab" -Force
    Copy-Item -LiteralPath "$projectRoot/android/app/build/outputs/mapping/release/mapping.txt" -Destination "$outputDirectory/mapping.txt" -Force
    Copy-Item -LiteralPath "$projectRoot/android/app/build/reports/lint-results-release.html" -Destination "$outputDirectory/lint-results-release.html" -Force
    if (Test-Path -LiteralPath "$projectRoot/build/ironsync-upload-certificate.pem") {
        Copy-Item -LiteralPath "$projectRoot/build/ironsync-upload-certificate.pem" -Destination "$outputDirectory/upload-certificate.pem" -Force
    }
    $files = Get-ChildItem -LiteralPath $outputDirectory -File | Where-Object { $_.Extension -in '.apk', '.aab' }
    $files | ForEach-Object { "{0}  {1}" -f (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant(), $_.Name } |
        Set-Content -LiteralPath "$outputDirectory/SHA256SUMS.txt"
    $commit = (& git rev-parse HEAD).Trim()
    $dirty = [bool](& git status --porcelain)
    [ordered]@{ package = 'com.ironsync.app'; versionName = $versionName; versionCode = $versionCode;
        builtAtUtc = [DateTime]::UtcNow.ToString('o'); sourceCommit = $commit; workingTreeDirty = $dirty;
        bundleValidated = [bool]$Bundletool; releaseTestsPassed = [bool]$DeviceSerial } |
        ConvertTo-Json | Set-Content -LiteralPath "$outputDirectory/build-info.json"
    Write-Output "Verified release artifacts: $outputDirectory"
} finally {
    Set-Location $previousLocation
    $env:JAVA_HOME = $previousJava
    $env:ANDROID_HOME = $previousSdk
    $env:IRONSYNC_SIGNING_PROPERTIES = $previousSigning
    $env:IRONSYNC_DEV_SERVER_URL = $previousDevServer
}
