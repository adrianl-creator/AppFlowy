# AppFlowy fork - Windows dev build (see memory: appflowy-fork-mcp)
$ErrorActionPreference = 'Continue'
Remove-Item Env:NoDefaultCurrentDirectoryInExePath -ErrorAction SilentlyContinue
$env:CARGO_BUILD_JOBS = '2'
$env:CARGO_PROFILE_DEV_DEBUG = '0'
$env:CARGO_INCREMENTAL = '0'
$env:LIBCLANG_PATH = 'C:\Program Files\LLVM\bin'
$env:VCPKG_ROOT = 'C:\Users\landa\dev\vcpkg'
$env:PATH = "C:\Users\landa\dev\flutter\bin;$env:LOCALAPPDATA\Pub\Cache\bin;$env:USERPROFILE\.cargo\bin;C:\Program Files\Git\usr\bin;C:\Program Files\LLVM\bin;$env:PATH"
Set-Location "$PSScriptRoot\frontend"
cargo make --profile development-windows-x86 appflowy-windows-dev
$out = "$PSScriptRoot\frontend\appflowy_flutter\build\windows\x64\runner\Debug"
Get-Item "$out\AppFlowy.exe", "$out\dart_ffi.dll" | Select-Object Name, LastWriteTime | Format-Table
