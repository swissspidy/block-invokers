/**
 * External dependencies
 */
import globals from 'globals';

/**
 * WordPress dependencies
 */
import wpPlugin from '@wordpress/eslint-plugin';

export default [
	{
		ignores: [
			'**/artifacts/**',
			'**/build/**',
			'**/dist/**',
			'**/dist-types/**',
			'**/node_modules/**',
			'vendor/**',
			'**/*.d.ts',
		],
	},
	// ESLint only lints .js, .mjs and .cjs files by default.
	{ files: [ '**/*.jsx', '**/*.ts', '**/*.tsx' ] },
	...wpPlugin.configs.recommended,
	...wpPlugin.configs.i18n,
	{
		languageOptions: {
			parserOptions: {
				requireConfigFile: false,
				babelOptions: {
					presets: [ '@wordpress/babel-preset-default' ],
				},
				warnOnUnsupportedTypeScriptVersion: false,
			},
		},
		settings: {
			'import/resolver': '@block-invokers/eslint-import-resolver',
		},
		rules: {
			'@wordpress/no-unused-vars-before-return': [
				'error',
				{
					excludePattern: '^use',
				},
			],
			'@wordpress/i18n-no-flanking-whitespace': 'error',
			'@wordpress/i18n-text-domain': [
				'error',
				{
					allowedTextDomain: 'block-invokers',
				},
			],
		},
	},
	{
		files: [ 'src/**/*.js', 'script-modules/**/*.js' ],
		languageOptions: {
			globals: globals.browser,
		},
	},
	{
		// Script modules provided by WordPress at runtime, not via npm.
		files: [ 'script-modules/**/*.js' ],
		rules: {
			'import/no-unresolved': [
				'error',
				{ ignore: [ '^@wordpress/interactivity$' ] },
			],
			'import/no-extraneous-dependencies': 'off',
		},
	},
	...wpPlugin.configs[ 'test-unit' ].map( ( config ) => ( {
		...config,
		files: [ '**/test/**/*.[jt]s', '**/test/**/*.[jt]sx' ],
	} ) ),
	...wpPlugin.configs[ 'test-playwright' ].map( ( config ) => ( {
		...config,
		files: [ 'tests/e2e/**/*.ts' ],
	} ) ),
];
