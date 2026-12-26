<img src="https://raw.githubusercontent.com/iambriansreed/jakyll/main/website/logo.png" alt="Jakyll" width="400" />

Jakyll is a drop in Jekyll alternative built with TypeScript & Node.

## Install

You need Node 22.12 or newer.

```
npm install jakyll
npx jakyll init
```

`init` adds the scripts below to your `package.json` and a GitHub workflow at `.github/workflows/jakyll-deploy.yml`. It leaves any script or workflow you already have alone.

Full docs: [jakyll.iambrian.com](https://jakyll.iambrian.com/docs.html)

What changed in each version: [changelog](https://jakyll.iambrian.com/changelog.html)

### Upgrading from 0.5

Installing the package no longer edits your project: run `npx jakyll init` for that. Scripts written as `jakyll -build` still work.

## Scripts

`npx jakyll init` adds these to your `package.json`.

```json
{
    ...
    "scripts": {
        "dev": "jakyll dev",
        "build": "jakyll build",
        "start": "jakyll start",
        "deploy": "jakyll deploy"
    },
    ...
}
```

### Run in development mode

`jakyll dev`

Development mode serves the site, hot reloading when files change.

### Run in production mode

`jakyll start`

Creates a purely static copy of the site to the `build` directory and runs it locally.

### Build

`jakyll build`

Creates a purely static copy of the site to the `build` directory.

### Deploy

`jakyll deploy`

Runs the build command and copies it to the `gh-pages` branch and pushes the branch to github.

## About

Jakyll was created to transform a local JavaScript developers Meetup Group website from using Jekyll, which has numerous Ruby installation requirements, to a platform that JavaScript developers can easily update and contribute to.

See it in action here: [https://norfolkjs.com](https://norfolkjs.com)

---

Made with&nbsp;&nbsp;❤️&nbsp;&nbsp;by [iambriansreed](https://iambrian.com).
