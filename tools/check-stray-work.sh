#!/usr/bin/env bash
# Lists work that would be lost if nobody remembered it: uncommitted edits in any worktree that are
# not already on origin/main, local commits that were never pushed, and stashes. Run before a merge
# round or a code freeze:  bash tools/check-stray-work.sh
# Whitespace and line-ending differences are ignored (a file counts as "on main" when it matches
# origin/main with all whitespace removed). Generated or local-only paths are skipped.
set -u
SKIP='(^|/)(\.env|uploads|uploads-test|perf-tmp|node_modules|dist|coverage)(/|$)|\.log$|vite\.demo\.config\.ts$'
strip() { tr -d ' \t\r\n'; }

git fetch -q --all --prune 2>/dev/null
found=0

echo "== Uncommitted changes not on origin/main"
while read -r wt; do
  [ -d "$wt" ] || continue
  # core.quotepath=off keeps non-ASCII names unquoted; read line by line so names with spaces stay whole.
  files=$( { git -c core.quotepath=off -C "$wt" diff HEAD --name-only 2>/dev/null; git -c core.quotepath=off -C "$wt" ls-files --others --exclude-standard 2>/dev/null; } | sort -u | grep -Ev "$SKIP")
  while IFS= read -r f; do
    [ -n "$f" ] && [ -f "$wt/$f" ] || continue
    if git -C "$wt" cat-file -e "origin/main:$f" 2>/dev/null &&
       [ "$(strip < "$wt/$f")" = "$(git -C "$wt" show "origin/main:$f" | strip)" ]; then
      continue
    fi
    # date -r <file> is GNU date (Git Bash, Linux); on macOS use: stat -f '%Sm' -t '%d/%m %H:%M' <file>
    echo "  $(basename "$wt") [$(git -C "$wt" branch --show-current)] $f  (sửa $(date -r "$wt/$f" '+%d/%m %H:%M'))"
    found=1
  done <<< "$files"
done < <(git worktree list --porcelain | sed -n 's/^worktree //p')

echo "== Local commits never pushed and not on origin/main"
for b in $(git for-each-ref --format='%(refname:short)' refs/heads); do
  # Unpushed, non-merge commits whose patch is not already on origin/main
  unpushed=$(git rev-list --no-merges "$b" --not --remotes 2>/dev/null)
  [ -n "$unpushed" ] || continue
  missing=$(git cherry origin/main "$b" 2>/dev/null | sed -n 's/^+ //p' | grep -Fx -f <(echo "$unpushed"))
  [ -n "$missing" ] || continue
  for c in $missing; do
    echo "  $b: $(git log -1 --format='%h %cd %s' --date=format:'%d/%m' "$c" | cut -c1-110)"
  done
  found=1
done

echo "== Stashes"
if [ -n "$(git stash list)" ]; then git stash list | sed 's/^/  /'; found=1; fi

if [ "$found" = 0 ]; then echo "Không còn gì sót."; else echo "Xem từng mục ở trên: đưa vào PR, hoặc bỏ hẳn nếu đã có trên main."; fi
