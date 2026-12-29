# ADR-0005: Each cluster has its own SOPS key

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

Secrets are stored in this public repository, encrypted with SOPS and GPG. Flux decrypts them in the cluster and needs
the private key there. With a second cluster, the question was whether both should use the same key.

Staging is used for experiments and should not be able to read production credentials.

## Decision

Staging and production use separate GPG keys. Each cluster only holds its own private key, in the Secret `sops-gpg`.

`.sops.yaml` selects the key by path. SOPS uses the first matching rule, so the staging rule comes first:

| Path | Key |
|---|---|
| `staging/**/*.enc.yaml` | staging |
| all other `*.enc.yaml` | production |

## Alternatives considered

- **One shared key:** less to manage, but anyone with access to staging could decrypt every production secret in the public repository.

## Consequences

### Positive

- A compromised staging cluster does not expose production secrets.
- The right key is selected automatically when a file is encrypted.

### Negative / accepted trade-offs

- A secret that both clusters need has to be encrypted twice.
- Two private keys have to be backed up outside the clusters. Without its key, a cluster's secrets cannot be decrypted.
- An encrypted file in the wrong folder gets the wrong key, and Flux fails to decrypt it.

## When would I revisit this decision?

- More clusters or people make GPG keys impractical (for example age keys or an external secret store).
