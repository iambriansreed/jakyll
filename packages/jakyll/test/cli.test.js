// Runs the compiled CLI against throwaway sites, the way a user's project would.
const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CLI = path.join(__dirname, '../bin/jakyll.js');
const dirs = [];

function project(files) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jakyll-'));
    dirs.push(dir);
    for (const [name, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
        fs.writeFileSync(path.join(dir, name), body);
    }
    return dir;
}

function run(cwd, ...args) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [CLI, ...args], {
        cwd,
        encoding: 'utf-8',
    });
    return { status, output: stdout + stderr };
}

const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf-8');
const readPkg = (dir) => JSON.parse(read(dir, 'package.json'));

const SITE = {
    'package.json': '{}',
    '_layouts/layout.html':
        '<title>{{ page.title }}</title>{% include nav.html name="main" %}{{ content }}',
    '_includes/nav.html': '<nav>{{ include.name }}</nav>',
    'index.html':
        '---\ntitle: Home\n---\n{% for post in site.posts %}<a href="{{ post.url }}">{{ post.title }}</a>{% endfor %}',
    '_posts/2024-02-01-first.md': '---\ntitle: "First: post"\n---\n# Hello',
    'css/site.css': 'body {}',
};

const WORKFLOW = '.github/workflows/jakyll-deploy.yml';

afterEach(() => {
    for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

// Dirent.path was removed in Node 24, which crashed every build there. The flag
// form stays because projects set up before 0.6 have it in their package.json.
for (const command of ['build', '-build']) {
    test(`"jakyll ${command}" writes pages, collections and static files`, () => {
        const dir = project(SITE);
        const { status, output } = run(dir, command);

        assert.equal(status, 0, output);
        assert.equal(
            read(dir, 'build/index.html'),
            '<title>Home</title><nav>main</nav><a href="/posts/2024-02-01-first.html">First: post</a>'
        );
        assert.match(read(dir, 'build/posts/2024-02-01-first.html'), /<h1>Hello<\/h1>/);
        assert.equal(read(dir, 'build/css/site.css'), 'body {}');
    });
}

// `jakyll dev` after `jakyll build` used to read the built pages as sources, and
// crashed when one of them showed front matter in a code sample.
test('the build folder is not read as part of the site', () => {
    const { parseFiles } = require('../dist/utils/parseFiles');
    const dir = project({ ...SITE, 'build/old.html': 'old', 'build/old.css': 'old' });
    const site = parseFiles(dir);
    const files = [...site.static, ...site.pages.list.map((page) => page.relativePath)];

    assert.deepEqual(
        files.filter((file) => file.includes('old.')),
        []
    );
});

test('build fails and names the file when there is no index.html', () => {
    const { 'index.html': _, ...files } = SITE;
    const { status, output } = run(project(files), 'build');

    assert.equal(status, 1);
    assert.match(output, /index\.html/);
});

test('init adds the scripts and the workflow to a project with no site yet', () => {
    const dir = project({ 'package.json': '{ "name": "site" }' });
    const { status, output } = run(dir, 'init');

    assert.equal(status, 0, output);
    assert.deepEqual(readPkg(dir), {
        name: 'site',
        scripts: {
            dev: 'jakyll dev',
            build: 'jakyll build',
            start: 'jakyll start',
            deploy: 'jakyll deploy',
        },
    });
    assert.match(read(dir, WORKFLOW), /npm run build/);
});

test('init keeps scripts and a workflow that already exist', () => {
    const dir = project({
        'package.json': '{ "scripts": { "build": "make", "dev": "jakyll -dev" } }',
        [WORKFLOW]: 'mine',
    });
    const { status, output } = run(dir, 'init');

    assert.equal(status, 0, output);
    assert.equal(readPkg(dir).scripts.build, 'make');
    assert.equal(readPkg(dir).scripts.dev, 'jakyll -dev');
    assert.equal(readPkg(dir).scripts.start, 'jakyll start');
    assert.equal(read(dir, WORKFLOW), 'mine');
    assert.match(output, /'build' script already exists/);
    assert.doesNotMatch(output, /'dev' script already exists/);
});

test('init without a package.json explains what is missing', () => {
    const { status, output } = run(project({}), 'init');

    assert.equal(status, 1);
    assert.match(output, /package\.json/);
});

test('--version prints the package version', () => {
    const { output } = run(project({}), '--version');

    assert.ok(output.includes(require('../package.json').version), output);
});

// 0.5.7 shipped old tarballs, and its postinstall edited the installing project.
test('the package ships only the compiled CLI and has no install script', () => {
    const { stdout } = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
        cwd: path.join(__dirname, '..'),
        encoding: 'utf-8',
    });
    const parsed = JSON.parse(stdout);
    const [{ files }] = Array.isArray(parsed) ? parsed : Object.values(parsed);
    const other = files.map((f) => f.path).filter((f) => !f.startsWith('dist/'));

    assert.deepEqual(other.sort(), ['LICENSE', 'README.md', 'bin/jakyll.js', 'package.json']);
    assert.ok(files.some((f) => f.path === 'dist/assets/action.yml'));
    assert.equal(require('../package.json').scripts.postinstall, undefined);
});
