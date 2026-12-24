# Windows:  powershell -ExecutionPolicy Bypass -File build.ps1        -> data\ -> out\
#           powershell -ExecutionPolicy Bypass -File build.ps1 demo   -> demo\ -> out\demo\
param([string]$Mode = "")
$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$src = Join-Path $root "data"; $out = Join-Path $root "out"
if ($Mode -eq "demo") { $src = Join-Path $root "demo"; $out = Join-Path $out "demo" }
$utf8 = New-Object System.Text.UTF8Encoding($false)
function ReadText($p) { [IO.File]::ReadAllText($p, $utf8) }
foreach ($f in "people.json", "story.json") { if (-not (Test-Path -LiteralPath (Join-Path $src $f))) { throw "No file: $src\$f" } }
[void][IO.Directory]::CreateDirectory($out)

function JsonTag($id, $file) { '<script type="application/json" id="' + $id + '">' + "`n" + (ReadText (Join-Path $src $file)).Replace('</', '<\/') + "`n</script>`n" }
function Images($folders) {
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append('<script>window.__IMG={')
  foreach ($d in $folders) {
    $dir = Join-Path $src $d
    if (-not (Test-Path -LiteralPath $dir)) { continue }
    foreach ($f in Get-ChildItem -LiteralPath $dir -File) {
      $m = switch ($f.Extension.ToLower()) { ".jpg" { "jpeg" } ".jpeg" { "jpeg" } ".png" { "png" } ".webp" { "webp" } default { "" } }
      if (-not $m) { continue }
      [void]$sb.Append('"' + $f.Name + '":"data:image/' + $m + ';base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName)) + '",' + "`n")
    }
  }
  [void]$sb.Append("};</script>`n"); $sb.ToString()
}
function Page($full) {
  $data = (JsonTag "d-people" "people.json") + (JsonTag "d-story" "story.json")
  if ($full) {
    if (Test-Path -LiteralPath (Join-Path $src "private.json")) { $data += JsonTag "d-private" "private.json" }
    else { $data += '<script type="application/json" id="d-private">{}</script>' + "`n" }
    $data += Images @("img", "img-private")
  } else { $data += Images @("img") }
  $h = ReadText (Join-Path $root "site\index.html")
  $h = $h.Replace('<!-- @style -->', "<style>`n" + (ReadText (Join-Path $root "site\style.css")) + "</style>")
  $h = $h.Replace('<!-- @app -->', "<script>`n" + (ReadText (Join-Path $root "site\app.js")) + "</script>")
  $h.Replace('<!-- @data -->', $data)
}
[IO.File]::WriteAllText((Join-Path $out "public.html"), (Page $false), $utf8)
[IO.File]::WriteAllText((Join-Path $out "full.html"), (Page $true), $utf8)
Write-Output "OK: $out\public.html, $out\full.html"
