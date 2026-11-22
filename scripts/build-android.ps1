param(
    [switch]$SkipWebBuild,
    [switch]$UseGoogleMavenMirror
)

$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$androidRoot = Join-Path $projectRoot 'android'
$toolchainFile = Join-Path $projectRoot '.android-tools\toolchain.json'
if (Test-Path -LiteralPath $toolchainFile) {
    $toolchain = Get-Content -LiteralPath $toolchainFile -Raw | ConvertFrom-Json
    $env:JAVA_HOME = $toolchain.javaHome
    $env:ANDROID_HOME = $toolchain.sdkRoot
    $env:ANDROID_SDK_ROOT = $toolchain.sdkRoot
    $env:ANDROID_USER_HOME = $toolchain.androidUserHome
    $env:GRADLE_USER_HOME = $toolchain.gradleUserHome
}
if (-not $env:JAVA_HOME -or -not (Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin\java.exe'))) { throw 'JDK 21 is required. Configure JAVA_HOME or prepare the local toolchain first.' }
if (-not $env:ANDROID_HOME) { throw 'Android SDK is required. Configure ANDROID_HOME or prepare the local toolchain first.' }

Push-Location $projectRoot
try {
    if (-not $SkipWebBuild) {
        pnpm android:sync
        if ($LASTEXITCODE -ne 0) { throw 'Web build / Capacitor sync failed.' }
    }
    New-Item -ItemType Directory -Path (Join-Path $androidRoot '.local') -Force | Out-Null
    $debugKeystore = Join-Path $androidRoot '.local\debug.keystore'
    if (-not (Test-Path -LiteralPath $debugKeystore)) {
        Write-Output 'Creating the project-local Android debug signing key.'
        & (Join-Path $env:JAVA_HOME 'bin\keytool.exe') '-J-Duser.language=en' '-J-Duser.country=US' '-genkeypair' '-noprompt' '-keystore' $debugKeystore '-storetype' 'JKS' '-storepass' 'android' '-keypass' 'android' '-alias' 'androiddebugkey' '-keyalg' 'RSA' '-keysize' '2048' '-validity' '10000' '-dname' 'CN=Android Debug,O=Android,C=US'
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $debugKeystore)) { throw 'Android debug signing key creation failed.' }
    }
    Push-Location $androidRoot
    try {
        $gradleNetwork = @()
        if ($toolchain -and $toolchain.downloadProxy) {
            $gradleNetwork = @("-Dhttp.proxyHost=$($toolchain.downloadProxy.host)", "-Dhttp.proxyPort=$($toolchain.downloadProxy.port)", "-Dhttps.proxyHost=$($toolchain.downloadProxy.host)", "-Dhttps.proxyPort=$($toolchain.downloadProxy.port)")
        }
        $gradleOptions = @('--no-daemon', '--console=plain')
        if ($UseGoogleMavenMirror) {
            Write-Output 'Using the Google-hosted Maven Central mirror for this build.'
            $gradleOptions += @('--init-script', (Join-Path $PSScriptRoot 'android-google-mirror.init.gradle'))
        }
        & '.\gradlew.bat' @gradleNetwork @gradleOptions ':app:assembleDebug'
        if ($LASTEXITCODE -ne 0) { throw 'Android debug build failed.' }
        $apkPath = Join-Path $androidRoot 'app\build\outputs\apk\debug\app-debug.apk'
        if (-not (Test-Path -LiteralPath $apkPath)) { throw 'Gradle finished without producing the debug APK.' }
        Write-Output ('APK: ' + $apkPath)
        Write-Output ('SHA256: ' + (Get-FileHash -LiteralPath $apkPath -Algorithm SHA256).Hash)
    } finally { Pop-Location }
} finally { Pop-Location }
