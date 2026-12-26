import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import chalk from 'chalk';
import build from './build';
import { buildPath, rootDir } from './utils/common';
import logError from './utils/logError';

const BRANCH = 'refs/heads/gh-pages';

/**
 * Commit the build folder to the gh-pages branch and push it. The commit is made
 * from the folder directly, through an index of its own, so the checked out
 * branch, its files and anything staged are never touched.
 */
function publish() {
    const tempDir = mkdtempSync(path.join(tmpdir(), 'jakyll-deploy-'));

    const run = (args: string[], cwd: string, env = {}) =>
        execFileSync('git', args, {
            cwd,
            env: { ...process.env, ...env },
            encoding: 'utf-8',
            // git's own messages go to the terminal, and so do its login prompts
            stdio: ['inherit', 'pipe', 'inherit'],
        }).trim();

    const git = (...args: string[]) => run(args, rootDir);

    try {
        const buildEnv = {
            GIT_DIR: git('rev-parse', '--absolute-git-dir'),
            GIT_WORK_TREE: buildPath,
            GIT_INDEX_FILE: path.join(tempDir, 'index'),
        };
        const gitInBuild = (...args: string[]) => run(args, buildPath, buildEnv);

        // --force, since the build folder is usually ignored
        gitInBuild('-c', 'core.autocrlf=false', 'add', '--all', '--force', '.');
        const tree = gitInBuild('write-tree');

        const isOnRemote = git('ls-remote', 'origin', BRANCH) !== '';
        const parent: string[] = [];

        if (isOnRemote) {
            git('fetch', '--quiet', '--no-tags', 'origin', BRANCH);
            const head = git('rev-parse', 'FETCH_HEAD');
            if (git('rev-parse', `${head}^{tree}`) === tree) return;
            parent.push('-p', head);
        }

        const commit = git('commit-tree', tree, ...parent, '-m', 'Deploy with jakyll');
        git('push', '--quiet', '--no-verify', 'origin', `${commit}:${BRANCH}`);
    } finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
}

export default async () => {
    await build();

    console.log(chalk.yellowBright('Deploying to gh-pages...'));

    // stops GitHub Pages from running Jekyll on the finished site
    writeFileSync(path.join(buildPath, '.nojekyll'), '');

    try {
        publish();
    } catch (error) {
        logError(`Could not deploy to gh-pages. ${(error as Error).message}`);
    }

    console.log(chalk.greenBright('Deployment complete!'));
};
