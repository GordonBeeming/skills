#!/usr/bin/env bash
# browser-profile.sh - the Browser.app profile for the current project.
#
# One profile per project, shared by every agent, model and Claude account, so a sign-in made once is
# there for all of them. The name is `<owner>/<repo>` from the `origin` remote, so a sprig worktree
# and the main checkout land on the same profile.
#
# Usage: browser-profile.sh [--dir <path>] [--no-check | --create]
#   Prints the profile name. Exits 3 outside a git repo with an origin remote (the caller then names a
#   profile itself, or uses --private). A missing profile exits 4, or with --create is made by
#   `browser open about:blank --profile <name> --little` (`page open` won't create one; `open` does),
#   which leaves a small blank window. Never falls back to another profile.
set -uo pipefail

dir="$PWD"; check=1; create=0
while (( $# > 0 )); do
  case "$1" in
    --dir) dir="$2"; shift 2 ;;
    --no-check) check=0; shift ;;
    --create) create=1; shift ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "browser-profile: unknown argument $1" >&2; exit 2 ;;
  esac
done

url="$(git -C "$dir" remote get-url origin 2>/dev/null)" || {
  echo "browser-profile: $dir has no git origin, so there's no project profile. Pass --profile <name> (e.g. Personal, SSW) or --private." >&2
  exit 3
}
# https://host/owner/repo(.git), git@host:owner/repo(.git), ssh://git@host/owner/repo(.git)
path="${url%.git}"; path="${path%/}"
path="${path#*://}"; path="${path#*@}"; path="${path#*[:/]}"
repo="${path##*/}"
if [[ "$path" == */_git/* ]]; then
  owner="${path%%/*}"          # Azure DevOps: <org>/<project>/_git/<repo>
else
  owner="${path%/*}"; owner="${owner##*/}"
fi
if [[ -z "$owner" || -z "$repo" || "$path" != */* ]]; then
  echo "browser-profile: couldn't read owner/repo from origin '$url'" >&2
  exit 3
fi
name="$owner/$repo"

if (( check )); then
  "$(cd "$(dirname "$0")" && pwd)/ensure-running.sh" || exit $?
  list="$(browser profiles --json 2>/dev/null)" || { echo "browser-profile: 'browser profiles' failed; is Browser.app running?" >&2; exit 5; }
  if ! jq -e --arg n "$name" '.profiles | any(.name == $n)' <<<"$list" >/dev/null; then
    if (( ! create )); then
      echo "browser-profile: no Browser profile named '$name' yet. Run again with --create to make it." >&2
      exit 4
    fi
    browser open about:blank --profile "$name" --little --json >/dev/null 2>&1
    browser profiles --json 2>/dev/null | jq -e --arg n "$name" '.profiles | any(.name == $n)' >/dev/null || {
      echo "browser-profile: tried to create '$name' with 'browser open --profile' and it still isn't listed" >&2; exit 4; }
    echo "browser-profile: created Browser profile '$name' (a small blank window opened for it)" >&2
  fi
fi
printf '%s\n' "$name"
