@echo off
echo Starting EBAT Development Server...
echo This script fixes the PDB linking issue on Windows

set RUSTFLAGS=-C link-arg=/DEBUG:NONE
echo RUSTFLAGS set to: %RUSTFLAGS%

npm run tauri dev

pause