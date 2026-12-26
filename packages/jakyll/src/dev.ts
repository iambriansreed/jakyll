import { watch } from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';

import { fileReadBuffer } from './utils/file';
import buildHtml from './utils/buildHtml';
import { rootDir, validateExistingSite } from './utils/common';
import { Site, parseFiles } from './utils/parseFiles';
import html500 from './utils/500html';
import { fileHeaders, getUrlPath, listen } from './utils/server';

/**
 * log the content created
 */
export const logContent = (contents: Site['pages']) => {
    Object.entries(contents.kinds).forEach(([kind, pages]) => {
        console.log(chalk.green(`\n${pages.length} ${kind} generated: \n`));
        pages.sort((r1, r2) => (r1.url > r2.url ? 1 : -1)).forEach(({ url }) => console.log(url));
    });
};

const escapeHtml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

type DevResponse = {
    chunk: string | Buffer;
    statusCode: number;
    headers: Record<string, string>;
};

export default async () => {
    validateExistingSite();

    console.log(chalk.greenBright('Dev mode starting...'));

    /**
     * parse the page content from the content directory and build the page pages
     */
    let site = parseFiles();

    /** why the last change could not be parsed, shown on every page until it is fixed */
    let siteError: Error | undefined;

    /**
     * add dev script to html
     */
    function addDevScript(html: string): string {
        return html.replace(
            '</body>',
            `<script>
let lastServerRefresh = '';
const refreshInterval = setInterval(async () => {
    const { lastRefresh } = await (await fetch('/dev-refresh')).json();
    if (!lastServerRefresh) lastServerRefresh = lastRefresh;
    else if (lastRefresh !== lastServerRefresh) {
        clearInterval(refreshInterval);
        window.location.reload();
        console.log('refreshing...');
    }
}, 2000);</script></body>`
        );
    }

    /**
     * 404 page
     */
    const page404 = async (): Promise<DevResponse> => {
        return {
            chunk: addDevScript(
                await buildHtml(
                    site.pages.withUrl('/404') || {
                        content: '404 - not found :(',
                        relativePath: '/404',
                        url: '/404',
                        kind: 'page',
                        meta: {
                            title: '404 - Page not found',
                            layout: 'layout',
                        },
                    },
                    site.pages
                )
            ),
            statusCode: 404,
            headers: { 'Content-Type': 'text/html' },
        };
    };

    /**
     * 500 page
     */
    const page500 = async (error: Error): Promise<DevResponse> => {
        return {
            chunk: addDevScript(
                html500.replace('<!-- message -->', () => escapeHtml(error.stack || ''))
            ),
            statusCode: 500,
            headers: { 'Content-Type': 'text/html' },
        };
    };

    let lastRefresh = new Date().toISOString();

    const refresh = () => {
        try {
            site = parseFiles();
            siteError = undefined;
            logContent(site.pages);
        } catch (error) {
            siteError = error as Error;
        }
        lastRefresh = new Date().toISOString();
    };

    // what a build writes, packages, and dot folders such as .git are not part of the site
    const isIgnored = (relativePath: string) => {
        const parts = relativePath.split(path.sep);
        return (
            parts[0] === 'build' ||
            parts.some((part) => part === 'node_modules' || part.startsWith('.'))
        );
    };

    // refresh when a file is added, changed or removed. One save can be several
    // events, so wait for them to settle.
    let pending: NodeJS.Timeout | undefined;
    watch(rootDir, { recursive: true }, (_event, relativePath) => {
        if (relativePath && isIgnored(relativePath)) return;
        if (relativePath) console.log(chalk.yellow('File changed: '), relativePath);
        clearTimeout(pending);
        pending = setTimeout(refresh, 50);
    }).on('error', (error) => console.error(chalk.red(`Could not watch: ${error.message}`)));

    // Create a server
    listen(
        async (request, response) => {
            const urlPath = getUrlPath(request.url);

            // tells the browser the last time the server was refreshed
            if (urlPath === '/dev-refresh') {
                response.writeHead(200, { 'Content-Type': 'application/json' });
                response.end(JSON.stringify({ lastRefresh }));
                return;
            }

            const { chunk, statusCode, headers } = await (async (): Promise<DevResponse> => {
                try {
                    if (siteError) return await page500(siteError);

                    // check for static files
                    const staticFilePath = path.join(rootDir, urlPath);

                    const staticChunk = site.static.includes(staticFilePath)
                        ? fileReadBuffer(staticFilePath)
                        : null;

                    // static file exists for urlPath
                    if (staticChunk) {
                        return {
                            chunk: staticChunk,
                            statusCode: 200,
                            headers: fileHeaders(staticFilePath),
                        };
                    }

                    // check for content page
                    const content = site.pages.withUrl(urlPath);

                    // page page exists for url build it on the fly
                    if (content) {
                        const chunk = await buildHtml(content, site.pages);

                        return {
                            chunk: addDevScript(chunk),
                            statusCode: 200,
                            headers: { 'Content-Type': 'text/html' },
                        };
                    }

                    console.log(chalk.red('404: '), urlPath);

                    // no static file or page page found
                    return await page404();
                } catch (error) {
                    // error occurred
                    return page500(error as any);
                }
            })();
            response.writeHead(statusCode, headers);
            response.end(chunk);
        },
        (url) => {
            console.info(chalk.green(`\nDev site is running at ${url}`));
        }
    );
};
