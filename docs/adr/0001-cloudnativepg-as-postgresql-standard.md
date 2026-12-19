# ADR-0001: CloudNativePG is the standard for PostgreSQL in the cluster

- **Status:** Accepted (documented retroactively)
- **Date:** decision evolved since ~2023, implemented in this cluster 2025-11-28, documented 2026-12-19

## Context

Many platform components need a relational database (here: Keycloak, Harbor, Gitea, Grafana and TimescaleDB for telemetry).
More and more Helm charts expect an external database instead of shipping an embedded one.

Requirements, based on previous experience:

- **Self-service:** teams get a database without waiting. With a centrally operated PostgreSQL VM,
  you had to wait for someone else to provide credentials and configuration.
- **Control:** configuration and operations stay with the platform team.
- **Recoverability:** backup and restore must be simple, declarative and tested.
- **Low operational effort:** a highly available cluster must be up quickly and without specialist knowledge.

## Decision

PostgreSQL is run exclusively through the CloudNativePG (CNPG) operator.
Every component gets its **own** CNPG cluster. There is no shared database instance.

Why one cluster per component:

- **Fault isolation:** a component under heavy load or misbehaving does not block all the others (noisy neighbour, blast radius).
- **Independent lifecycles:** updates, backups and restores per component.
- **Shorter restore times:** restoring one large shared database can take hours, and long-running operations are risky.
- **Resource planning** per component.

## What CNPG covers

| Failure | Mitigated by |
|---|---|
| Pod crash, PostgreSQL process hangs | Automatic failover to a replica |
| Kubernetes node fails / maintenance (drain) | Replicas spread with pod anti-affinity (currently `preferred`, i.e. not guaranteed) |
| PostgreSQL minor update | Rolling update with switchover; brief connection interruption while the primary changes |
| Logical error (`DROP`, broken migration) | Barman backups with point-in-time recovery |

Failures below Kubernetes (host, hardware) are outside the scope of this decision, see
[homelab-automation ADR-0001](https://github.com/sfotiadis/homelab-automation/blob/main/docs/adr/0001-single-physical-host.md).

## Alternatives considered

- **MariaDB (Galera / operator):** tried. Creating a cluster and making it usable was considerably more complicated.
- **Zalando Postgres Operator:** used in production. Recurring stability and performance issues.
- **Bitnami PostgreSQL chart:** widely used in the past. Since Broadcom's changes in 2025, most versioned images
  are no longer freely available, which is a licensing and supply-chain risk.
- **PostgreSQL on a central VM:** too little control, dependency on others, no self-service.
- **Embedded databases shipped with the apps:** fine for small cases, but they cannot be operated uniformly,
  and many charts require an external database anyway.
- **Crunchy PGO:** not evaluated.

## Consequences

### Positive

- A highly available database with backups within minutes, declared through GitOps.
- Backups via the Barman Cloud plugin to Ceph object storage, one bucket per cluster.
- Uniform monitoring and alerting for all clusters (including long-running transactions and transaction ID age).
- Restores are tested: rehearsed regularly with teams in hands-on sessions.
- Self-service achieved: teams get a database without waiting for anyone.
- Fault isolation: one misbehaving component does not take down every database.
- Data remains plain PostgreSQL and can be migrated to another system at any time via `pg_dump` or replication.
  The lock-in concerns operations, not data.
- Open source (Apache 2.0) with an active community.

### Negative / accepted trade-offs

- **Operator lock-in:** all clusters depend on a single operator installation. A newer version cannot simply run
  side by side to migrate clusters step by step (the CRDs are cluster-scoped).
  By default, an operator upgrade triggers a rolling update of **all** database clusters, including a switchover.
  Mitigation: in-place updates of the instance manager (`ENABLE_INSTANCE_MANAGER_INPLACE_UPDATES`).
- **More configuration** with many clusters instead of one instance. This is absorbed by a dedicated wrapper chart, see
  [charts ADR-0001](https://github.com/crulabs/charts/blob/main/docs/adr/0001-cnpg-cluster-wrapper-chart.md).
- **Resource overhead** of many small clusters. Small in practice, but not measured yet.
- **Databases inside Kubernetes:** availability depends on storage (Ceph / local-path).
- **Knowledge concentration:** deep CNPG knowledge sits with a single maintainer.

### Follow-ups

- Check whether the operator can be scoped to namespaces (parallel versions would reduce the lock-in).
- Switch the chart's anti-affinity to `podAntiAffinityType: required` so primary and replica are guaranteed to run on different nodes.
- Measure the overhead and record it here.
- Add PgBouncer to the wrapper chart.

## When would I revisit this decision?

- The CNPG project stagnates or is slow to respond to security issues.
- A use case needs something CNPG does not cover (e.g. multi-region writes).
- Performance demonstrably falls short.
- The organisational context changes (e.g. a mandate to use a cloud provider's managed databases).
