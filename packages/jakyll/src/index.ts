import chalk from 'chalk';
import { Command } from 'commander';
import build from './build';
import dev from './dev';
import deploy from './deploy';
import start from './start';
import init from './install';

const { version } = require('../package.json');

const program = new Command('jakyll').version(version);

program.hook('preAction', () => {
    console.log(chalk.whiteBright.bgGreenBright('\n  Jakyll.js  \n'));
});

program
    .command('dev')
    .description('Run the site in development mode with hot reloading')
    .action(async () => {
        process.env.mode = 'dev';
        await dev();
    });

program
    .command('build')
    .description('Build a static version of the site')
    .action(() => build());

program
    .command('start')
    .description('Build a static version of the site and run it locally')
    .action(() => start());

program
    .command('deploy')
    .description('Deploy a static version of the site to gh-pages')
    .action(() => deploy());

program
    .command('init')
    .description('Add the scripts and the GitHub workflow to this project')
    .action(() => init());

// Before 0.6 the commands were flags (`jakyll -build`), and projects set up then
// still have that form in their package.json scripts.
const [node, script, first, ...rest] = process.argv;
const isCommandFlag = program.commands.some((command) => first === `-${command.name()}`);
const args = first === undefined ? [] : [isCommandFlag ? first.slice(1) : first, ...rest];

program.parseAsync([node, script, ...args]);
