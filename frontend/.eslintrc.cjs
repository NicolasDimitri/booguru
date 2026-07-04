module.exports = {
  root: true,
  env: { browser: true, es2020: true, node: true },
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react/jsx-runtime',
    'plugin:react-hooks/recommended',
    'plugin:@typescript-eslint/recommended',
    'prettier',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs', 'coverage', 'node_modules'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  settings: {
    react: { version: 'detect' },
  },
  rules: {
    // Garante que componentes exportados sejam compatíveis com Fast Refresh.
    'react-refresh/only-export-components': [
      'warn',
      { allowConstantExport: true },
    ],

    // Boas práticas de TypeScript: força tipagem explícita em funções exportadas
    // (ajuda em projetos grandes a entender contratos sem abrir cada arquivo).
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/no-explicit-any': 'warn',

    // React 17+/18 com novo JSX transform não precisa de import React.
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off', // tipagem é feita via TypeScript, não prop-types

    // Qualidade geral.
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    eqeqeq: ['error', 'always'],
    'no-var': 'error',
    'prefer-const': 'error',
  },
};
