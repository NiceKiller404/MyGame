@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
REM 僵尸防线3D — 全量回归测试（15 套） + 离线完整性检查
REM 用法：双击本文件或在命令行执行  run_tests.bat
cd /d "%~dp0.workbuddy"

set TESTS=zd_vm_test zd_mp_test zd_boot_test zd_feat_test zd_chain_test zd_dodge_test zd_v3_test zd_fuseui_test zd_fxtier_test zd_tune_test zd_crit_test zd_balance_test zd_v4_test zd_fxq_test zd_reset_test
set PASS=0
set FAIL=0

for %%t in (%TESTS%) do (
  node "%%t.js" > "%TEMP%\zd_test_out.txt" 2>&1
  if errorlevel 1 (
    echo %%t  FAILED
    type "%TEMP%\zd_test_out.txt" | findstr /R "RESULT: passed,"
    set /A FAIL+=1
  ) else (
    for /f "delims=" %%L in ('type "%TEMP%\zd_test_out.txt" ^| findstr /R "RESULT: passed,"') do set LAST=%%L
    echo %%t  OK  !LAST!
    set /A PASS+=1
  )
)
del "%TEMP%\zd_test_out.txt" >nul 2>&1
echo -------------------------------------------
echo 测试套件: 15 套，通过 %PASS%，失败 %FAIL%
echo === 离线完整性检查 ===
node check_offline.js
exit /b %FAIL%
