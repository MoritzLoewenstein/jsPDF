# Release @moritzloewenstein/jspdf

Publishing a stable GitHub release in `MoritzLoewenstein/jsPDF` triggers `npm-publish.yml`. A push, tag alone, draft or prerelease does not publish to npm. CI builds the package, runs the tests and installs the tarball without optional peers. The `npm` job environment protects publication of that same tarball. Both authentication paths request npm provenance.

## First release only: v5.0.0

1. Enable [GitHub Actions](https://github.com/MoritzLoewenstein/jsPDF/actions) on the fork. Create an [environment](https://github.com/MoritzLoewenstein/jsPDF/settings/environments) named `npm`, restrict deployments to release tags (`v*`) and configure a required reviewer.
2. Create a short-lived granular npm token with read/write permission to create packages in `@moritzloewenstein` and bypass 2FA for automated publishing. Store it as the `NPM_TOKEN` **environment secret** in `npm`. Do not put it in the repository or the release notes.
3. Follow the release steps below. After verifying publication, revoke the token and delete the environment secret.
4. In the npm package settings, add a GitHub Actions trusted publisher: owner `MoritzLoewenstein`, repository `jsPDF`, workflow filename `npm-publish.yml`, environment `npm`. Restrict publishing to trusted publishing or 2FA and disallow traditional tokens. Subsequent releases use OIDC without a token fallback.

## Release steps

1. Use Node 26. Update the version in `package.json` and both lockfiles (`npm install --package-lock-only` and `npm install --package-lock-only --prefix examples/vite`). Review the changes and run CI on the intended commit.
2. For local verification, run `npm ci`, `npm ci --prefix examples/vite`, `npx playwright install --with-deps chromium firefox webkit`, `npm test`, `npx vitest run --mode smoke`, `npm run lint` and `npm run generate-docs`. Inspect `npm pack --dry-run`.
3. After release approval, publish a stable GitHub release tagged `v<version>` at the reviewed commit. Review the CI artifact before approving the `npm` environment. The workflow checks the scoped name and exact stable version against the tag.
4. Check `npm view @moritzloewenstein/jspdf@<version> version dist.integrity dist.attestations` and confirm the npm provenance links to the approved commit. If the workflow is interrupted, check npm before retrying. Published versions cannot be overwritten.
