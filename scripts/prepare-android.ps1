param([switch]$AcceptSdkLicenses)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if (-not $AcceptSdkLicenses) {
    throw 'Android SDK requires license acceptance. Read https://developer.android.com/studio#terms-and-conditions, then rerun with -AcceptSdkLicenses if you accept.'
}

$projectRoot = [IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$toolsRoot = [IO.Path]::GetFullPath((Join-Path $projectRoot '.android-tools'))
if (-not $toolsRoot.StartsWith($projectRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Tool directory must remain inside this project.'
}
New-Item -ItemType Directory -Path $toolsRoot -Force | Out-Null

# Use an already configured local proxy for this process when it is reachable.
# No registry or system proxy settings are changed.
$webOptions = @{}
$downloadProxy = $null
$internetSettings = Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings' -ErrorAction SilentlyContinue
if ($internetSettings.ProxyServer -match '^(?:https?://)?(?<host>127\.0\.0\.1|localhost):(?<port>\d+)$') {
    $proxyHost = $Matches.host
    $proxyPort = [int]$Matches.port
    $proxyProbe = [Net.Sockets.TcpClient]::new()
    try {
        $connection = $proxyProbe.ConnectAsync($proxyHost, $proxyPort)
        if ($connection.Wait(2000) -and $proxyProbe.Connected) {
            $downloadProxy = [pscustomobject]@{host=$proxyHost;port=$proxyPort}
            $webOptions.Proxy = "http://${proxyHost}:$proxyPort"
            Write-Output 'Using the existing local proxy for tool downloads.'
        }
    } catch { } finally { $proxyProbe.Dispose() }
}

function Get-VerifiedArchive {
    param([string]$Uri, [string]$Destination, [string]$Sha256)
    $valid = (Test-Path -LiteralPath $Destination) -and ((Get-FileHash -LiteralPath $Destination -Algorithm SHA256).Hash -eq $Sha256)
    if (-not $valid) {
        Write-Output ('Downloading ' + ([Uri]$Uri).AbsolutePath)
        Invoke-WebRequest -Uri $Uri -OutFile $Destination -TimeoutSec 600 @webOptions
    }
    if ((Get-FileHash -LiteralPath $Destination -Algorithm SHA256).Hash -ne $Sha256) {
        throw ('SHA256 verification failed: ' + $Destination)
    }
}

$javaDir = Join-Path $toolsRoot 'jdk'
$javaInstall = Get-ChildItem -LiteralPath $javaDir -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin\java.exe') } | Select-Object -First 1
if (-not $javaInstall) {
    $jdkUrl = 'https://aka.ms/download-jdk/microsoft-jdk-21-windows-x64.zip'
    $checksumResponse = Invoke-WebRequest -Uri ($jdkUrl + '.sha256sum.txt') -TimeoutSec 45 @webOptions
    $checksumText = if ($checksumResponse.Content -is [byte[]]) { [Text.Encoding]::UTF8.GetString($checksumResponse.Content) } else { [string]$checksumResponse.Content }
    $jdkChecksum = [regex]::Match($checksumText, '[a-fA-F0-9]{64}').Value
    if (-not $jdkChecksum) { throw 'Invalid JDK release checksum.' }
    $jdkArchive = Join-Path $toolsRoot 'jdk-21.zip'
    Get-VerifiedArchive -Uri $jdkUrl -Destination $jdkArchive -Sha256 $jdkChecksum
    Expand-Archive -LiteralPath $jdkArchive -DestinationPath $javaDir -Force
    $javaInstall = Get-ChildItem -LiteralPath $javaDir -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'bin\java.exe') } | Select-Object -First 1
    [pscustomobject]@{source=$jdkUrl;sha256=$jdkChecksum;vendor='Microsoft';major=21} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $toolsRoot 'jdk-release.json') -Encoding utf8
}
if (-not $javaInstall) { throw 'JDK extraction did not produce a Java executable.' }

$sdkRoot = Join-Path $toolsRoot 'android-sdk'
$sdkCliRoot = Join-Path $sdkRoot 'cmdline-tools\latest'
$sdkManager = Join-Path $sdkCliRoot 'bin\sdkmanager.bat'
if (-not (Test-Path -LiteralPath $sdkManager)) {
    $sdkArchive = Join-Path $toolsRoot 'commandlinetools-win-15859902.zip'
    Get-VerifiedArchive -Uri 'https://dl.google.com/android/repository/commandlinetools-win-15859902_latest.zip' -Destination $sdkArchive -Sha256 '90ae805d20434428bffcb699c290860f19bb5f66a67e6b330067e3de801fb04a'
    $cliStaging = Join-Path $toolsRoot 'sdk-cli-staging'
    Expand-Archive -LiteralPath $sdkArchive -DestinationPath $cliStaging -Force
    New-Item -ItemType Directory -Path $sdkCliRoot -Force | Out-Null
    Get-ChildItem -LiteralPath (Join-Path $cliStaging 'cmdline-tools') | Copy-Item -Destination $sdkCliRoot -Recurse -Force
}

$env:JAVA_HOME = $javaInstall.FullName
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:ANDROID_USER_HOME = Join-Path $toolsRoot 'android-user'
$env:GRADLE_USER_HOME = Join-Path $toolsRoot 'gradle-cache'
New-Item -ItemType Directory -Path $env:ANDROID_USER_HOME,$env:GRADLE_USER_HOME -Force | Out-Null

& (Join-Path $env:JAVA_HOME 'bin\java.exe') -version
$androidCli = Join-Path $sdkCliRoot 'bin\android.exe'
# AGP 8.13 selects Build Tools 35 by default; keep 36 for current SDK tooling.
$sdkPackages = @('platform-tools', 'platforms;android-36', 'build-tools;35.0.0', 'build-tools;36.0.0')
if (Test-Path -LiteralPath $androidCli) {
    foreach ($sdkPackage in $sdkPackages) {
        Write-Output ('Installing SDK package: ' + $sdkPackage)
        1..100 | ForEach-Object { 'y' } | & $androidCli '--no-metrics' "--sdk=$sdkRoot" sdk install $sdkPackage
        if ($LASTEXITCODE -ne 0) { throw ('Android SDK installation failed: ' + $sdkPackage) }
    }
} else {
    $sdkNetwork = @()
    if ($downloadProxy) { $sdkNetwork = @('--proxy=http', "--proxy_host=$($downloadProxy.host)", "--proxy_port=$($downloadProxy.port)") }
    1..100 | ForEach-Object { 'y' } | & $sdkManager "--sdk_root=$sdkRoot" @sdkNetwork --licenses
    if ($LASTEXITCODE -ne 0) { throw 'Android SDK license setup failed.' }
    & $sdkManager "--sdk_root=$sdkRoot" @sdkNetwork @sdkPackages
    if ($LASTEXITCODE -ne 0) { throw 'Android SDK package installation failed.' }
}

[pscustomobject]@{
    javaHome = $env:JAVA_HOME
    sdkRoot = $sdkRoot
    androidUserHome = $env:ANDROID_USER_HOME
    gradleUserHome = $env:GRADLE_USER_HOME
    downloadProxy = $downloadProxy
} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $toolsRoot 'toolchain.json') -Encoding utf8
Write-Output 'Android command-line toolchain is ready inside .android-tools.'
