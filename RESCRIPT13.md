# Artifact-only ReScript 13 compatibility build

This fork preserves ReScriptRelay 4.6.0 / Relay 20.1.1 behavior while targeting
ReScript **13.0.0-alpha.7**. It is not an npm publication or a general v13 release.
The package is private pending distribution/release ownership review.

## Immutable inputs

- ReScriptRelay base: `4b29b43621ce166716ad7279a2f8b4b5c38ebb9c` (tag 4.6.0).
- Original generator base: `24c0ec9503478184bdd54b69dcd661650bbcb196`.
- Validated generator source: `Bushuo/relay@87d4e1d933fb900599e27289f2e3f39e48881cfc`.
- Rust 1.93.1 and unchanged generator Cargo.lock were used by its native jobs.
- Original npm 4.6.0 archive is SHA-512 verified before preserving PPX bytes.

The native fork branch restores exactly the validated source tree above after
reverting an unrelated Watchman compatibility experiment through normal commits.
The three v13 raw-template fixes and native regression tests remain intact.

## Artifact-only workflow

Dispatch `.github/workflows/build-release.yml`. It reuses the successful macOS
ARM64 and Bookworm Linux x64 native build/test artifacts from immutable run
47714209549, avoiding duplicate hosted Rust builds. That run's old consumer
smoke tests failed for distro Watchman, but BOTH native build/test jobs passed.
Assembly verifies the original run commit, both native job conclusions, exact
artifact IDs/digests, artifact expiry, native SOURCE_COMMIT and SHA256SUMS.
The submodule and assembler pin the same validated source commit. Downloads use
a same-repository read-only Actions token; no new credentials are needed.

The original platform PPX binaries are preserved byte-for-byte from the pinned
npm archive. Only native compiler payloads are replaced. Runtime raw syntax is
also patched. Special `@as(json` attribute syntax is preserved.

The assembled npm tarball, SHA256SUMS and R13-PROVENANCE.json are uploaded as
GitHub Actions artifacts. There are no npm or release publication steps, OIDC
permissions, install-time Rust builds or moving latest-build references.
Artifacts expire after 30 days: a durable distribution decision remains open.

## Scoped validation and runtime requirements

Hosted smoke tests install the SAME tarball and run real one-shot generation
plus v13 compilation on Bookworm, Noble (existing CI compatibility) and macOS
ARM64. There are no hosted watch cycles or Watchman installs.

One-shot builds explicitly use the upstream supported filesystem backend:
`FORCE_NO_WATCHMAN=1` makes relay-bin select `FileSourceKind::WalkDir`.
This generates actual artifacts without requiring Watchman, not a mock or
an error-masking fallback. The upstream compiler prohibits watch mode when
this variable is present; do not set it for macOS development watch mode.
Local macOS one-shot/three-cycle watch validation has already succeeded using
the compatible native generator and the unmodified upstream query behavior.
Distro Watchman 4.9 compatibility is not claimed or patched.

Only macOS ARM64 and Linux x64 glibc are supported by this artifact. Unsupported
platforms fail explicitly at install rather than falling back to an old compiler.
Verify package SHA256SUMS and R13-PROVENANCE.json before installation. Record
package commit/run/tarball digest when reviewing future consumer integration.
No compatibility is claimed for other compiler prereleases or the full upstream
integration suite beyond the documented native and consumer checks.
