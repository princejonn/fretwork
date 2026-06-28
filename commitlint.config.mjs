// Scopes are derived from workspace package basenames.
// When a new package is added to packages/* or apps/*, add its name here.
const workspaceScopes = [
  // packages/*
  "contract",
  "core",
  // apps/* (added as they're created)
  "proxy",
  "desktop",
  // meta scopes
  "ci",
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
