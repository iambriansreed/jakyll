---
title: Jakyll docs
description: How to install Jakyll, lay out a site, write pages and posts, and deploy to GitHub Pages.
canonical: /docs.html
body_class: docs
---
# Docs

<h2 id="install">Install</h2>

You need Node 22.12 or newer. In a folder with a `package.json`:

```
npm install jakyll
npx jakyll init
```

`init` adds `dev`, `build`, `start` and `deploy` scripts to your `package.json`, and a GitHub workflow at `.github/workflows/jakyll-deploy.yml`. It leaves any script or workflow you already have alone.

<h2 id="files">The files a site needs</h2>

Two files are required: `index.html` and `_layouts/layout.html`.

```
_includes/          pieces shared between pages
_layouts/
    layout.html     the default layout
_posts/             a collection
index.html          the home page
```

<h2 id="pages">Pages</h2>

A page is an `.html` or `.md` file. It can start with settings between two `---` lines, one `name: value` per line. Values are always text.

```
---
title: About us
layout: wide
---
# About us
```

`layout` picks a file from `_layouts`. Without it, the page uses `layout.html`. Read any setting in a page or layout with {% raw %}`{{ page.title }}`{% endraw %}.

<h2 id="layouts">Layouts and includes</h2>

A layout wraps a page. The page goes where you write {% raw %}`{{ content }}`{% endraw %}, and `include` pulls in a file from `_includes`.

{% raw %}
```
<title>{{ page.title }}</title>
{% include nav.html %}
{{ content }}
```
{% endraw %}

Templates use the [Liquid](https://liquidjs.com) language, the same one Jekyll uses.

<h2 id="collections">Posts and other collections</h2>

A folder whose name starts with `_` is a collection. Files in `_posts` are published under `/posts/` and listed in `site.posts`, newest first. The same works for any name, such as `_events`.

{% raw %}
```
{% for post in site.posts %}
<a href="{{ post.url }}">{{ post.title }}</a>
{% endfor %}
```
{% endraw %}

A post takes its date from its `date` setting, or from a file name like `2024-02-01-hello.md`.

<h2 id="data">Computed data</h2>

To compute values for a page, add a `.js` or `.cjs` file with the same name beside it. It exports a function that receives the page and the list of all pages. Whatever it returns is available on `page`.

```
// index.cjs, beside index.html
module.exports = (page, pages) => ({ total: pages.length });
```

<h2 id="deploy">Deploy to GitHub Pages</h2>

Run the **Build & Deploy** workflow from your repository's Actions tab, or run `npm run deploy` on your computer. Both publish to the `gh-pages` branch. Then choose that branch in the repository's Pages settings.

Each build also writes `build.txt`, which holds the time of the build. Open `/build.txt` on your site to see which build is live.

For a custom domain, add a repository variable named `CNAME` that holds the domain. Only the workflow reads it.

Links that start with `/` need the site to be at the root of its domain, so a project site at `name.github.io/project` needs a custom domain or relative links.

<h2 id="jekyll">What differs from Jekyll</h2>

Jakyll reads Jekyll's folder layout, but these are not supported:

- `_config.yml`
- Lists and nested values in page settings
- The `permalink` setting
- Ruby plugins, gem themes and Sass
