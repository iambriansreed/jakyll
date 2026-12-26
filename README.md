<img src="website/logo.png" alt="Jakyll" width="400" />

Jakyll is a drop in Jekyll alternative built with TypeScript & Node. See it in action at [norfolkjs.com](https://norfolkjs.com).

-   [`packages/jakyll`](packages/jakyll): the [npm package](https://www.npmjs.com/package/jakyll) and how to use it
-   [`website`](website): [jakyll.iambrian.com](https://jakyll.iambrian.com), built with the package in this repo

## Develop

You need Node 22.12 or newer.

```
npm install
npm test         # build the package and run its tests
npm run dev      # build the package, then serve the website at localhost:4000
npm run build    # build the package and the website
```

## Commit messages

Commits on `main` follow [Conventional Commits](https://www.conventionalcommits.org), and the messages decide the next version:

| Message | Before 1.0.0 | From 1.0.0 |
| --- | --- | --- |
| `fix: ...`, `perf: ...`, `revert: ...` | patch | patch |
| `feat: ...` | patch | minor |
| `feat!: ...`, or a `BREAKING CHANGE: ...` line in the body | minor | major |
| `build`, `chore`, `ci`, `docs`, `refactor`, `style`, `test` | no release | no release |

[commitlint](https://commitlint.js.org) refuses any other message, in a git hook that `npm install` turns on, in pull requests and on `main`.

## Release

Push to `main`. If commits since the last tag change `packages/jakyll` in a way users would notice, the workflow runs [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version), which commits the version with an entry in [CHANGELOG.md](CHANGELOG.md) and tags it, and publishes that to npm. Then it deploys the website. Run `git pull` afterwards to get the version commit.

The changelog lists the first line of each commit message, so write it for the people who use jakyll. You can edit the file later, and the [website page](https://jakyll.iambrian.com/changelog.html) shows the same text.

To choose the version yourself, such as 1.0.0, run the **Publish to npm** workflow from the Actions tab and fill in the version.

Publishing uses npm Trusted Publishing, so there is no npm token. The package's trusted publisher on npmjs.com must name this repository and `publish.yml`, and must allow `npm publish`.
