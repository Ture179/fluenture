# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems.

Report it privately through GitHub: go to the **Security** tab of this repository and choose **Report a vulnerability**. You will get an answer within 7 days.

Include what you found, how to reproduce it and the impact you expect.

## Supported versions

Only the latest version on `main` is supported.

## What is in place

- Secret scanning with push protection, and gitleaks over the full git history on every pull request.
- CodeQL analysis of TypeScript, Java and GitHub Actions workflows on every pull request and weekly.
- Dependabot security alerts and weekly dependency updates.
- `main` is protected: changes only through pull requests with passing checks.
