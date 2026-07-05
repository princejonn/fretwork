// Scopes are derived from workspace package basenames.
// When a new package is added to packages/* or apps/*, add its name here.
const workspaceScopes = [
  // packages/*
  "contract",
  "core",
  "ui",
  "api-client",
  "i18n",
  "platform",
  // apps/* (added as they're created)
  "proxy",
  "web",
  "desktop",
  // meta scopes
  "ci",
  "client", // umbrella for cross-package client changes
  "deps",
  "release",
  "repo",
];

export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "body-max-line-length": [2, "always", 120],
    "footer-max-line-length": [0],
    "scope-enum": [2, "always", workspaceScopes],
    "scope-empty": [1, "never"],
    "type-enum": [
      2,
      "always",
      [
        "build",
        "chore",
        "ci",
        "docs",
        "feat",
        "fix",
        "perf",
        "refactor",
        "revert",
        "style",
        "test",
        "wip",
      ],
    ],
  },
};
