// Runs the compiled CLI against throwaway sites, the way a user's project would.
const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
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

function run(cwd, command, env = {}) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [CLI, command], {
        cwd,
        env: { ...process.env, ...env },
        encoding: 'utf-8',
    });
    return { status, output: stdout + stderr };
}

const freePort = () =>
    new Promise((resolve) => {
        const server = net.createServer().listen(0, () => {
            const { port } = server.address();
            server.close(() => resolve(port));
        });
    });

/** run `jakyll dev` or `jakyll start` and return a fetch for it once it answers */
async function serve(t, cwd, command) {
    const port = await freePort();
    const child = spawn(process.execPath, [CLI, command], {
        cwd,
        env: { ...process.env, PORT: String(port) },
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    t.after(() => child.kill('SIGKILL'));

    const get = (url) => fetch(`http://localhost:${port}${url}`);
    for (let attempt = 0; attempt < 100; attempt++) {
        try {
            await get('/');
            return get;
        } catch {
            await new Promise((resolve) => setTimeout(resolve, 100));
        }
    }
    throw new Error(`jakyll ${command} never answered on port ${port}:\n${output}`);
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

// Paths went into `cp` and `mkdir` commands unquoted, and `cp -r` into a folder
// that already existed copied it inside itself.
test('build copies names with spaces and nested folders exactly once', () => {
    const dir = project({
        ...SITE,
        'my files/a photo.txt': 'photo',
        "assets/it's $HOME.txt": 'quoted',
        'assets/one/two/three/deep.txt': 'deep',
    });
    const { status, output } = run(dir, 'build');
    const built = fs
        .readdirSync(path.join(dir, 'build'), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) =>
            path.relative(path.join(dir, 'build'), path.join(entry.parentPath, entry.name))
        );

    assert.equal(status, 0, output);
    assert.deepEqual(built.sort(), [
        "assets/it's $HOME.txt",
        'assets/one/two/three/deep.txt',
        'build.txt',
        'css/site.css',
        'index.html',
        'my files/a photo.txt',
        'posts/2024-02-01-first.html',
    ]);
});

test('build.txt holds the time of the build', () => {
    const dir = project(SITE);
    const before = Date.now();
    run(dir, 'build');
    const built = Date.parse(read(dir, 'build/build.txt').trim());

    assert.ok(built >= before && built <= Date.now());
});

test('start serves the built site the way GitHub Pages does', async (t) => {
    const dir = project({
        ...SITE,
        'about.md': 'About',
        'blog/index.html': 'Blog',
        '404.html': 'Lost',
    });
    const get = await serve(t, dir, 'start');

    assert.match(await (await get('/')).text(), /<title>Home<\/title>/);
    assert.match(await (await get('/about')).text(), /About/);
    assert.equal(
        (await get('/css/site.css')).headers.get('content-type'),
        'text/css; charset=utf-8'
    );

    const blog = await get('/blog');
    assert.match(blog.url, /\/blog\/$/);
    assert.match(await blog.text(), /Blog/);

    for (const missing of ['/missing', '/%2e%2e%2fpackage.json', '/%E0%A4%A']) {
        const response = await get(missing);
        assert.equal(response.status, 404, missing);
        assert.match(await response.text(), /Lost/);
    }
});

test('a port that is in use is reported in plain words', async (t) => {
    const server = net.createServer();
    await new Promise((resolve) => server.listen(0, resolve));
    t.after(() => server.close());
    const { port } = server.address();
    const { status, output } = run(project(SITE), 'start', { PORT: String(port) });

    assert.equal(status, 1, output);
    assert.match(output, new RegExp(`Port ${port} is already in use`));
});

test('dev serves pages, names with spaces, and changes', async (t) => {
    const dir = project({
        ...SITE,
        'a photo.txt': 'photo',
        'about.md': 'About',
        'blog/index.html': 'Blog',
    });
    const get = await serve(t, dir, 'dev');
    const lastRefresh = async () => (await (await get('/dev-refresh')).json()).lastRefresh;

    assert.match(await (await get('/')).text(), /<title>Home<\/title>/);
    assert.equal(await (await get('/a%20photo.txt')).text(), 'photo');
    assert.match(await (await get('/about')).text(), /About/);
    assert.match(await (await get('/blog/')).text(), /Blog/);
    assert.equal((await get('/missing')).status, 404);
    // not valid percent-encoding: a 404, not a crashed server
    assert.equal((await get('/%E0%A4%A')).status, 404);

    const save = async (file, body) => {
        const before = await lastRefresh();
        fs.writeFileSync(path.join(dir, file), body);
        for (let i = 0; i < 50 && (await lastRefresh()) === before; i++)
            await new Promise((resolve) => setTimeout(resolve, 100));
    };

    // only changes to existing files used to be noticed
    await save('new.html', 'new page');
    assert.match(await (await get('/new.html')).text(), /new page/);

    // a mistake in a page's settings used to stop the server
    await save('index.html', '---\noops\n---\n');
    const broken = await get('/');
    assert.equal(broken.status, 500);
    assert.match(await broken.text(), /Invalid meta on content page 'index/);

    await save('index.html', '---\ntitle: Changed\n---\n');
    assert.match(await (await get('/')).text(), /<title>Changed<\/title>/);
});

test('dev sends a content type browsers accept for SVG', async (t) => {
    const get = await serve(t, project({ ...SITE, 'logo.svg': '<svg/>' }), 'dev');

    assert.equal((await get('/logo.svg')).headers.get('content-type'), 'image/svg+xml');
});

test('only a settings block at the start of a file is read as settings', () => {
    const dir = project({
        ...SITE,
        '_layouts/layout.html': '{{ page.title }}|{{ content }}',
        'rules.md': 'Intro\n\n---\n\nMiddle\n\n---\n\nEnd',
        'dashes.html': '---\ntitle: a --- b\n\n---\nbody',
        'empty.html': '',
    });
    const { status, output } = run(dir, 'build');

    assert.equal(status, 0, output);
    assert.match(read(dir, 'build/rules.html'), /Intro.*<hr>.*Middle.*<hr>.*End/s);
    assert.equal(read(dir, 'build/dashes.html'), 'a --- b|body');
    assert.equal(read(dir, 'build/empty.html'), '|');
});

for (const [name, body] of [
    ['index.cjs', 'module.exports = (page, pages) => ({ total: pages.length });'],
    ['index.js', 'module.exports = async () => ({ total: 2 });'],
    // compiled from `export default`
    ['index.cjs', 'exports.__esModule = true; exports.default = () => ({ total: 2 });'],
    ['index.js', 'export default () => ({ total: 2 });'],
]) {
    test(`a page reads data computed by ${name}: ${body}`, () => {
        const dir = project({ ...SITE, [name]: body, 'index.html': '{{ page.total }}' });
        if (body.startsWith('export '))
            fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
        const { status, output } = run(dir, 'build');

        assert.equal(status, 0, output);
        assert.match(read(dir, 'build/index.html'), /<\/nav>2$/);
    });
}

test('deploy pushes the build to gh-pages, and fails when it cannot', () => {
    const git = (cwd, ...args) => {
        const { status, stdout, stderr } = spawnSync('git', args, { cwd, encoding: 'utf-8' });
        assert.equal(status, 0, stderr);
        return stdout;
    };
    const dir = project({ ...SITE, '.gitignore': 'build' });
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.name', 'Test');
    git(dir, 'config', 'user.email', 'test@example.com');

    const failed = run(dir, 'deploy');
    assert.equal(failed.status, 1, failed.output);
    assert.doesNotMatch(failed.output, /Deployment complete/);

    const remote = project({});
    git(remote, 'init', '-q', '--bare');
    git(dir, 'remote', 'add', 'origin', remote);

    const deployed = run(dir, 'deploy');
    assert.equal(deployed.status, 0, deployed.output);
    const files = git(remote, 'ls-tree', '-r', '--name-only', 'gh-pages').trim().split('\n');
    assert.deepEqual(files, [
        '.nojekyll',
        'build.txt',
        'css/site.css',
        'index.html',
        'posts/2024-02-01-first.html',
    ]);

    // a second deploy adds to the branch, drops removed files, and leaves the
    // project's own staged changes and branch alone
    fs.rmSync(path.join(dir, 'css'), { recursive: true });
    git(dir, 'add', 'index.html');
    const second = run(dir, 'deploy');
    assert.equal(second.status, 0, second.output);
    assert.equal(git(remote, 'rev-list', '--count', 'gh-pages').trim(), '2');
    assert.doesNotMatch(git(remote, 'ls-tree', '-r', '--name-only', 'gh-pages'), /site\.css/);
    assert.equal(git(dir, 'diff', '--cached', '--name-only').trim(), 'index.html');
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
    assert.ok(files.some((f) => f.path === 'dist/utils/500html.js'));
    assert.equal(require('../package.json').scripts.postinstall, undefined);
});
