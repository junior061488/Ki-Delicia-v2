# Ki Delicia Agente - instala o tema "Noite Dourada" no painel do programa do computador.
# Faz copia do painel antes de mudar. Para voltar: desfazer.bat
param([switch]$Desfazer)
$ErrorActionPreference = 'Stop'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$utf8 = New-Object System.Text.UTF8Encoding($false)
Write-Host ''
Write-Host '== Ki Delicia Agente: tema Noite Dourada ==' -ForegroundColor Yellow
$raizes = @("$env:LOCALAPPDATA\Programs", "$env:LOCALAPPDATA", "$env:APPDATA", "$env:ProgramFiles", "${env:ProgramFiles(x86)}",
  "$env:USERPROFILE\Desktop", "$env:USERPROFILE\OneDrive\Desktop", "$env:USERPROFILE\Documents", "$env:USERPROFILE\Downloads", "$env:USERPROFILE", "C:\") |
  Where-Object { $_ -and (Test-Path $_) } | Select-Object -Unique
$achados = @(); $asar = @()
foreach ($r in $raizes) {
  $prof = if ($r -eq 'C:\' -or $r -eq $env:USERPROFILE) { 3 } else { 5 }
  Get-ChildItem -Path $r -Recurse -Depth $prof -Filter 'index.html' -File -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch '\\node_modules\\|\\\$Recycle|\\Windows\\' } | ForEach-Object {
      try { $t = [IO.File]::ReadAllText($_.FullName, [Text.Encoding]::UTF8) } catch { return }
      if ($t -match 'window\.agente\.estado' -and $t -notmatch 'Painel do agente no site privado') { $achados += $_.FullName }
    }
  Get-ChildItem -Path $r -Recurse -Depth $prof -Filter 'app.asar' -File -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match 'agente|delicia' } | ForEach-Object { $asar += $_.FullName }
}
$achados = $achados | Select-Object -Unique
if (-not $achados) {
  Write-Host 'Nao achei o painel do agente como arquivo solto.' -ForegroundColor Red
  if ($asar) { Write-Host 'O programa esta empacotado em:'; $asar | ForEach-Object { Write-Host "  $_" }
    Write-Host 'Nesse caso mande esta pasta para o Claude junto com o caminho acima.' }
  else { Write-Host 'Abra a pasta do programa do agente e me diga onde ele esta instalado.' }
  Read-Host 'Enter para fechar'; exit 1
}
$css = [IO.File]::ReadAllText((Join-Path $aqui 'tema-noite-dourada.css'), [Text.Encoding]::UTF8)
$bloco = "<style id=""tema-noite-dourada"">`n$css`n</style>"
$padrao = '(?s)\s*<style id="tema-noite-dourada">.*?</style>'
foreach ($f in $achados) {
  $t = [IO.File]::ReadAllText($f, [Text.Encoding]::UTF8)
  $limpo = [regex]::Replace($t, $padrao, '')
  if ($Desfazer) {
    [IO.File]::WriteAllText($f, $limpo, $utf8); Write-Host "Tema retirado: $f" -ForegroundColor Green; continue
  }
  $copia = "$f.antes-do-tema-" + (Get-Date -Format 'yyyyMMdd-HHmmss')
  Copy-Item $f $copia
  $i = $limpo.LastIndexOf('</head>')
  if ($i -lt 0) { Write-Host "Pulei (sem </head>): $f"; continue }
  $novo = $limpo.Substring(0, $i) + $bloco + "`n" + $limpo.Substring($i)
  [IO.File]::WriteAllText($f, $novo, $utf8)
  Write-Host "Tema aplicado: $f" -ForegroundColor Green
  Write-Host "  copia do original: $copia"
}
Write-Host ''
Write-Host 'Pronto. Feche e abra o agente de novo (ou aperte Ctrl+R na janela dele).' -ForegroundColor Yellow
Read-Host 'Enter para fechar'
