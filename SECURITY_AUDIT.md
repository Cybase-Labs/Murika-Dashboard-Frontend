# Repository Security Audit

Audit date: 2026-10-20 (Africa/Kigali)

## Scope and limitations

All local branches, tags, locally cached remote-tracking branches, and their reachable history were inspected without running package installation, lifecycle, build, startup, or suspicious payload commands. An authenticated `git fetch --all --tags` was attempted, but GitHub rejected the configured SSH key. Findings for `origin/*` therefore describe the locally cached refs and must be refreshed before any remote update or history rewrite.

## Confirmed malicious artifacts

- `api.js` is a 29,135-byte, single-line obfuscated JavaScript payload. It decodes strings, reconstructs a function, and executes the decoded result. SHA-256: `cd142a0e9fba1c65d31d5bb1e66d81a3714ec1877a5705ed0a95e31f85d40f72`.
- `package.json` on affected tips prepends `node api.js &&` to both `dev` and `build`, causing routine development and build commands (including Docker builds) to execute the payload.
- `src/features/content/categories/components/creative-category/public/fonts/fa-solid-900.woff2` is not a font. It is a 38,939-byte ASCII JavaScript payload with obfuscation and process-spawn behavior. SHA-256: `ebf494f388eca3d3de2d6678bddd30980f7dcb8e025b4491e484fb33ebd383f2`.
- `.vscode/tasks.json` runs the fake font file with Node on folder open and hides the task output. `.vscode/settings.json` enables automatic tasks, creating a separate persistence/execution path on macOS/Linux and Windows.

The payloads were not executed or dynamically deobfuscated. Their concealed behavior means every machine or runner that may have executed them must be treated as potentially compromised.

## Affected refs and introduction commits

The confirmed malicious files are present at these locally cached tips: `origin/main` (`67b676a`), `origin/develop` (`d44f9a7`), `origin/staging` (`cadd630`), `origin/ecommerce` (`fe2e7c4`), `origin/dashboards` (`e422ca2`), and `origin/verification` (`b2538a6`). The symbolic `origin/HEAD` points to the affected `origin/main` tip.

The same four malicious blobs were added independently in:

- `b2538a6a584c340e0f5dcef542d28cb0033cb01d` by `honorine22`, 2026-03-12, on the verification lineage.
- `e422ca274e6d1220e4bfc03b1a9633913a41b6f5` by `honorine22`, 2026-04-20, on the dashboards lineage.
- `fe2e7c4d66a5df864cc1ea5c533e9281b0fee3b1` by `honorine22`, 2026-08-26, on the ecommerce lineage.

Merge commits `d44f9a7aa53377a8948c6a54ea59d0dbac88b274`, `cadd6304bd66481c1a59eaa374396168b395a204`, and `eb34ccd739aa1c6ebc6ca2f0e1a4188be099de4a` propagated affected trees between branch lineages. Authorship records identify who committed the changes, not necessarily who controlled the account or workstation.

The current local tips `fix/post-job` (`928f458`), `ecommerce` (`ad975b6`), and `main` (`348a6dc`) do not contain the four malicious files or the `node api.js` script hooks. The malicious objects remain reachable through cached remote history.

## Startup, install, deployment, and CI behavior

- Affected `dev` scripts run `node api.js` before Vite (port 3000 or 4000 depending on the branch).
- Affected `build` scripts run `node api.js` before TypeScript and Vite. Dockerfiles run `pnpm install --frozen-lockfile` and then `pnpm build`, so affected Docker builds execute the payload.
- No `preinstall`, `install`, `postinstall`, `prepare`, `prestart`, `start`, or `poststart` package scripts were found at inspected tips.
- The current safe scripts are Vite `dev`, cache-cleaning `dev:clean`, TypeScript/Vite `build`, ESLint, Vite preview, Prettier, and Knip.
- Deployment workflows build and push containers, copy Compose files over SCP, connect over SSH, log in to GHCR, run `docker compose pull/up`, and prune unused images. Docker health checks use `curl` only against local HTTP; this is legitimate.
- The VS Code folder-open task is malicious and is the only observed automatic editor task.

## Dependencies and lockfiles

No typo-squatted or dependency-confusion package was confirmed from the manifests. `dotenv` and `node-fetch` initially looked incident-adjacent but are used by `knip.config.ts` and are retained as legitimate. Large lockfile changes in two introduction commits are substantially line-ending rewrites. The primary malicious additions were the payload files and execution hooks, not a confirmed malicious registry dependency.

No dependency installation, lifecycle hook, build, or startup command was run during this audit.

## Secrets and sensitive files

No committed `.env` variant (other than safe `.env.example` templates), private-key marker, common high-confidence provider token, or high-confidence credential assignment was found in the reachable history using value-redacted scans. No secret value was printed or added to this report.

Absence of a detected committed secret does not make credentials safe: the payload ran in contexts that could access environment variables, files, SSH agents, browser/session data, CI tokens, and deployment credentials.

## Font and binary findings

The fake `fa-solid-900.woff2` is confirmed malicious because its actual type is ASCII JavaScript and it is explicitly executed by the hidden VS Code task. The other inspected Font Awesome `.ttf`, `.woff`, `.woff2`, `.eot`, and `.svg` assets have format-appropriate signatures and consistent blobs across affected branch tips. They are legitimate/false positives and must not be removed merely because they were committed alongside the attack.

No unexpected executable binary header or embedded archive was found in the inspected font set.

## Branch divergence

- Local `main` is 82 commits behind cached `origin/main`.
- Local `ecommerce` is 2 commits ahead and 1 behind cached `origin/ecommerce`.
- Local `fix/post-job` matches `origin/fix/post-job`; it is 7 commits ahead of cached `origin/main` in its own lineage.
- `origin/develop` has materially different history from `main` and the other active lineages.

No branch was reset, realigned, deleted, or force-updated.

## Defensive changes

- `.gitignore` now ignores `.env` and `.env.*` while preserving `.env.example` and `.env.*.example`.
- `.github/workflows/security.yml` uses read-only permissions, scans pushes and pull requests, rejects tracked environment/private-key files, detects suspicious package lifecycle changes, and runs the official Gitleaks CLI container pinned to immutable digest `sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f`.
- The workflow does not use `gitleaks/gitleaks-action` and does not require `GITLEAKS_LICENSE`.

## Required credential rotation and incident response

Rotate or revoke every credential available to any developer machine, CI runner, or deployment host that opened an affected checkout with trusted automatic VS Code tasks or ran `dev`, `build`, or a Docker build after the applicable introduction date. At minimum review and rotate:

- GitHub personal/access tokens, Actions tokens where persistent exposure is possible, deploy keys, and SSH keys/agents.
- Production and staging VPS SSH keys and host credentials.
- GHCR/container-registry credentials.
- All secrets in local `.env*` files and CI/CD secret stores, including API URLs carrying credentials, OAuth client secrets, database credentials, and third-party API tokens.
- Cloud credentials, package-registry tokens, signing keys, and browser/session credentials accessible on affected machines.

Isolate and investigate affected endpoints/runners, review GitHub audit logs and workflow runs, and check deployment hosts for persistence and unauthorized access. Rotation is required even though the repository scan did not reveal literal credential values.

## Remaining manual actions

1. Restore authenticated GitHub access and fetch all refs/tags again before cleanup.
2. Create and verify a recovery bundle, clone an isolated mirror, and use `git-filter-repo` there to remove `api.js`, the fake `fa-solid-900.woff2`, and the malicious VS Code task/settings versions from all affected history while preserving `.env.example` templates and legitimate fonts.
3. Remove `node api.js &&` from affected historical `package.json` versions as part of the rewrite, then verify every rewritten ref, diff, object reachability, branch divergence, and Gitleaks result.
4. Coordinate protected-branch changes and use only `--force-with-lease` for authorized rewritten refs. Never use unrestricted `--force`.
5. Apply the forward-remediation commit to every active affected branch even if a history rewrite is deferred.

No push, force-push, remote branch deletion, repository-setting change, pull request, reflog pruning, or garbage collection was performed.
