# Artifact-only ReScript 13 compatibility build

This fork preserves ReScriptRelay 4.6.0 / Relay 20.1.1 behavior while targeting
ReScript **13.0.0-alpha.7**. It is not an npm publication or a general v13 release.
The package is marked private until release ownership and compatibility policy
are reviewed.

## Immutable inputs

- ReScriptRelay base: `4b29b43621ce166716ad7279a2f8b4b5c38ebb9c` (tag 4.6.0).
- Original generator base: `24c0ec9503478184bdd54b69dcd661650bbcb196`.
- Patched generator and reusable workflow:
  `Bushuo/relay@d35d3597c9011adb6ae5dff3feda63c4a1522714`.
- Rust 1.93.1 and the unchanged generator Cargo.lock are enforced.
- Original npm 4.6.0 archive is SHA-512 verified before preserving its PPX.
- Actions are pinned by commit. All workflows here use read-only repository
  permissions; the adapted build-release workflow has no publishing steps.

The submodule, reusable-workflow reference, source input and package assembler
all pin the same generator commit. Reusable-workflow artifacts are produced in
the caller run, so packaging does not need a privileged cross-repository token
or a moving "latest successful build" lookup. Binary SHA-256 manifests and
SOURCE_COMMIT are verified before assembly. The package includes provenance and
checksums for the untouched original PPX and replacement native binaries.

## Build and tests

Dispatch `.github/workflows/build-release.yml` on this branch. It reuses the
native compiler build/test pipeline and assembles an installable npm tarball as
a GitHub Actions artifact, never publishing it. Artifacts expire after 30 days;
reviewed durable distribution still requires a pinned release/registry decision.

Only macOS ARM64 and Linux x64 glibc are supported by this artifact. Unsupported
platforms fail explicitly at install rather than falling back to an old compiler.
Linux is built in Debian Bookworm, then the package is tested on Bookworm,
Ubuntu Noble and macOS ARM64. The smoke test installs the actual tarball and
proves one-shot generation plus three native watch generations compile with
v13 (initial, edit, revert), using a generic public schema. No generated-file
postprocessing, install-time Rust build, new secrets or credentials are required.

The native source change emits untagged `%raw` payloads in all three generator
templates. The runtime has the corresponding empty-object payload fix. The
special `@as(json` attribute syntax is preserved. Fixed ASCII extension filters
use case-paired basename globs (including dotfiles), equivalent to scalar
suffix terms, so distro Watchman 4.9 works without suffix-array support. Native
CI compares query and live-subscription behavior against scalar suffix filters
on both Linux 4.9 and current macOS Watchman, including exclusions/reinclusion.
Original platform PPX bytes
come from the integrity-pinned upstream npm archive, not from a new OCaml build.

After downloading the package artifact, verify SHA256SUMS before installing the
tarball. Review R13-PROVENANCE.json and record both the package commit/run and
package tarball digest in any consuming project. No compatibility is claimed
for other compiler prereleases, unsupported targets, or the full upstream test
suite beyond the native regression/typegen and package smoke tests.
