import { spawn } from 'node:child_process';
import path from 'node:path';
import chalk from 'chalk';
import build from './build';
import { buildPath } from './utils/common';
import { dirExists, fileExists, fileReadBuffer } from './utils/file';
import { fileHeaders, getUrlPath, listen } from './utils/server';

function openBrowser(url: string) {
    const command = { darwin: 'open', win32: 'explorer' }[process.platform as string] ?? 'xdg-open';
    spawn(command, [url], { stdio: 'ignore', detached: true })
        .on('error', () => {}) // no browser to open: the address is printed anyway
        .unref();
}

/**
 * find the built file for a url the way GitHub Pages does: `/about` is
 * about.html, and `/blog/` is blog/index.html
 */
function findFile(urlPath: string): string | undefined {
    const filePath = path.join(buildPath, urlPath);

    // an encoded `../` must not reach files outside the build
    if (!filePath.startsWith(buildPath + path.sep)) return;

    return [filePath, path.join(filePath, 'index.html'), `${filePath}.html`].find(fileExists);
}

export default async () => {
    await build();

    listen(
        (request, response) => {
            const urlPath = getUrlPath(request.url);
            const filePath = findFile(urlPath);

            // without the slash, relative links in blog/index.html would miss /blog/
            if (filePath && !urlPath.endsWith('/') && dirExists(path.join(buildPath, urlPath))) {
                response.writeHead(301, { Location: `${encodeURI(urlPath)}/` });
                response.end();
                return;
            }

            const page404 = path.join(buildPath, '404.html');
            response.writeHead(filePath ? 200 : 404, fileHeaders(filePath ?? page404));
            response.end(fileReadBuffer(filePath ?? page404) ?? 'Not found');
        },
        (url) => {
            console.info(chalk.green(`\nProduction site is running at ${url}`));
            // only for a person at a terminal, not in CI or a script
            if (process.stdout.isTTY) openBrowser(url);
        }
    );
};
