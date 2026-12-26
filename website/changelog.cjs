// Renders the repo's CHANGELOG.md, so the page and the file cannot differ.
const fs = require('node:fs');
const path = require('node:path');
const { marked } = require('marked');

module.exports = () => ({
    changelog: marked.parse(fs.readFileSync(path.join(__dirname, '../CHANGELOG.md'), 'utf-8')),
});
