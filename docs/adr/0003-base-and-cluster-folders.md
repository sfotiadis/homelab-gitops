# ADR-0003: One repository and branch, with a base and one folder per cluster

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

The repository only knew one cluster. With staging ([homelab-automation ADR-0002](https://github.com/sfotiadis/homelab-automation/blob/main/docs/adr/0002-staging-cluster-on-the-same-host.md)), both clusters need
mostly the same components, but with different versions, sizes and secrets.

Requirements:

- An update can run in staging without changing production.
- It is easy to see what is different in a cluster.
- Everything that belongs to a component is easy to find.

## Decision

Both clusters follow the `main` branch and are separated by folders:

```text
infrastructure/
├── base/<component>/         # only what is the same in every cluster
├── staging/<component>/      # version, staging values, secrets
└── production/<component>/   # version, production values, secrets
```

- **`base` contains no versions of components that run in both clusters.** Chart, version and cluster-specific values
  are in the HelmRelease of each cluster folder. Kustomize merges it with the common values from `base`.
- **Secrets are never in `base`.**
- **Production-only components** may stay completely in `base`, including their version. They get cluster folders
  when they are added to staging.
- **A component is not split by resource type** (such as `controllers` and `configs`). Its HelmRelease, routes and policies stay together.
- `tenants/` follows the same pattern.

## Alternatives considered

- **A `staging` branch that is merged into `main`:** versions could stay in `base`, but staging-specific and production-only
  changes would travel through the same merges, and it would no longer be visible in one place what runs where.
- **Versions in `base`:** every merge would update both clusters at the same time.
- **One `versions.yaml` per cluster:** easy to compare, but separates the version from the component it belongs to.
- **Complete copies per cluster:** no merging to understand, but every common change has to be made twice and the copies drift apart.
- **Separate `controllers` and `configs`:** the usual solution for the CRD problem described below. Rejected because it spreads
  each component over two places to solve a problem that only occurs once per new cluster.

## Consequences

### Positive

- The folder decides which cluster a change affects.
- Differences between the clusters are small files, not copies.

### Negative / accepted trade-offs

- **To see the full configuration of a component, two folders have to be read** (or rendered with `kubectl kustomize infrastructure/<cluster>`).
- **A change in `base` reaches both clusters at the same time.** Risky changes to common values should first be made in the staging folder.
- **An empty cluster cannot start with every component:** Flux rejects the whole Kustomization if a CRD is missing, for example
  for an `HTTPRoute`. Staging therefore only contains components without this dependency. To add others, or to rebuild production,
  the CRDs have to be installed before the first sync. This has not been tested yet.

### Follow-ups

- Rename `clusters/crulabs-k8s` to `clusters/production` to match the other folders.
- Remove the transitional `infrastructure/kustomization.yaml` and `tenants/kustomization.yaml`.

## When would I revisit this decision?

- More clusters are added and the folders per cluster become repetitive.
- Changes in `base` repeatedly break production.
