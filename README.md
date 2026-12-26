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

## Release

Pushing to `main` deploys the website. Pushing a version tag stages the package on npm, and it goes public once you approve it.

1. Set the version: `npm version 0.6.1 -w jakyll --no-git-tag-version`
2. Commit and push to `main`.
3. Tag that commit and push the tag: `git tag v0.6.1 && git push origin v0.6.1`
4. When the workflow finishes, find the staged version with `npm stage list jakyll`, then publish it with `npm stage approve <stage-id>`. This asks for 2FA.

Publishing uses npm Trusted Publishing, so there is no npm token. The package's trusted publisher on npmjs.com must name this repository and `publish.yml`, and needs neither `npm publish` nor `npm dist-tag` allowed.
