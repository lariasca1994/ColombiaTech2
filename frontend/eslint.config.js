// Configuración de ESLint 9 (formato "flat config"). Reemplaza a .eslintrc.cjs:
// ESLint 8 dejó de recibir parches de seguridad (aviso de diciembre de 2026 en su
// cadena de dependencias). Se conservan exactamente las mismas reglas de antes.
import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

export default [
  { ignores: ['dist'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: '18.2' } },
    plugins: {
      react,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      // ESLint 9 empezó a revisar también la variable del catch; ESLint 8 no.
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
      // Las dos reglas clásicas de react-hooks (las mismas que traía la versión 4).
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react/jsx-no-target-blank': 'off',
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
]
