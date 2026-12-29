# ADR-0004: Weekly updates, merged into staging first

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

Renovate runs every hour and opened pull requests at any time. With a staging cluster
([homelab-automation ADR-0002](https://github.com/sfotiadis/homelab-automation/blob/main/docs/adr/0002-staging-cluster-on-the-same-host.md)) and versions per cluster ([ADR-0003](0003-base-and-cluster-folders.md)),
an update should run in staging for some days before **the same version** goes to production.

If pull requests were updated all the time, the production one could move to a newer version while the previous one
is still being tested in staging.

## Decision

Renovate updates this repository **once a week, on Thursday at 06:00** (Europe/Berlin).

- Staging and production get **separate pull requests**, labeled `staging` and `production`.
  Everything outside the staging folders is `production`.
- Between two Thursdays, open pull requests are not changed, so both stages keep offering the same version.
- Nothing is merged automatically.

Workflow:

1. **Thursday:** merge the `staging` pull requests.
2. **The following days:** check that staging is healthy.
3. **Before the next Thursday:** merge the `production` pull requests whose version runs in staging without problems.
   If staging has a problem, the production pull request stays open.

Updates for components that only run in production have no staging test and are reviewed directly.

If an update cannot wait, there are two ways:

- **Start the Renovate job by hand:** it ignores the schedule and opens or updates the pull requests of **both** stages on any day.
- **Request a single update** in Renovate's Dependency Dashboard issue, for staging alone if needed.

The schedule is in this repository's `renovate.json`. The Renovate job itself still runs hourly for the other repositories.

## Alternatives considered

- **Different days and minimum release ages per stage** (staging Thursday after 3 days, production Tuesday after 8 days):
  enforces the waiting time, but needs a list of shared components and special rules for manual runs. Too complicated for one person.
- **Continuous pull requests with labels only:** simple, but the production pull request can overtake the version tested in staging.
- **A weekly Renovate job:** would also slow down the other repositories, or need a second job.

## Consequences

### Positive

- One fixed day per week for updates instead of a constant stream.
- Few rules: the folder decides the label, the merge decides the rollout.

### Negative / accepted trade-offs

- **The order is a convention.** Renovate does not check whether a version runs in staging.
- **If production is not merged before the next Thursday,** the pull request can move to a newer version, which has to be tested in staging first.
- **A manual run can move an open production pull request** to a version that has not been tested in staging yet.
- **A pull request requested by hand** can contain a newer version than the one for the other stage. Compare them before merging.
- **A missed run on Thursday** delays updates by a week, unless Renovate is started by hand.
- Very new releases can be proposed. Only Flux has a minimum age (7 days).

## When would I revisit this decision?

- Untested versions reach production by mistake. The order should then be enforced technically.
- Security updates regularly have to be requested by hand.
