# Changelog

Changes to the [jakyll](https://www.npmjs.com/package/jakyll) package. New entries are written from the commit messages when a version is released.

## 0.7.0 (2026-12-26)

### Features

- Each build writes `build.txt` with the time of the build, in place of a file named `build-<date>`
- `jakyll dev` notices added and removed files, and serves `/about` and `/blog/` the way GitHub Pages does
- The data file beside a page can be an ES module
- `gh-pages`, `http-server` and `chokidar` are no longer installed, and marked, commander and chalk are up to date
- Node 22.12 or newer is required

### Bug Fixes

- `jakyll start` serves on the port it prints
- File names with spaces no longer break a build
- A mistake in a page's settings no longer stops `jakyll dev`
- `jakyll dev` sends the right content type for SVG images and fonts
- `jakyll deploy` reports a failure instead of printing that it worked
- Lines of `---` in the body of a page are no longer read as settings
- An empty page is empty, where it used to say "none"

## 0.6.0 (2026-12-26)

### Breaking changes

- Installing the package no longer edits your project. Run `npx jakyll init` to add the scripts and the GitHub workflow
- Node 22 or newer is required

### Features

- Commands can be written without a dash, such as `jakyll build`. The `jakyll -build` form still works

### Bug Fixes

- Builds work on Node 24
- `jakyll dev` no longer reads the `build` folder as part of the site
- Known vulnerabilities in the dependencies are resolved
- The package no longer includes old copies of itself

## 0.5.7 and earlier

Not recorded here. See the [commit history](https://github.com/iambriansreed/jakyll/commits/main).
