# Changelog

## 0.1.1 - 2026-06-02

Public beta hardening.

- Added SaaS persistence guard so public SaaS mode no longer silently falls back to local JSON.
- Added `ALLOW_SAAS_LOCAL_JSON` for explicit single-server beta deployments.
- Prevented first SaaS registrant and SaaS demo user from automatically becoming `super_admin`.
- Added lightweight login and registration rate limiting.
- Required manual payment proofs to be uploaded by the current account.
- Added public beta checklist and updated deployment docs.
- Included `create-admin.mjs` in generated web deployment packages.

## 0.1.0 - 2026-06-02

Initial open-source Community release preparation.

- Added AGPL-3.0-or-later license metadata.
- Added open-source README, contribution guide, security policy, roadmap, and a GitHub Actions CI template.
- Hardened `.gitignore` and `.dockerignore` to exclude local data, deployment artifacts, build outputs, env files, and payment QR assets.
- Kept payment QR files out of the public repository by default.
- Documented the open-core boundary for hosted SaaS, team, enterprise, OCR, email parsing, and API synchronization features.
