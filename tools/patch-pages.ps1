# Port the replica to a GitHub Pages project site at /igloo.inc/.
# Every replacement is idempotent and keeps the site working when served
# from the root (local `node tools/serve.js`) as well as from /igloo.inc/.
$root = Split-Path -Parent $PSScriptRoot
$enc = [Text.UTF8Encoding]::new($false)

$edits = @(
  @{ f = 'index.html'; a = 'src="/assets/index-2e130bc1.js"'; b = 'src="assets/index-2e130bc1.js"' },
  @{ f = 'assets\index-2e130bc1.js'; a = 'url(/assets/fonts/'; b = 'url(assets/fonts/' },
  @{ f = 'assets\index-2e130bc1.js'; a = '})();export{'; b = '})({relativePath:location.pathname.startsWith("/igloo.inc")?"igloo.inc":""});export{' },
  @{ f = 'assets\App3D-d68cb154.js'; a = 'new Worker("/assets/'; b = 'new Worker(`${q.absolutePath}/assets/' },
  @{ f = 'assets\App3D-d68cb154.js'; a = 'new a3({base:"",routes:'; b = 'new a3({base:location.pathname.startsWith("/igloo.inc")?"/igloo.inc":"",routes:' },

  # End section: only the GitHub link, no LinkedIn / X / Medium / igloo.inc handles.
  @{ f = 'assets\App3D-d68cb154.js';
     a = 'social:[{name:"X",link:"https://twitter.com/iglooinc"},{name:"LI",link:"https://www.linkedin.com/company/igloo-incorporated"}]';
     b = 'social:[{name:"GH",link:"https://github.com/Cyanexani/igloo.inc"}]' },
  @{ f = 'assets\App3D-d68cb154.js';
     a = 'links:[{title:"LinkedIn",url:"https://www.linkedin.com/company/igloo-incorporated",vdb:"peachesbody_64",scale:1.2},{title:"X / Twitter",url:"https://www.twitter.com/iglooinc",vdb:"x_64",scale:1.3},{title:"Medium",url:"https://medium.com/@iglooinc",vdb:"medium_32",scale:1.25}]';
     b = 'links:[{title:"GitHub",url:"https://github.com/Cyanexani/igloo.inc",vdb:"peachesbody_64",scale:1.2}]' }
)

$texts = @{}
foreach ($e in $edits) {
  $p = Join-Path $root $e.f
  if (-not $texts.ContainsKey($p)) { $texts[$p] = [IO.File]::ReadAllText($p) }
  $n = ([regex]::Matches($texts[$p], [regex]::Escape($e.a))).Count
  if ($n -eq 0) { Write-Output "skip (already patched): $($e.f) :: $($e.a.Substring(0, [Math]::Min(50, $e.a.Length)))"; continue }
  $texts[$p] = $texts[$p].Replace($e.a, $e.b)
  Write-Output "patched x$n : $($e.f)"
}
foreach ($k in $texts.Keys) { [IO.File]::WriteAllText($k, $texts[$k], $enc) }

# GitHub Pages has no SPA rewrite: a copy of the shell at 404.html lets the
# router resolve deep links like /igloo.inc/portfolio/pudgy-penguins.
$idx = Join-Path $root 'index.html'
[IO.File]::WriteAllText((Join-Path $root '404.html'), [IO.File]::ReadAllText($idx), $enc)
Write-Output 'wrote 404.html from index.html'
