#!/usr/bin/env node
// Committed rather than compiled: npm only links a workspace command whose file
// exists at install time, and dist/ is built after that.
require('../dist/index.js');
