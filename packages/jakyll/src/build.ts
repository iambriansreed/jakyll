import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import buildHtml from './utils/buildHtml';
import chalk from 'chalk';
import { buildPath, rootDir, validateExistingSite } from './utils/common';
import { parseFiles } from './utils/parseFiles';

export default async () => {
    validateExistingSite();

    console.log(chalk.yellowBright('Building...'));

    rmSync(buildPath, { recursive: true, force: true });
    mkdirSync(buildPath);

    const site = parseFiles();

    for (const filePath of site.static) {
        cpSync(filePath, path.join(buildPath, path.relative(rootDir, filePath)), {
            verbatimSymlinks: true,
        });
    }

    for (const page of site.pages.list) {
        const pagePath = path.join(buildPath, page.url);

        mkdirSync(path.dirname(pagePath), { recursive: true });
        writeFileSync(pagePath, await buildHtml(page, site.pages));
    }

    // open /build.txt on a deployed site to see when it was built
    writeFileSync(path.join(buildPath, 'build.txt'), new Date().toISOString() + '\n');
};
