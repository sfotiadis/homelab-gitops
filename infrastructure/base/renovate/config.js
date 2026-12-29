// Global config for the self-hosted Renovate (https://docs.renovatebot.com/self-hosted-configuration/).
// Repo-specific settings stay in each repo's own renovate.json.

// The CronJob names its jobs renovate-<8 digits>. Any other name was started by hand:
//   kubectl -n renovate create job --from=cronjob/renovate renovate-manual
const jobName = process.env.JOB_NAME ?? "";
const isManualRun = jobName !== "" && !/^renovate-\d{8}$/.test(jobName);

module.exports = {
  platform: "github",

  // Repositories Renovate manages. Add/remove entries here.
  repositories: [
    "sfotiadis/helmreboot-operator",
    "sfotiadis/homelab-automation",
    "sfotiadis/homelab-gitops",
    "sfotiadis/vexr",
    "crulabs/charts",
  ],

  // Repos without a renovate.json get an onboarding PR first
  onboarding: true,
  requireConfig: "required",
  onboardingConfig: {
    $schema: "https://docs.renovatebot.com/renovate-schema.json",
    extends: ["config:recommended"],
  },

  gitAuthor: "Renovate Bot <bot@renovateapp.com>",

  // Manual runs ignore the schedule in a repo's renovate.json and open PRs on any day.
  // "force" wins over the repo config.
  ...(isManualRun && { force: { schedule: ["at any time"] } }),
};
