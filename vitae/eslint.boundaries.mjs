export default {
  rules: {
    'boundaries/element-types': ['error', {
      default: 'disallow',
      rules: [
        { from: 'engine', allow: ['engine'] },
        { from: 'store', allow: ['engine'] },
        { from: 'db', allow: ['engine'] },
        { from: 'telemetry', allow: [] },
        { from: 'ui', allow: ['ui', 'store', 'engine', 'db'] },
        { from: 'web', allow: ['ui', 'store', 'engine', 'db', 'telemetry'] },
      ],
    }],
    'no-restricted-imports': ['error', {
      paths: [{ name: 'react', message: 'engine must stay DOM-free' }],
    }],
  },
  overrides: [{
    files: ['packages/engine/**'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'Date', 'Intl'],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random' }],
      'import/no-extraneous-dependencies': 'off',
    },
  }],
};
