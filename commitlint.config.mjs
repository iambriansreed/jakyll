export default {
    extends: ['@commitlint/config-conventional'],
    rules: {
        // paragraphs are one line each, however long, and a subject may start with a name
        'body-max-line-length': [0],
        'footer-max-line-length': [0],
        'subject-case': [0],
    },
};
