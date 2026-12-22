# Release the fork

Publishing stays disabled until the owner chooses a package name, sets a new major version for the breaking changes, and configures npm trusted publishing for `.github/workflows/npm-publish.yml` and the `npm` environment. Match the `NPM_PACKAGE_NAME` repository variable to `package.json`. Update self-imports and example dependencies if the package is renamed.

1. Run `npm ci`, `npm test`, `npm run lint` and `npm run generate-docs`. Check `npm pack --dry-run` for the intended files.
2. Tag the approved commit `v<version>` and publish a non-prerelease GitHub release. The release workflow reruns CI and installs the packed library without optional peers outside the checkout.
3. The publish job checks the tarball's name and version and publishes that same artifact using OIDC. Configure environment review before enabling releases. Never commit generated `dist` or `docs` files.
