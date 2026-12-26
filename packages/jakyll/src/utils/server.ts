/** used by both the dev server and `jakyll start` */
import http from 'node:http';
import path from 'node:path';
import chalk from 'chalk';
import { host, port } from './common';

const CONTENT_TYPES: Record<string, string> = {
    html: 'text/html; charset=utf-8',
    css: 'text/css; charset=utf-8',
    js: 'text/javascript; charset=utf-8',
    mjs: 'text/javascript; charset=utf-8',
    json: 'application/json',
    xml: 'application/xml',
    txt: 'text/plain; charset=utf-8',
    svg: 'image/svg+xml',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    avif: 'image/avif',
    ico: 'image/x-icon',
    woff: 'font/woff',
    woff2: 'font/woff2',
    pdf: 'application/pdf',
    mp4: 'video/mp4',
};

/**
 * the headers for a file, by its extension
 */
export function fileHeaders(filePath: string): Record<string, string> {
    const contentType = CONTENT_TYPES[path.extname(filePath).slice(1).toLowerCase()];
    return {
        'Cache-Control': 'no-cache',
        ...(contentType ? { 'Content-Type': contentType } : {}),
    };
}

/**
 * the path of a request, decoded so `/a%20photo.png` finds `a photo.png`
 */
export function getUrlPath(requestUrl = '/'): string {
    const pathname = requestUrl.split(/[?#]/)[0];
    try {
        return decodeURIComponent(pathname);
    } catch {
        // not valid percent-encoding, so no file can match it
        return pathname;
    }
}

/**
 * serve on PORT, and say so plainly when something else is using it
 */
export function listen(listener: http.RequestListener, onReady: (url: string) => void) {
    http.createServer(listener)
        .on('error', (error: NodeJS.ErrnoException) => {
            const message =
                error.code === 'EADDRINUSE'
                    ? `Port ${port} is already in use. Set PORT to use another one.`
                    : error.message;
            console.error(chalk.red(message));
            process.exit(1);
        })
        .listen(port, () => onReady(`http://${host}:${port}`));
}
