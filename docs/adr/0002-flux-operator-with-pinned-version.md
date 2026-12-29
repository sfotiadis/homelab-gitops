# ADR-0002: Flux is managed by the Flux Operator, pinned to an exact version

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

Flux was installed from a generated manifest of about 6,600 lines (`gotk-components.yaml`) plus two patches.
Every update meant regenerating that file, and a second cluster would have needed its own copy.

Requirements:

- No Flux update without a merged pull request, not even a patch release.
- A Flux patch can be installed without waiting for an operator release.
- The existing sync configuration (names, SOPS decryption) keeps working.

## Decision

The [Flux Operator](https://fluxoperator.dev/) installs Flux from a `FluxInstance` per cluster (`clusters/<cluster>/flux-system/`).

- `distribution.version` is an **exact version**, not a range such as `2.10.x`. Renovate opens a pull request for new versions.
- `distribution.artifact` is set, so the manifests of new patch releases are available without a new operator version.
- `spec.sync` is omitted. The `GitRepository` and the root `Kustomization` stay in `gotk-sync.yaml`,
  because the operator would give both the same name and existing references depend on the current names.
- The `FluxInstance` and the operator's HelmRelease are never pruned, because deleting them could uninstall Flux.

## Alternatives considered

- **Keep the generated manifests:** worked, and Renovate already kept them current. Rejected because of the amount of
  generated YAML, multiplied by every additional cluster.
- **Version range (`2.10.x`) with `artifact`:** the operator would install patches by itself, without a pull request.
- **Version range without `artifact`:** patches would arrive hidden inside operator updates.

## Consequences

### Positive

- A Flux version is one line per cluster, and staging and production can run different versions.
- Flux and operator updates are separate pull requests.
- The operator includes a read-only status web UI.

### Negative / accepted trade-offs

- One more component that has to work.
- A new Flux minor needs an operator release that supports it first.
- Pinning prevents unattended updates, not bad ones. Renovate therefore waits 7 days before it proposes a Flux release.
- Bootstrapping a new cluster needs the operator before the first sync (`helm install`, then the `FluxInstance`).

## When would I revisit this decision?

- The Flux Operator is no longer maintained or falls behind Flux releases.
