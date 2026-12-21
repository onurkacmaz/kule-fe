# Contributing

Thanks for helping. Bug reports, ideas and pull requests are all welcome.

- Issues for both repositories are tracked in [kule](https://github.com/onurkacmaz/kule/issues).
- Report security issues privately, see [SECURITY.md](SECURITY.md).
- Open an issue before starting a larger change, so we can agree on the approach first.
- Contributions are released under the [GNU AGPL-3.0](LICENSE), like the rest of the project.

## Before you open a pull request

Set the app up as described in the [README](README.md#run-it-locally), then run the same checks CI runs:

```bash
npm run lint
npm run typecheck
npm run format:check
npm test
npm run build
```

Every user-facing string goes through `next-intl`: add it to both `messages/en.json` and
`messages/tr.json`.
