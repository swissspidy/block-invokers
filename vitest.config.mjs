/**
 * External dependencies
 */
import { defineConfig } from 'vitest/config';

export default defineConfig( {
	test: {
		environment: 'node',
		globals: false,
		restoreMocks: true,
		include: [ '**/test/**/*.[jt]s?(x)' ],
		exclude: [
			'**/node_modules/**',
			'**/build/**',
			'**/vendor/**',
			'tests/**',
		],
		coverage: {
			provider: 'v8',
			reporter: [ 'text', 'lcov' ],
			reportsDirectory: 'coverage',
			include: [
				'src/**/*.js',
				'packages/eslint-import-resolver/src/**',
			],
			exclude: [ '**/test/**' ],
		},
	},
} );
