# Downloads the igloo.inc runtime assets (geometries, textures, audio, fonts,
# decoders, workers) into assets/, keeping the site's own layout.
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
$base = 'https://www.igloo.inc/assets'
$root = Join-Path $PSScriptRoot '..\assets'
$ua = @{ 'User-Agent' = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'; 'Referer' = 'https://www.igloo.inc/' }

$files = @(
  # --- geometry (draco-compressed) ---
  'geometries/igloo.drc',
  'geometries/igloo/igloo_cage.drc',
  'geometries/igloo/igloo_outline.drc',
  'geometries/igloo/patch.drc',
  'geometries/ground.drc',
  'geometries/mountain.drc',
  'geometries/floor.drc',
  'geometries/blurrytext.drc',
  'geometries/blurrytext_cylinder.drc',
  'geometries/ceilingsmoke.drc',
  'geometries/intro_particles.drc',
  'geometries/shattered_ring.drc',
  'geometries/shattered_ring2.drc',
  'geometries/shattered_ring_smoke.drc',
  'geometries/smoke_trail.drc',
  'geometries/cubes/background_shapes.drc',
  'geometries/cubes/cube1.drc',
  'geometries/cubes/cube3.drc',
  'geometries/pudgy.drc',
  'geometries/overpass_logo.drc',
  # --- textures (ktx2 / exr / png) ---
  'images/bokeh.ktx2',
  'images/caustics.ktx2',
  'images/clouds_noise.ktx2',
  'images/floor_color.ktx2',
  'images/frost-datatexture.ktx2',
  'images/mosaic.ktx2',
  'images/numbers-datatexture.ktx2',
  'images/perlin-datatexture.ktx2',
  'images/perlin-datatexture.png',
  'images/scroll-datatexture.ktx2',
  'images/shapes_blurred.ktx2',
  'images/wind_noise.ktx2',
  'images/igloo/ground_color.ktx2',
  'images/igloo/ground_glow.ktx2',
  'images/igloo/ground_sansigloo_color.ktx2',
  'images/igloo/igloo_color.ktx2',
  'images/igloo/igloo_exploded_color.ktx2',
  'images/igloo/igloo_scene.ktx2',
  'images/igloo/mountain_color.ktx2',
  'images/igloo/numbers.ktx2',
  'images/igloo/triangles_tiling.ktx2',
  'images/noises/blue-8-128-rgb.ktx2',
  'images/ui/arrow-datatexture.ktx2',
  'images/ui/close-datatexture.ktx2',
  'images/ui/logo-datatexture.ktx2',
  'images/ui/sound-datatexture.ktx2',
  'images/ui/visit-datatexture.ktx2',
  'images/uv/uvchecker-srgb.ktx2',
  'images/uv/uvchecker-srgb.png',
  'images/cubes/advect.png',
  'images/cubes/bg.png',
  'images/cubes/blurrytext_atlas.ktx2',
  'images/cubes/cube_scene.ktx2',
  'images/cubes/dot_pattern.ktx2',
  'images/cubes_env.exr',
  'images/cubes/cube1_normal.ktx2',
  'images/cubes/cube1_roughness.ktx2',
  'images/cubes/cube3_normal.ktx2',
  'images/cubes/cube3_roughness.ktx2',
  'images/cubes/pudgy_color.ktx2',
  'images/cubes/overpass_logo_color.ktx2',
  'images/shattered_ring_color.ktx2',
  'images/shattered_ring_ao.ktx2',
  'images/shattered_ring2_color.ktx2',
  'images/shattered_ring2_ao.ktx2',
  'images/pudgy_dark_color.ktx2',
  'images/overpass_logo_dark_color.ktx2',
  # --- volume textures (Manifesto link effect) ---
  'images/volumes/peachesbody_64.ktx2',
  'images/volumes/x_64.ktx2',
  'images/volumes/medium_32.ktx2',
  # --- fonts ---
  'fonts/IBMPlexMono-Medium-datatexture.ktx2',
  'fonts/IBMPlexMono-Medium.json',
  # --- audio ---
  'audio/beeps.ogg',
  'audio/beeps2.ogg',
  'audio/beeps3.ogg',
  'audio/circles.ogg',
  'audio/click-project.ogg',
  'audio/enter-project.ogg',
  'audio/igloo.ogg',
  'audio/leave-project.ogg',
  'audio/logo.ogg',
  'audio/manifesto.ogg',
  'audio/music-highq.ogg',
  'audio/particles.ogg',
  'audio/project-text.ogg',
  'audio/room.ogg',
  'audio/shard.ogg',
  'audio/ui-long.ogg',
  'audio/ui-short.ogg',
  'audio/wind.ogg',
  # --- decoders + workers ---
  'libs/draco/draco_decoder.wasm',
  'libs/draco/draco_wasm_wrapper.js',
  'libs/draco/draco_decoder.js',
  'libs/basis/basis_transcoder.js',
  'libs/basis/basis_transcoder.wasm',
  'audioworker-036a09db.js',
  'bitmapworker-046527f8.js',
  'exrworker-41cbee65.js',
  'msdfworker-ac346fa7.js'
)

$ok = 0; $miss = New-Object System.Collections.Generic.List[string]; $failed = New-Object System.Collections.Generic.List[string]
foreach ($f in $files) {
  $dest = Join-Path $root ($f -replace '/', '\')
  $dir = Split-Path -Parent $dest
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force $dir | Out-Null }
  if ((Test-Path $dest) -and ((Get-Item $dest).Length -gt 0)) { $ok++; continue }
  try {
    Invoke-WebRequest -Uri "$base/$f" -Headers $ua -OutFile $dest -TimeoutSec 60
    $len = (Get-Item $dest).Length
    if ($len -lt 64) { throw "too small ($len bytes)" }
    $ok++
  } catch {
    if (Test-Path $dest) { Remove-Item $dest -Force }
    $code = $null
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    if ($code -eq 404) { $miss.Add($f) } else { $failed.Add("$f :: $($_.Exception.Message)") }
  }
}
"downloaded: $ok / $($files.Count)"
if ($miss.Count) { "not on server (404):"; $miss | ForEach-Object { "  $_" } }
if ($failed.Count) { "failed:"; $failed | ForEach-Object { "  $_" } }
$total = (Get-ChildItem $root -Recurse -File | Measure-Object Length -Sum)
"assets on disk: $($total.Count) files, $([math]::Round($total.Sum / 1MB, 1)) MB"
