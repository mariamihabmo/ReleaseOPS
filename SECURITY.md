# Security policy

ReleaseOps Pilot is designed to keep investigation workflows safe by default.

## Supported versions

The main branch receives security fixes.

## Reporting vulnerabilities

Open a private security advisory in the repository or email the project maintainers listed by the repository owner.

## Runtime controls

- The SDK runtime denies shell execution by default.
- Customer communications are drafted, not sent.
- Deployment instructions are generated as checklists, not executed.
- Tokens are loaded from environment variables and never stored in generated artifacts.
- Sample data in `data/` is synthetic.
