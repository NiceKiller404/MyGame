#!/usr/bin/env bash
# 僵尸防线3D — 全量回归测试（15 套） + 离线完整性检查
# 用法：在项目根目录执行  bash run_tests.sh
set -u
cd "$(dirname "$0")/.workbuddy" || exit 1

tests="zd_vm_test zd_mp_test zd_boot_test zd_feat_test zd_chain_test zd_dodge_test zd_v3_test zd_fuseui_test zd_fxtier_test zd_tune_test zd_crit_test zd_balance_test zd_v4_test zd_fxq_test zd_reset_test"
pass=0
fail=0
for t in $tests; do
  out=$(node "$t.js" 2>&1)
  code=$?
  last=$(printf "%s\n" "$out" | grep -E "RESULT:|passed," | tail -1)
  printf "%-18s exit=%s  %s\n" "$t" "$code" "$last"
  if [ $code -eq 0 ]; then pass=$((pass+1)); else fail=$((fail+1)); fi
done
echo "-------------------------------------------"
echo "测试套件: $((pass+fail)) 套，通过 $pass，失败 $fail"
echo "=== 离线完整性检查 ==="
node check_offline.js
exit $fail
