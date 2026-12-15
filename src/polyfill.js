/**
 * Conditionally loads `invokers-polyfill` only in browsers that do not
 * natively support the Invoker Commands API.
 */
if (
	typeof HTMLButtonElement !== 'undefined' &&
	! ( 'commandForElement' in HTMLButtonElement.prototype )
) {
	import(
		/* webpackChunkName: "invokers-polyfill" */ 'invokers-polyfill'
	).catch( () => {} );
}
