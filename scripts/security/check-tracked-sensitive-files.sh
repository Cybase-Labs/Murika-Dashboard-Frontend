#!/usr/bin/env bash
set -eu

git ls-files -z | {
  failed=0
  while IFS= read -r -d '' path; do
    name=${path##*/}

    case "$path" in
      init | .pnpm-store/* | .tanstack/tmp/* | .tmp/*)
        printf 'Tracked executable/cache artifact is forbidden: %s\n' "$path" >&2
        failed=1
        ;;
    esac

    case "$name" in
      .env.example | .env.*.example) ;;
      .env | .env.*)
        printf 'Tracked environment file is forbidden: %s\n' "$path" >&2
        failed=1
        ;;
    esac

    case "$name" in
      *.pem | *.key | *.p12 | *.pfx)
        printf 'Tracked private-key container is forbidden: %s\n' "$path" >&2
        failed=1
        ;;
    esac

    # Binary-looking assets must actually be binary: scripts disguised as
    # fonts or images are a known payload-delivery technique.
    case "$name" in
      *.woff | *.woff2 | *.ttf | *.otf | *.eot | *.orc | *.png | *.jpg | *.jpeg | *.gif | *.ico | *.webp)
        if [ -f "$path" ] && command -v file >/dev/null 2>&1; then
          if file -b "$path" | grep -qiE 'ascii|text|script'; then
            printf 'Text/script content masquerading as a binary asset: %s\n' "$path" >&2
            failed=1
          fi
        fi
        ;;
    esac

    # Obfuscated JavaScript signatures. scripts/security is skipped so the
    # detectors themselves do not match their own patterns.
    case "$path" in
      scripts/security/*) continue ;;
    esac

    if grep -Iq . "$path" 2>/dev/null; then
      if grep -Eq -- '-----BEGIN (RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY( BLOCK)?-----' "$path"; then
        printf 'Private-key marker found in tracked file: %s\n' "$path" >&2
        failed=1
      fi
      if grep -Eq 'while\(!!\[\]\)|_0x[0-9a-f]{4,}\(|global\[.!\]=' "$path"; then
        printf 'Obfuscated JavaScript payload signature found: %s\n' "$path" >&2
        failed=1
      fi
      if grep -Eq 'eval[[:space:]]*\(' "$path" &&
        grep -Eq 'atob[[:space:]]*\(|node-fetch|fetch[[:space:]]*\(' "$path"; then
        printf 'Remote/dynamic code execution pattern found: %s\n' "$path" >&2
        failed=1
      fi
      if awk 'length($0) > 10000 { found=1; exit } END { exit !found }' "$path"; then
        printf 'Suspiciously long text line found: %s\n' "$path" >&2
        failed=1
      fi
    fi
  done

  exit "$failed"
}
