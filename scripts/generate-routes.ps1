$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Escape-Attr([string]$s) {
  if (-not $s) { return '' }
  return $s.Replace('&', '&amp;').Replace('"', '&quot;').Replace('<', '&lt;').Replace('>', '&gt;')
}

function Write-RouteHtml([string]$template, [string]$outRelPath, [string]$title, [string]$desc, [string]$url) {
  $tEsc = Escape-Attr $title
  $dEsc = Escape-Attr $desc
  $uEsc = Escape-Attr $url

  $html = $template
  $html = [regex]::Replace($html, '<title>.*?</title>', "<title>$tEsc</title>", 'Singleline')
  $html = [regex]::Replace($html, '<meta name="description" content="[^"]*">', "<meta name=""description"" content=""$dEsc"">")
  $html = [regex]::Replace($html, '<meta property="og:title" content="[^"]*">', "<meta property=""og:title"" content=""$tEsc"">")
  $html = [regex]::Replace($html, '<meta property="og:description" content="[^"]*">', "<meta property=""og:description"" content=""$dEsc"">")
  $html = [regex]::Replace($html, '<meta property="og:url" content="[^"]*">', "<meta property=""og:url"" content=""$uEsc"">")

  $fullPath = Join-Path $root $outRelPath
  $dir = Split-Path -Parent $fullPath
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  [IO.File]::WriteAllText($fullPath, $html, $utf8NoBom)
}

$codexTpl = Get-Content -Path (Join-Path $root 'index.html') -Raw -Encoding UTF8
$recodTpl = Get-Content -Path (Join-Path $root 'recodified\index.html') -Raw -Encoding UTF8

$generated = 0

# 1. Static top-level Codex routes
Write-RouteHtml $codexTpl 'acts\index.html' 'Положення і порядки (20 актів) — Кодекс ФРІ' "Повний каталог усіх 20 підзаконних положень, порядків, правил і концепцій ВМГО «ФРІ» з датами редакцій та PDF-оригіналами." 'https://zolotar.team/fri-code/acts'
Write-RouteHtml $codexTpl 'krk\index.html' 'Практика Контрольно-ревізійної комісії — Кодекс ФРІ' "Чинні безстрокові приписи та ключові роз’яснення Контрольно-ревізійної комісії ВМГО «ФРІ»." 'https://zolotar.team/fri-code/krk'
Write-RouteHtml $codexTpl 'history\index.html' 'Історія Статуту ФРІ (2006–2026) — Кодекс ФРІ' "Еволюція 14 редакцій Статуту ВМГО «ФРІ» за 20 років із PDF-архівом та розумним текстовим порівнянням (diff)." 'https://zolotar.team/fri-code/history'
$generated += 3

# 2. All 21 Acts in Codex
Get-ChildItem -Path (Join-Path $root 'data\acts\*.js') | ForEach-Object {
  $txt = Get-Content -Path $_.FullName -Raw -Encoding UTF8
  $blocks = $txt -split "window\.FRI_ACTS\['"
  for ($i = 1; $i -lt $blocks.Count; $i++) {
    $b = $blocks[$i]
    if ($b -match "^([^']+)'\]") {
      $actId = $Matches[1]
      $title = if ($b -match "title:\s*'([^']+)'") { $Matches[1] } else { $actId }
      $summary = if ($b -match "summary:\s*'([^']+)'") { $Matches[1] } else { "Повний текст документа «$title» у Кодексі ФРІ." }
      Write-RouteHtml $codexTpl "acts\$actId\index.html" "$title — Кодекс ФРІ" $summary "https://zolotar.team/fri-code/acts/$actId"
      $generated++
    }
  }
}

# 3. All 9 Titles & ~39 Articles in Codex
$codexData = Get-Content -Path (Join-Path $root 'data\codex.js') -Raw -Encoding UTF8
$titleBlocks = $codexData -split "\{\s*\r?\n\s*id:\s*'title-"
for ($i = 1; $i -lt $titleBlocks.Count; $i++) {
  $tb = $titleBlocks[$i]
  if ($tb -match "^(\d+)'") {
    $tNum = $Matches[1]
    $tId = "title-$tNum"
    $tTitle = if ($tb -match "title:\s*'([^']+)'") { $Matches[1] } else { "Розділ $tNum" }
    $tDesc = if ($tb -match "shortDesc:\s*'([^']+)'") { $Matches[1] } else { "Розділ $tNum Кодексу ФРІ." }
    Write-RouteHtml $codexTpl "codex\$tId\index.html" "Розділ $tNum. $tTitle — Кодекс ФРІ" $tDesc "https://zolotar.team/fri-code/codex/$tId"
    $generated++

    $artBlocks = $tb -split "\{\s*\r?\n\s*id:\s*'art-"
    for ($j = 1; $j -lt $artBlocks.Count; $j++) {
      $ab = $artBlocks[$j]
      if ($ab -match "^([^']+)'") {
        $aId = "art-$($Matches[1])"
        $aNum = if ($ab -match "num:\s*'([^']+)'") { $Matches[1] } else { '' }
        $aTitle = if ($ab -match "title:\s*'([^']+)'") { $Matches[1] } else { $aId }
        $aSum = if ($ab -match "summary:\s*'([^']+)'") { $Matches[1] } else { "$aNum $aTitle — Кодекс ФРІ." }
        Write-RouteHtml $codexTpl "codex\$tId\$aId\index.html" "$aNum $aTitle — Кодекс ФРІ" $aSum "https://zolotar.team/fri-code/codex/$tId/$aId"
        $generated++
      }
    }
  }
}

# 4. All 9 Books & 65 Articles in Zvid FRI (recodified)
Get-ChildItem -Path (Join-Path $root 'recodified\data\books-*.js') | ForEach-Object {
  $txt = Get-Content -Path $_.FullName -Raw -Encoding UTF8
  $bookBlocks = $txt -split "\{\s*\r?\n\s*id:\s*'book-"
  for ($i = 1; $i -lt $bookBlocks.Count; $i++) {
    $bb = $bookBlocks[$i]
    if ($bb -match "^(\d+)'") {
      $bNum = $Matches[1]
      $bId = "book-$bNum"
      $bRoman = if ($bb -match "roman:\s*'([^']+)'") { $Matches[1] } else { $bNum }
      $bTitle = if ($bb -match "title:\s*'([^']+)'") { $Matches[1] } else { "Книга $bRoman" }
      $bOver = if ($bb -match "overview:\s*'([^']+)'") { $Matches[1] } else { "Книга $bRoman Зводу ФРІ." }
      Write-RouteHtml $recodTpl "recodified\$bId\index.html" "Книга $bRoman. $bTitle — Звід ФРІ" $bOver "https://zolotar.team/fri-code/recodified/$bId"
      $generated++

      $artBlocks = $bb -split "\{\s*\r?\n\s*id:\s*'st-"
      for ($j = 1; $j -lt $artBlocks.Count; $j++) {
        $ab = $artBlocks[$j]
        if ($ab -match "^(\d+)'") {
          $stNum = $Matches[1]
          $stId = "st-$stNum"
          $stTitle = if ($ab -match "title:\s*'([^']+)'") { $Matches[1] } else { "Стаття $stNum" }
          $stOver = if ($ab -match "overview:\s*'([^']+)'") { $Matches[1] } else { "Стаття $stNum. $stTitle — Звід ФРІ." }
          Write-RouteHtml $recodTpl "recodified\$bId\$stId\index.html" "Стаття $stNum. $stTitle — Звід ФРІ" $stOver "https://zolotar.team/fri-code/recodified/$bId/$stId"
          $generated++
        }
      }
    }
  }
}

# 5. Handbooks & Calendar pages in Zvid FRI (recodified/handbooks, recodified/calendar)
Write-RouteHtml $recodTpl 'recodified\calendar\index.html' "Календар ФРІ — Дати та строки — Звід ФРІ" "Усі фіксовані дати, регулярні цикли та процесуальні строки з усіх внутрішніх нормативних актів ВМГО «ФРІ»." 'https://zolotar.team/fri-code/recodified/calendar'
$generated++
Write-RouteHtml $recodTpl 'recodified\handbooks\index.html' "Гайди для органів і ролей (25) — Звід ФРІ" "Зведені карти обов’язків, погоджень, звітування та типових порушень для всіх органів, служб і ролей ВМГО «ФРІ»." 'https://zolotar.team/fri-code/recodified/handbooks'
$generated++

$dutiesTxt = Get-Content -Path (Join-Path $root 'recodified\data\organ-duties.js') -Raw -Encoding UTF8
$dutiesBlocks = $dutiesTxt -split "\r?\n  '(st-\d+)':\s*\{"
for ($i = 1; $i -lt $dutiesBlocks.Count; $i += 2) {
  $stId = $dutiesBlocks[$i]
  $db = $dutiesBlocks[$i + 1]
  $rTitle = if ($db -match "roleTitle:\s*'([^']+)'") { $Matches[1] } else { $stId }
  $rSub = if ($db -match "subtitle:\s*'([^']+)'") { $Matches[1] } else { "Гайд для ролі: $rTitle." }
  Write-RouteHtml $recodTpl "recodified\handbooks\$stId\index.html" "$rTitle — Гайди для органів і ролей — Звід ФРІ" $rSub "https://zolotar.team/fri-code/recodified/handbooks/$stId"
  $generated++
}

Write-Output "Generated $generated static route HTML files with OpenGraph metadata."
