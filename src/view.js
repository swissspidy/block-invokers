/**
 * Implements the custom invoker commands used by this plugin and keeps
 * ARIA states in sync for buttons using custom commands.
 *
 * Only the popover and dialog commands are part of the HTML spec so far.
 * The `<details>` and media element commands are still an Open UI proposal,
 * see https://open-ui.org/components/future-invokers.explainer/.
 * Until they land, this plugin uses custom (`--`-prefixed) commands and
 * implements their proposed behavior here, based on the `command` events
 * dispatched natively by supporting browsers or by the polyfill otherwise.
 */

const DETAILS_COMMANDS = new Set( [ '--toggle', '--open', '--close' ] );

/**
 * Returns all invoker buttons in the same tree root that target `element`
 * with one of the given commands.
 *
 * @param {HTMLElement} element  Target element with an `id`.
 * @param {Set<string>} commands Command names to match.
 * @return {HTMLButtonElement[]} Matching button elements.
 */
function getInvokersFor( element, commands ) {
	if ( ! element.id ) {
		return [];
	}

	const root = element.getRootNode();
	if ( ! ( root instanceof Document || root instanceof ShadowRoot ) ) {
		return [];
	}

	/** @type {HTMLButtonElement[]} */
	const matches = [];
	const buttons = root.querySelectorAll( 'button[commandfor][command]' );
	for ( const button of buttons ) {
		if (
			button instanceof HTMLButtonElement &&
			button.getAttribute( 'commandfor' ) === element.id &&
			commands.has( button.getAttribute( 'command' ) || '' )
		) {
			matches.push( button );
		}
	}

	return matches;
}

/**
 * Synchronizes `aria-expanded` on buttons controlling a `<details>` element.
 *
 * @param {HTMLDetailsElement}  details   Details element.
 * @param {HTMLButtonElement[]} [buttons] Pre-collected buttons targeting `details`.
 */
export function syncDetailsAria( details, buttons ) {
	const expanded = String( details.open );
	const invokers = buttons
		? buttons.filter( ( button ) =>
				DETAILS_COMMANDS.has( button.getAttribute( 'command' ) || '' )
			)
		: getInvokersFor( details, DETAILS_COMMANDS );
	for ( const button of invokers ) {
		button.setAttribute( 'aria-expanded', expanded );
	}
}

/**
 * Synchronizes `aria-pressed` on toggle buttons controlling a media element.
 *
 * @param {HTMLMediaElement}    media     Video or audio element.
 * @param {HTMLButtonElement[]} [buttons] Pre-collected buttons targeting `media`.
 */
export function syncMediaAria( media, buttons ) {
	const playPauseButtons = buttons
		? buttons.filter(
				( button ) =>
					button.getAttribute( 'command' ) === '--play-pause'
			)
		: getInvokersFor( media, new Set( [ '--play-pause' ] ) );
	const isPlaying = String( ! media.paused );
	for ( const button of playPauseButtons ) {
		button.setAttribute( 'aria-pressed', isPlaying );
	}

	const muteButtons = buttons
		? buttons.filter(
				( button ) =>
					button.getAttribute( 'command' ) === '--toggle-muted'
			)
		: getInvokersFor( media, new Set( [ '--toggle-muted' ] ) );
	const isMuted = String( media.muted );
	for ( const button of muteButtons ) {
		button.setAttribute( 'aria-pressed', isMuted );
	}
}

/**
 * Initializes ARIA states for all custom invoker buttons currently in the DOM.
 */
export function syncAllAriaStates() {
	const buttons = document.querySelectorAll( 'button[commandfor][command]' );
	/** @type {Map<string, HTMLButtonElement[]>} */
	const byTargetId = new Map();

	for ( const button of buttons ) {
		if ( ! ( button instanceof HTMLButtonElement ) ) {
			continue;
		}
		const targetId = button.getAttribute( 'commandfor' );
		if ( ! targetId ) {
			continue;
		}

		const group = byTargetId.get( targetId );
		if ( group ) {
			group.push( button );
		} else {
			byTargetId.set( targetId, [ button ] );
		}
	}

	for ( const [ targetId, group ] of byTargetId ) {
		const target = document.getElementById( targetId );
		if ( ! target ) {
			continue;
		}

		if ( target instanceof HTMLDetailsElement ) {
			syncDetailsAria( target, group );
		} else if ( target instanceof HTMLMediaElement ) {
			syncMediaAria( target, group );
		}
	}
}

/**
 * Handles commands for the lightbox of an image block.
 *
 * The `core/image` Interactivity API store is private (locked), so its
 * actions can't be called directly. Instead, this clicks the buttons that
 * core renders for opening and closing the lightbox. This only works for
 * images that have the lightbox ("Expand on click") enabled.
 *
 * @param {HTMLImageElement} image   Image element.
 * @param {string}           command Command value.
 */
function handleImageCommand( image, command ) {
	switch ( command ) {
		case '--show-lightbox': {
			/** @type {HTMLButtonElement|null|undefined} */
			const trigger = image
				.closest( '.wp-lightbox-container' )
				?.querySelector( 'button.lightbox-trigger' );
			trigger?.click();
			break;
		}
		case '--hide-lightbox': {
			// WordPress 7.0+ renders `.wp-lightbox-close-button`, older versions
			// `.close-button`. Before 7.2 the button has no click handler of its
			// own; the click bubbles up to the overlay, which closes the lightbox.
			/** @type {HTMLButtonElement|null} */
			const closeButton = document.querySelector(
				'.wp-lightbox-overlay.active :is(.wp-lightbox-close-button, .close-button)'
			);
			closeButton?.click();
			break;
		}
	}
}

/**
 * Handles `command` events for `<details>`, `<video>`, `<audio>`, and image elements.
 *
 * @param {Event} event Command event with `command` and `source` properties.
 */
export function handleCommand( event ) {
	if ( event.defaultPrevented ) {
		return;
	}

	const target =
		( typeof event.composedPath === 'function'
			? event.composedPath()[ 0 ]
			: null ) ?? event.target;

	if ( ! ( target instanceof HTMLElement ) ) {
		return;
	}

	if ( target instanceof HTMLDetailsElement ) {
		switch ( event.command ) {
			case '--toggle':
				target.open = ! target.open;
				break;
			case '--open':
				target.open = true;
				break;
			case '--close':
				target.open = false;
				break;
			default:
				return;
		}

		syncDetailsAria( target );
		return;
	}

	if ( target instanceof HTMLImageElement ) {
		handleImageCommand( target, event.command );
		return;
	}

	if ( target instanceof HTMLMediaElement ) {
		switch ( event.command ) {
			case '--play-pause':
				if ( target.paused ) {
					// Playback can be denied, e.g. by autoplay policies.
					target.play().catch( () => {} );
				} else {
					target.pause();
				}
				break;
			case '--play':
				if ( target.paused ) {
					target.play().catch( () => {} );
				}
				break;
			case '--pause':
				if ( ! target.paused ) {
					target.pause();
				}
				break;
			case '--toggle-muted':
				target.muted = ! target.muted;
				break;
			default:
				return;
		}

		syncMediaAria( target );
	}
}

// `command` events do not bubble, but a capturing listener on the document
// still sees them on their way down to the target element.
document.addEventListener( 'command', handleCommand, true );

// Keep ARIA states in sync when users interact directly with `<details>` or
// native media controls (`toggle`, `play`, `pause`, `ended`, `volumechange`
// do not bubble, so capturing listeners are used).
document.addEventListener(
	'toggle',
	( event ) => {
		if ( event.target instanceof HTMLDetailsElement ) {
			syncDetailsAria( event.target );
		}
	},
	true
);

for ( const mediaEvent of [
	'play',
	'pause',
	'ended',
	'emptied',
	'volumechange',
] ) {
	document.addEventListener(
		mediaEvent,
		( event ) => {
			if ( event.target instanceof HTMLMediaElement ) {
				syncMediaAria( event.target );
			}
		},
		true
	);
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', syncAllAriaStates, {
		once: true,
	} );
} else {
	syncAllAriaStates();
}
