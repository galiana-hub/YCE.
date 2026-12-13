# Genera los iconos y las pantallas de inicio de Android
# a partir de icons/icon-512.png.
# Uso:  powershell -ExecutionPolicy Bypass -File scripts/iconos-android.ps1

Add-Type -AssemblyName System.Drawing

$raiz = Split-Path -Parent $PSScriptRoot
$origen = Join-Path $raiz "icons\icon-512.png"
$res = Join-Path $raiz "android\app\src\main\res"
$original = [System.Drawing.Image]::FromFile($origen)

function Nuevo-Bitmap([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  return @($bmp, $g)
}

$tamanos = @{ mdpi = 48; hdpi = 72; xhdpi = 96; xxhdpi = 144; xxxhdpi = 192 }
$tamanosFg = @{ mdpi = 108; hdpi = 162; xhdpi = 216; xxhdpi = 324; xxxhdpi = 432 }

foreach ($d in $tamanos.Keys) {
  $carpeta = Join-Path $res "mipmap-$d"
  $tam = $tamanos[$d]

  # Icono normal
  $par = Nuevo-Bitmap $tam $tam
  $bmp = $par[0]; $g = $par[1]
  $g.DrawImage($original, 0, 0, $tam, $tam)
  $g.Dispose()
  $bmp.Save((Join-Path $carpeta "ic_launcher.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()

  # Icono redondo (recorte circular)
  $par = Nuevo-Bitmap $tam $tam
  $bmp = $par[0]; $g = $par[1]
  $g.Clear([System.Drawing.Color]::Transparent)
  $circulo = New-Object System.Drawing.Drawing2D.GraphicsPath
  $circulo.AddEllipse(0, 0, $tam, $tam)
  $g.SetClip($circulo)
  $g.DrawImage($original, 0, 0, $tam, $tam)
  $g.Dispose(); $circulo.Dispose()
  $bmp.Save((Join-Path $carpeta "ic_launcher_round.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()

  # Foreground adaptativo (transparente, icono centrado)
  $t = $tamanosFg[$d]
  $par = Nuevo-Bitmap $t $t
  $bmp = $par[0]; $g = $par[1]
  $g.Clear([System.Drawing.Color]::Transparent)
  $lado = [int]($t * 0.62)
  $off = [int](($t - $lado) / 2)
  $g.DrawImage($original, $off, $off, $lado, $lado)
  $g.Dispose()
  $bmp.Save((Join-Path $carpeta "ic_launcher_foreground.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# Pantallas de inicio: fondo oscuro con el icono centrado
Get-ChildItem $res -Recurse -Filter splash.png | ForEach-Object {
  $img = [System.Drawing.Image]::FromFile($_.FullName)
  $w = $img.Width; $h = $img.Height
  $img.Dispose()

  $par = Nuevo-Bitmap $w $h
  $bmp = $par[0]; $g = $par[1]
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml("#0A0812"))
  $lado = [int]([Math]::Min($w, $h) * 0.28)
  $g.DrawImage($original, [int](($w - $lado) / 2), [int](($h - $lado) / 2), $lado, $lado)
  $g.Dispose()
  $bmp.Save($_.FullName, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$original.Dispose()
Write-Host "Iconos y splash de Android actualizados."
