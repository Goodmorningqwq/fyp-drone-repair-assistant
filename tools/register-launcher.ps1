param([switch]$Uninstall)
$ErrorActionPreference = 'Stop'
$path = 'HKCU:\Software\Classes\aae21-fyp-chat'
$server = (Resolve-Path -LiteralPath (Join-Path (Split-Path $PSScriptRoot) 'app.py')).Path
$python = (Get-Command pythonw.exe -CommandType Application | Select-Object -First 1).Source
# The URL itself is deliberately not passed to the executable.
$command = '"{0}" "{1}" --serve' -f $python,$server
if (Test-Path -LiteralPath $path) {
    $registered = (Get-Item -LiteralPath "$path\shell\open\command").GetValue('')
    if ($registered -eq ('"System.Object[]" "{0}" --serve' -f $server)) {
        Set-Item -LiteralPath "$path\shell\open\command" -Value $command
        $registered = $command
    }
    if ($registered -ne $command) { throw 'This launcher name is already in use.' }
    if ($Uninstall) {
        Remove-Item -LiteralPath $path -Recurse
        Write-Output 'Removed this project launcher.'
    }
    return
}
if ($Uninstall) {return}
New-Item -Path "$path\shell\open\command" -Force | Out-Null
Set-Item -LiteralPath $path -Value 'URL:AAE21 Drone Support'
New-ItemProperty -LiteralPath $path -Name 'URL Protocol' -Value '' -PropertyType String | Out-Null
Set-Item -LiteralPath "$path\shell\open\command" -Value $command
(Get-Item -LiteralPath "$path\shell\open\command").GetValue('')
