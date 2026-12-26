import chalk from 'chalk';
import fileRead, { fileExists } from './utils/file';
import logError from './utils/logError';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SCRIPTS = ['dev', 'build', 'start', 'deploy'];

const WORKFLOW = path.join('.github', 'workflows', 'jakyll-deploy.yml');

export default () => {
    console.log(chalk.yellowBright('Initializing...'));

    const pkgPath = path.join(process.cwd(), 'package.json');
    const pkgText = fileRead(pkgPath);

    if (!pkgText) return logError(`No package.json at ${pkgPath}. Run 'npm init' first.`);

    const pkg = JSON.parse(pkgText);
    pkg.scripts ??= {};

    for (const name of SCRIPTS) {
        const existing = pkg.scripts[name];

        if (!existing) pkg.scripts[name] = `jakyll ${name}`;
        // `jakyll -build` is the form written before 0.6, and it still works
        else if (![`jakyll ${name}`, `jakyll -${name}`].includes(existing))
            console.info(chalk.yellow(`Warning: '${name}' script already exists at ${pkgPath}`));
    }

    writeFileSync(pkgPath, JSON.stringify(pkg, null, 4) + '\n');

    const workflowPath = path.join(process.cwd(), WORKFLOW);

    if (fileExists(workflowPath)) {
        console.info(chalk.yellow(`Kept the existing ${WORKFLOW}`));
    } else {
        mkdirSync(path.dirname(workflowPath), { recursive: true });
        copyFileSync(path.join(__dirname, 'assets', 'action.yml'), workflowPath);
    }

    console.log(chalk.greenBright('Initializing complete!'));
};
