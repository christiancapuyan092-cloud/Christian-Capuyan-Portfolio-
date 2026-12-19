# Builds projects-data.js from the images in images\work\<category>\
# Run it by double-clicking update-projects.bat after adding or removing images.
#
# Your original images are never changed. Smaller copies for the website are
# made in images\work\_web\ (max 1600px, compressed) so the page loads fast.

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$work = Join-Path $root 'images\work'
$web  = Join-Path $work '_web'

# folder name  ->  label shown on the card (must match the filter buttons in projects.html)
$cats = [ordered]@{
  'logo'   = 'Logo Design'
  'poster' = 'Posters & Flyers'
  'tshirt' = 'T-shirts & Polo Shirts'
  'layout' = 'School Layouts'
  'ui'     = 'UI Design'
}
# title used for files named only with a number, e.g. "3.png" -> "School Layout 3"
$single = @{ logo = 'Logo'; poster = 'Poster'; tshirt = 'Shirt Design'; layout = 'School Layout'; ui = 'UI Design' }

$exts    = '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'
$skipDuplicates = $false   # set to $true to show identical files only once
$maxSide = 1600
$tc      = (Get-Culture).TextInfo

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$jpegParams = New-Object System.Drawing.Imaging.EncoderParameters 1
$jpegParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 82L

function Test-Alpha($bmp) {
  if (-not [System.Drawing.Image]::IsAlphaPixelFormat($bmp.PixelFormat)) { return $false }
  # sample a grid of pixels; if any is see-through, keep transparency
  $stepX = [math]::Max(1, [int]($bmp.Width / 40)); $stepY = [math]::Max(1, [int]($bmp.Height / 40))
  for ($y = 0; $y -lt $bmp.Height; $y += $stepY) {
    for ($x = 0; $x -lt $bmp.Width; $x += $stepX) {
      if ($bmp.GetPixel($x, $y).A -lt 250) { return $true }
    }
  }
  return $false
}

# Makes (or reuses) the small web copy; returns its path relative to the site
function Get-WebCopy($file, $cat) {
  $outDir = Join-Path $web $cat
  if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Force $outDir | Out-Null }
  $base = [IO.Path]::GetFileNameWithoutExtension($file.Name)

  foreach ($ext in '.jpg', '.png') {          # already made and up to date?
    $existing = Join-Path $outDir ($base + $ext)
    if ((Test-Path $existing) -and (Get-Item $existing).LastWriteTime -ge $file.LastWriteTime) {
      return "images/work/_web/$cat/$base$ext"
    }
  }
  if ($file.Extension -ieq '.gif') {          # keep animations as they are
    Copy-Item $file.FullName (Join-Path $outDir $file.Name) -Force
    return "images/work/_web/$cat/$($file.Name)"
  }

  $src = [System.Drawing.Image]::FromFile($file.FullName)
  try {
    $scale = [math]::Min(1.0, $maxSide / [math]::Max($src.Width, $src.Height))
    $w = [int]($src.Width * $scale); $h = [int]($src.Height * $scale)
    $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode   = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    # TileFlipXY stops the resize from fading the outer pixels to transparent
    $attr = New-Object System.Drawing.Imaging.ImageAttributes
    $attr.SetWrapMode([System.Drawing.Drawing2D.WrapMode]::TileFlipXY)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle 0, 0, $w, $h), 0, 0, $src.Width, $src.Height, [System.Drawing.GraphicsUnit]::Pixel, $attr)
    $attr.Dispose(); $g.Dispose()

    # Check transparency on the ORIGINAL image, not the resized one
    $alpha = $false
    if ([System.Drawing.Image]::IsAlphaPixelFormat($src.PixelFormat)) {
      $probe = New-Object System.Drawing.Bitmap $src
      try { $alpha = Test-Alpha $probe } finally { $probe.Dispose() }
    }
    foreach ($old in '.jpg', '.png') { Remove-Item (Join-Path $outDir ($base + $old)) -ErrorAction SilentlyContinue }
    if ($alpha) {
      $out = Join-Path $outDir ($base + '.png')
      $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
    } else {
      $out = Join-Path $outDir ($base + '.jpg')
      $flat = New-Object System.Drawing.Bitmap $w, $h
      $g2 = [System.Drawing.Graphics]::FromImage($flat); $g2.Clear([System.Drawing.Color]::White); $g2.DrawImage($bmp, 0, 0, $w, $h); $g2.Dispose()
      $flat.Save($out, $jpegCodec, $jpegParams)
      $flat.Dispose()
    }
    $bmp.Dispose()
    Write-Host "  optimized  $cat\$($file.Name)"
    return "images/work/_web/$cat/" + (Split-Path $out -Leaf)
  } finally {
    $src.Dispose()
  }
}

Write-Host ""
Write-Host "Updating projects..." -ForegroundColor Cyan
$items = @()
$seen = @{}
$titles = @{}
foreach ($cat in $cats.Keys) {
  $dir = Join-Path $work $cat
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force $dir | Out-Null; continue }
  $n = 0
  Get-ChildItem $dir -File | Where-Object { $exts -contains $_.Extension.ToLower() } |
    Sort-Object { [regex]::Replace($_.Name, '\d+', { $args[0].Value.PadLeft(8, '0') }) } | ForEach-Object {
      # Optionally skip exact duplicate files (same content, different name)
      $hash = (Get-FileHash $_.FullName -Algorithm SHA256).Hash
      if ($skipDuplicates -and $seen.ContainsKey($hash)) {
        Write-Host "  duplicate  $cat\$($_.Name)  (same as $($seen[$hash]), shown once)" -ForegroundColor DarkGray
        return
      }
      $seen[$hash] = $_.Name

      # Clean up the file name to make a title
      $clean = [IO.Path]::GetFileNameWithoutExtension($_.Name)
      $clean = $clean -replace '^copy of\s+', ''                 # "Copy of ..."
      $clean = $clean -replace '[-_ ]recovered$', ''             # "...-Recovered"
      # dashes/underscores become spaces, except between capitals ("I-GENS" stays)
      $clean = [regex]::Replace($clean, '(?<![A-Z])[-_]+|[-_]+(?![A-Z])|_+', ' ')
      $clean = ($clean -replace '(\s*\(\d+\))+', ' ').Trim()     # "(1) (1)"
      $clean = ($clean -replace '\s+', ' ').Trim()

      $generic = ($clean -match '^\d*$') -or                      # "3"
                 ($clean -match '^(\d+ )+n$') -or                 # Facebook "548179885_118..._n"
                 ($clean -match '^(artboard|img|image|dsc|screenshot|untitled|design)( ?\d+)*$')
      if ($generic) {
        $n++; $title = "$($single[$cat]) $n"                     # -> "School Layout 5"
      } else {
        # "MR AND MISS" -> "Mr And Miss", but short acronyms stay: "SSC POLO SHIRT" -> "SSC Polo Shirt"
        $title = ($clean -split ' ' | ForEach-Object {
          if ($_ -match '^\d+[a-z]{1,2}$') { $_.ToUpper() }        # "3k" -> "3K", "500m" -> "500M"
          elseif ($_ -cmatch '^[A-Z]{1,5}(-[A-Z]{1,5})+$') { $_ }  # "I-GENS" stays
          elseif ($_ -cmatch '^[A-Z]{2,5}$' -and $_ -notin 'AND','THE','OF','FOR','MR','MS','MRS','MISS','POLO','LOGO','SHIRT') { $_ }
          else { $tc.ToTitleCase($_.ToLower()) }
        }) -join ' '
        $title = $title -replace '([^\d\s])(\d+)$', '$1 $2'       # "Mockup1" -> "Mockup 1"
        $title = $title -replace '\bT Shirts?\b', 'T-shirt'        # keep "T-shirt"
      }
      # Same title twice (different versions of one design) -> "Apollo", "Apollo 2"
      $key = "$cat|$title"
      if ($titles.ContainsKey($key)) { $titles[$key]++; $title = "$title $($titles[$key])" } else { $titles[$key] = 1 }
      try {
        $src = Get-WebCopy $_ $cat
      } catch {
        Write-Host "  skipped    $cat\$($_.Name)  (could not read image)" -ForegroundColor Yellow
        return
      }
      $items += [pscustomobject]@{
        src   = $src
        full  = "images/work/$cat/$($_.Name)"
        title = $title
        cat   = $cat
        label = $cats[$cat]
        ticks = $_.LastWriteTime.Ticks
      }
    }
}

# Remove web copies whose original was deleted
if (Test-Path $web) {
  $keep = @{}; $items | ForEach-Object { $keep[$_.src] = 1 }
  Get-ChildItem $web -Recurse -File | ForEach-Object {
    $rel = 'images/work/_web/' + $_.FullName.Substring($web.Length + 1).Replace('\', '/')
    if (-not $keep.ContainsKey($rel)) { Remove-Item $_.FullName }
  }
}

# Newest first across all categories
$items = @($items | Sort-Object ticks -Descending | Select-Object src, full, title, cat, label)
$json = ConvertTo-Json -InputObject $items -Depth 3
if (-not $json) { $json = '[]' }
$out = "// Generated by update-projects.ps1 - do not edit by hand.`r`nwindow.PROJECTS = $json;`r`n"
[IO.File]::WriteAllText((Join-Path $root 'projects-data.js'), $out, (New-Object System.Text.UTF8Encoding $false))

Write-Host ""
Write-Host "Done! Found $($items.Count) project image(s):" -ForegroundColor Green
foreach ($cat in $cats.Keys) {
  $c = @($items | Where-Object { $_.cat -eq $cat }).Count
  Write-Host ("  {0,-8} {1,3}   ({2})" -f $cat, $c, $cats[$cat])
}
Write-Host ""
Write-Host "Refresh projects.html in your browser to see them."
