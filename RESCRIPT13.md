# Artifact-only ReScript 13 compatibility build

This fork preserves ReScriptRelay 4.6.1 / Relay 20.1.1 behavior while targeting
ReScript **13.0.0-alpha.7**. It is not an npm publication or a general v13 release.
The package is private pending distribution/release ownership review.

## Immutable inputs

- Upstream installer pin: `407874929aadf8e4b41e27a2fc70feae949f5190` (open PR693 head).
- Upstream 4.6.1 merge: `6286a6aa4e48aaaef85949936f45963434aef252`.
- Ordering-fix generator commit: `7a57ac7a7994c0b7746c2a135fb68081d84cdb0d`.
- Validated generator source: `Bushuo/relay@2b00c83edd91203fa226e5a61ec841d0c769aaa6`.
- Original generator base before our v13 templates: `24c0ec9503478184bdd54b69dcd661650bbcb196`.
- Rust 1.93.1 and unchanged generator Cargo.lock are release-builder inputs only.
- Original npm 4.6.0 archive is SHA-512 verified before preserving PPX bytes.

The generator branch keeps the three v13 raw-template fixes and regressions, adds
the 4.6.1 converter ordering fix, and builds a static `x86_64-unknown-linux-musl`
compiler (vendored TLS) plus macOS ARM64. Linux ARM64 is intentionally omitted.

## Artifact-only workflow

Dispatch `.github/workflows/build-release.yml` after the native workflow is green.
Pinned native run: `https://github.com/Bushuo/relay/actions/runs/49114651695`.
It downloads the successful Linux musl and macOS ARM64 artifacts from that pinned
`Bushuo/relay` run, verifies SOURCE_COMMIT/SHA256SUMS, preserves original PPX
bytes, applies the runtime raw fix and PR693-style installer (static musl on
Linux x64, startup `--version` check, unsupported arches rejected), and uploads
the assembled tarball with SHA256SUMS and R13-PROVENANCE.json.

There are no npm or release publication steps, OIDC permissions, install-time
Rust/OCaml builds or moving latest-build references. Artifacts expire after 30
days; durable distribution uses uniquely versioned GitHub prereleases.

## Scoped validation and runtime requirements

Hosted smoke tests install the SAME tarball and run real one-shot generation
plus v13 compilation on Bookworm (without OpenSSL libraries), Noble, and macOS
ARM64. There are no hosted watch cycles or Watchman installs.

One-shot builds explicitly use the upstream supported filesystem backend:
`FORCE_NO_WATCHMAN=1` makes relay-bin select `FileSourceKind::WalkDir`.
Do not set it for macOS development watch mode.

Only macOS ARM64 and Linux x64 (static musl) are supported by this artifact.
Unsupported platforms fail explicitly at install. Verify package SHA256SUMS and
R13-PROVENANCE.json before installation.
