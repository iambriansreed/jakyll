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

| Message | Version |
| --- | --- |
| `fix: ...`, `perf: ...`, `revert: ...` | patch, 0.7.0 to 0.7.1 |
| `feat: ...` | minor, 0.7.0 to 0.8.0 |
| `feat!: ...`, or a `BREAKING CHANGE: ...` line in the body | major, or minor before 1.0.0 |
| `build`, `chore`, `ci`, `docs`, `refactor`, `style`, `test` | no release |

`npm install` turns on a git hook that refuses any other message. Pull requests and `main` are checked too.

## Release

Push to `main`. That deploys the website, and if commits since the last tag change `packages/jakyll` in a way that needs a version, it also commits the version, tags it and publishes it to npm. Run `git pull` afterwards to get the version commit.

To choose a higher version yourself, such as 1.0.0, set it with `npm version 1.0.0 -w jakyll --no-git-tag-version` and commit that.

Publishing uses npm Trusted Publishing, so there is no npm token. The package's trusted publisher on npmjs.com must name this repository and `publish.yml`, and must allow `npm publish`.
