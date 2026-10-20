#!/usr/bin/env bash
set -eu

git ls-files -z | {
failed=0
while IFS= read -r -d '' path; do
  name=${path##*/}
  case "$name" in
    .env.example|.env.*.example) ;;
    .env|.env.*)
      printf 'Tracked environment file is forbidden: %s\n' "$path" >&2
      failed=1
      ;;
  esac

  case "$name" in
    *.pem|*.key|*.p12|*.pfx)
      printf 'Tracked private-key container is forbidden: %s\n' "$path" >&2
      failed=1
      ;;
  esac

  if grep -Iq . "$path" 2>/dev/null &&
    grep -Eq -- '-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----' "$path"; then
    printf 'Private-key marker found in tracked file: %s\n' "$path" >&2
    failed=1
  fi
done

exit "$failed"
}
