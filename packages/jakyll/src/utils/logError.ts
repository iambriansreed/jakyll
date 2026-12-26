import chalk from 'chalk';

/**
 * Log the error message, then stop: throw in dev mode, where the server shows
 * the error in the browser, and exit everywhere else
 */
export default function logError(errorMessage: string): never {
    console.error(
        chalk.red(`      
Build Error:
    ${errorMessage}
`)
    );

    if (process.env.mode === 'dev') throw new Error(errorMessage);
    process.exit(1);
}
