/**
 * Implements the custom invoker commands used by this plugin.
 *
 * Only the popover and dialog commands are part of the HTML spec so far.
 * The `<details>` and media element commands are still an Open UI proposal,
 * see https://open-ui.org/components/future-invokers.explainer/.
 * Until they land, this plugin uses custom (`--`-prefixed) commands and
 * implements their proposed behavior here, based on the `command` events
 * dispatched natively by supporting browsers or by the polyfill otherwise.
 */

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
	const target = event.target;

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
		}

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
		}
	}
}

// `command` events do not bubble, but a capturing listener on the document
// still sees them on their way down to the target element.
document.addEventListener( 'command', handleCommand, true );
