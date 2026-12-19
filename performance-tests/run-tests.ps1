[CmdletBinding()]
param(
  [ValidateRange(1,8)][int]$Test = 1,
  [int[]]$Rates = @(10),
  [int[]]$Users = @(10),
  [ValidatePattern('^[1-9][0-9]*[sm]$')][string]$Duration = '30s',
  [int]$MaxVUs = 100,
  [switch]$Dashboard
)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  $scriptFile = Get-ChildItem ('tests/0{0}-*.js' -f $Test)
  $steps = @(1)
  if ($Test -eq 6) { $steps = $Users }
  elseif ($Test -ge 3) { $steps = $Rates }
  foreach ($step in $steps) {
    $target = if ($Test -eq 6) { 10 } else { $step }
    $vus = if ($Test -eq 6) { $step } else { 1 }
    $name = 'results/{0}-{1}-{2}' -f (Get-Date -Format 'yyyyMMdd-HHmmssfff'),$scriptFile.BaseName,$step
    $flags = @('run','--quiet','-e',"TARGET_RPS=$target",'-e',"USERS=$vus",
      '-e',"MAX_VUS=$MaxVUs",'-e',"DURATION=$Duration",'-e',"RESULT_FILE=$name.json")
    if ($Dashboard) {
      $flags += @('--out',"web-dashboard=port=-1&export=$name.html")
    }
    Write-Host "Running $name"
    & k6 @flags $scriptFile.FullName
    if ($LASTEXITCODE -ne 0) { throw "k6 exited with $LASTEXITCODE at $name. Inspect results before continuing." }
    if ($steps.Length -gt 1 -and $step -ne $steps[-1]) { Start-Sleep -Seconds 12 }
  }
} finally {
  Pop-Location
}
