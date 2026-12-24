# Copies ONLY the files the website needs into the "website" folder.
# Upload that folder to GitHub / Vercel. Run make-website.bat again after any change.

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$out  = Join-Path $root 'website'

if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Force $out | Out-Null

# Site files
$files = 'vercel.json', 'index.html', 'styles.css', 'script.js', 'projects-data.js', 'projects-meta.js', 'avatar.svg', 'Christian_Capuyan_Resume.pdf', 'robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'sw.js', 'assistant.js'
foreach ($f in $files) {
  $src = Join-Path $root $f
  if (Test-Path $src) { Copy-Item $src $out } else { Write-Host "  missing: $f" -ForegroundColor Yellow }
}

# Profile photo
New-Item -ItemType Directory -Force (Join-Path $out 'images') | Out-Null
Copy-Item (Join-Path $root 'images\profile.png') (Join-Path $out 'images\profile.png')

# Featured project screenshots
Copy-Item (Join-Path $root 'featured') $out -Recurse -Force

# Jersey Studio
Copy-Item (Join-Path $root 'studio') $out -Recurse -Force

# App downloads (GlassFrame installer and APK)
if (Test-Path (Join-Path $root 'downloads')) { Copy-Item (Join-Path $root 'downloads') $out -Recurse -Force }

# Shann Photo Studio (source folder: suga): the web version and its Android app
$suga = Join-Path $out 'shann-photo-studio'
New-Item -ItemType Directory -Force $suga, (Join-Path $suga 'attire'), (Join-Path $out 'downloads') | Out-Null
foreach ($f in 'index.html', 'suga.css', 'engine.js', 'wear.js', 'app.js') { Copy-Item (Join-Path $root "suga\$f") $suga }
foreach ($d in 'fonts', 'ai') { Copy-Item (Join-Path $root "suga\$d") $suga -Recurse -Force }
Copy-Item (Join-Path $root 'suga\attire\*.webp') (Join-Path $suga 'attire')
Copy-Item (Join-Path $root 'suga\android\Shann-Photo-Studio.apk') (Join-Path $out 'downloads')

# Stained Glass Studio (source folder: glass)
$glass = Join-Path $out 'stained-glass'
New-Item -ItemType Directory -Force $glass | Out-Null
Copy-Item (Join-Path $root 'glass\index.html') $glass

# App icons (PWA)
Copy-Item (Join-Path $root 'icons') $out -Recurse -Force

# Small web copies of the projects (made by update-projects.bat)
$web = Join-Path $root 'images\work\_web'
if (Test-Path $web) {
  $dest = Join-Path $out 'images\work\_web'
  New-Item -ItemType Directory -Force $dest | Out-Null
  Copy-Item (Join-Path $web '*') $dest -Recurse
} else {
  Write-Host "  No project images yet: run update-projects.bat first." -ForegroundColor Yellow
}

$all = Get-ChildItem $out -Recurse -File
$big = $all | Where-Object Length -gt 25MB
Write-Host ""
Write-Host ("Done! website folder: {0} files, {1:n1} MB" -f $all.Count, (($all | Measure-Object Length -Sum).Sum / 1MB)) -ForegroundColor Green
if ($big) { Write-Host "  These files are over 25 MB (GitHub web upload limit):" -ForegroundColor Yellow; $big | ForEach-Object { "   $($_.FullName)" } }
Write-Host "Upload everything INSIDE the website folder to your GitHub repository."
