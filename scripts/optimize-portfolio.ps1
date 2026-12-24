param([string]$Source, [string]$Dest, [string]$Manifest, [int]$MaxPx = 1400, [int]$Quality = 85)
Add-Type -AssemblyName System.Drawing
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$params = New-Object System.Drawing.Imaging.EncoderParameters(1)
$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Quality)
$items = @(); $skipped = @()
foreach ($dir in Get-ChildItem -LiteralPath $Source -Directory) {
  $cat = $dir.Name
  $outDir = Join-Path $Dest $cat
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null
  $i = 0
  foreach ($file in Get-ChildItem -LiteralPath $dir.FullName -File | Sort-Object Name) {
    $i++
    try { $img = [System.Drawing.Image]::FromFile($file.FullName) } catch { $skipped += $file.Name; continue }
    try {
      $ratio = [Math]::Min(1, $MaxPx / [Math]::Max($img.Width, $img.Height))
      $w = [Math]::Max(1, [int]($img.Width * $ratio)); $h = [Math]::Max(1, [int]($img.Height * $ratio))
      $bmp = New-Object System.Drawing.Bitmap($w, $h)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.Clear([System.Drawing.Color]::White)
      $g.DrawImage($img, 0, 0, $w, $h)
      $g.Dispose()
      $name = "{0}-{1:d2}.jpg" -f $cat, $i
      $bmp.Save((Join-Path $outDir $name), $codec, $params)
      $bmp.Dispose()
      $items += [pscustomobject]@{ src = "/portfolio/$cat/$name"; category = $cat; width = $w; height = $h }
    } catch { $skipped += $file.Name } finally { $img.Dispose() }
  }
}
$items | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $Manifest -Encoding UTF8
"processed: $($items.Count); skipped: $($skipped.Count) ($($skipped -join ', '))"
