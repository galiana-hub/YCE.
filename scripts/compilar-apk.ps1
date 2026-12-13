# Compila el APK de YCE.
# Uso: npm run android:apk
# Si existe .jdk/ (JDK 21 portátil) lo usa; si no, el JAVA_HOME del sistema.

$ErrorActionPreference = "Stop"
$raiz = Split-Path -Parent $PSScriptRoot

$jdk = Get-ChildItem (Join-Path $raiz ".jdk") -Directory -Filter "jdk-*" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($jdk) { $env:JAVA_HOME = $jdk.FullName }

$env:GRADLE_USER_HOME = Join-Path $raiz ".gradle"
$env:ANDROID_USER_HOME = Join-Path $raiz ".android"

Set-Location $raiz
node scripts\copiar-web.js
npx cap sync android
Set-Location (Join-Path $raiz "android")
.\gradlew.bat assembleDebug

if ($LASTEXITCODE -eq 0) {
  $apk = Join-Path $raiz "android\app\build\outputs\apk\debug\app-debug.apk"
  $carpeta = Join-Path $raiz "apk"
  New-Item -ItemType Directory -Force $carpeta | Out-Null
  Copy-Item $apk (Join-Path $carpeta "YCE-3.0.0-debug.apk") -Force
  Write-Host "APK listo: apk\YCE-3.0.0-debug.apk"
}
