// @vitest-environment jsdom

/**
 * External dependencies
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Internal dependencies
 */
import { handleCommand, syncAllAriaStates } from '../view';

/**
 * Minimal stand-in for the native CommandEvent, which jsdom does not implement.
 */
class CommandEvent extends Event {
	constructor( type, { command = '', source = null, ...init } = {} ) {
		super( type, init );
		this.command = command;
		this.source = source;
	}
}

/**
 * Dispatches a `command` event on an element, like a browser or the polyfill
 * would when a button with `command`/`commandfor` attributes is clicked.
 *
 * @param {HTMLElement} target  Element to dispatch the event on.
 * @param {string}      command Command value.
 */
function dispatchCommand( target, command ) {
	target.dispatchEvent(
		new CommandEvent( 'command', { command, cancelable: true } )
	);
}

describe( 'handleCommand', () => {
	afterEach( () => {
		document.body.innerHTML = '';
	} );

	describe( 'details', () => {
		/** @type {HTMLDetailsElement} */
		let details;

		beforeEach( () => {
			details = document.createElement( 'details' );
			document.body.append( details );
		} );

		it( 'toggles a closed <details> open via --toggle', () => {
			dispatchCommand( details, '--toggle' );
			expect( details.open ).toBe( true );
		} );

		it( 'toggles an open <details> closed via --toggle', () => {
			details.open = true;
			dispatchCommand( details, '--toggle' );
			expect( details.open ).toBe( false );
		} );

		it( 'opens a closed <details> via --open', () => {
			dispatchCommand( details, '--open' );
			expect( details.open ).toBe( true );
		} );

		it( 'keeps an open <details> open via --open', () => {
			details.open = true;
			dispatchCommand( details, '--open' );
			expect( details.open ).toBe( true );
		} );

		it( 'closes an open <details> via --close', () => {
			details.open = true;
			dispatchCommand( details, '--close' );
			expect( details.open ).toBe( false );
		} );

		it( 'ignores unknown commands', () => {
			dispatchCommand( details, '--unknown' );
			expect( details.open ).toBe( false );
		} );
	} );

	describe.each( [ [ 'video' ], [ 'audio' ] ] )( '%s', ( tagName ) => {
		/** @type {HTMLMediaElement} */
		let media;

		/**
		 * Puts the media element into a playing or paused state, with mocked
		 * play/pause methods since jsdom does not implement media playback.
		 *
		 * @param {boolean} paused Whether the element should report as paused.
		 */
		function mockPlayback( paused ) {
			Object.defineProperty( media, 'paused', {
				value: paused,
				configurable: true,
			} );
			media.play = vi.fn( () => Promise.resolve() );
			media.pause = vi.fn();
		}

		beforeEach( () => {
			media = document.createElement( tagName );
			document.body.append( media );
		} );

		it( 'plays a paused element via --play-pause', () => {
			mockPlayback( true );
			dispatchCommand( media, '--play-pause' );
			expect( media.play ).toHaveBeenCalledTimes( 1 );
			expect( media.pause ).not.toHaveBeenCalled();
		} );

		it( 'pauses a playing element via --play-pause', () => {
			mockPlayback( false );
			dispatchCommand( media, '--play-pause' );
			expect( media.pause ).toHaveBeenCalledTimes( 1 );
			expect( media.play ).not.toHaveBeenCalled();
		} );

		it( 'plays a paused element via --play', () => {
			mockPlayback( true );
			dispatchCommand( media, '--play' );
			expect( media.play ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'does nothing for --play when already playing', () => {
			mockPlayback( false );
			dispatchCommand( media, '--play' );
			expect( media.play ).not.toHaveBeenCalled();
		} );

		it( 'pauses a playing element via --pause', () => {
			mockPlayback( false );
			dispatchCommand( media, '--pause' );
			expect( media.pause ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'does nothing for --pause when already paused', () => {
			mockPlayback( true );
			dispatchCommand( media, '--pause' );
			expect( media.pause ).not.toHaveBeenCalled();
		} );

		it( 'toggles the muted state via --toggle-muted', () => {
			mockPlayback( true );
			expect( media.muted ).toBe( false );
			dispatchCommand( media, '--toggle-muted' );
			expect( media.muted ).toBe( true );
			dispatchCommand( media, '--toggle-muted' );
			expect( media.muted ).toBe( false );
		} );

		it( 'swallows play() rejections, e.g. from autoplay policies', async () => {
			mockPlayback( true );
			media.play = vi.fn( () =>
				Promise.reject( new Error( 'NotAllowedError' ) )
			);
			dispatchCommand( media, '--play' );
			// Flushes the rejection; the test fails on an unhandled one.
			await new Promise( ( r ) => setTimeout( r, 0 ) );
			expect( media.play ).toHaveBeenCalledTimes( 1 );
		} );
	} );

	describe( 'image', () => {
		/** @type {HTMLImageElement} */
		let image;
		/** @type {HTMLButtonElement} */
		let trigger;
		/** @type {HTMLElement} */
		let overlay;
		/** @type {HTMLButtonElement} */
		let closeButton;

		beforeEach( () => {
			// Simplified version of the markup that core renders for an image
			// block with the lightbox enabled.
			document.body.innerHTML = `
				<figure class="wp-block-image wp-lightbox-container">
					<img id="my-image" src="image.jpg" alt="" />
					<button class="lightbox-trigger" type="button"></button>
				</figure>
				<div class="wp-lightbox-overlay zoom">
					<button type="button" class="wp-lightbox-close-button" data-wp-on--click="actions.hideLightbox"></button>
				</div>
			`;
			image = document.querySelector( 'img' );
			trigger = document.querySelector( '.lightbox-trigger' );
			overlay = document.querySelector( '.wp-lightbox-overlay' );
			closeButton = overlay.querySelector( 'button' );
		} );

		it( 'opens the lightbox via --show-lightbox', () => {
			const onClick = vi.fn();
			trigger.addEventListener( 'click', onClick );
			dispatchCommand( image, '--show-lightbox' );
			expect( onClick ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'closes an open lightbox via --hide-lightbox', () => {
			const onClick = vi.fn();
			closeButton.addEventListener( 'click', onClick );
			overlay.classList.add( 'active' );
			dispatchCommand( image, '--hide-lightbox' );
			expect( onClick ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'closes an open lightbox via --hide-lightbox on WordPress before 7.0', () => {
			// Before 7.0 the close button has the `close-button` class and the
			// overlay itself handles the click.
			document.body.innerHTML = `
				<figure class="wp-block-image wp-lightbox-container">
					<img src="image.jpg" alt="" />
					<button class="lightbox-trigger" type="button"></button>
				</figure>
				<div class="wp-lightbox-overlay zoom active" data-wp-on-async--click="actions.hideLightbox">
					<button type="button" class="close-button"></button>
				</div>
			`;
			const onClick = vi.fn();
			document
				.querySelector( '.wp-lightbox-overlay' )
				.addEventListener( 'click', onClick );
			dispatchCommand(
				document.querySelector( 'img' ),
				'--hide-lightbox'
			);
			expect( onClick ).toHaveBeenCalledTimes( 1 );
		} );

		it( 'does nothing for --hide-lightbox when the lightbox is closed', () => {
			const onClick = vi.fn();
			closeButton.addEventListener( 'click', onClick );
			dispatchCommand( image, '--hide-lightbox' );
			expect( onClick ).not.toHaveBeenCalled();
		} );

		it( 'does nothing for images without a lightbox', () => {
			document.body.innerHTML =
				'<figure><img src="image.jpg" alt="" /></figure>';
			expect( () =>
				dispatchCommand(
					document.querySelector( 'img' ),
					'--show-lightbox'
				)
			).not.toThrow();
		} );

		it( 'ignores unknown commands', () => {
			const onClick = vi.fn();
			trigger.addEventListener( 'click', onClick );
			closeButton.addEventListener( 'click', onClick );
			dispatchCommand( image, '--toggle' );
			expect( onClick ).not.toHaveBeenCalled();
		} );
	} );

	it( 'ignores events on non-HTML targets', () => {
		expect( () =>
			handleCommand( { target: null, command: '--toggle' } )
		).not.toThrow();
	} );

	it( 'ignores commands on unrelated elements', () => {
		const div = document.createElement( 'div' );
		document.body.append( div );
		expect( () => dispatchCommand( div, '--toggle' ) ).not.toThrow();
	} );

	it( 'ignores canceled command events', () => {
		const details = document.createElement( 'details' );
		document.body.append( details );
		const event = new CommandEvent( 'command', {
			command: '--open',
			cancelable: true,
		} );
		event.preventDefault();
		details.dispatchEvent( event );
		expect( details.open ).toBe( false );
	} );

	describe( 'ARIA state synchronization', () => {
		it( 'syncs aria-expanded on details invoker buttons', () => {
			document.body.innerHTML = `
				<details id="faq-1"><summary>Question</summary>Answer</details>
				<button type="button" commandfor="faq-1" command="--toggle">Toggle</button>
			`;
			const details = document.getElementById( 'faq-1' );
			const button = document.querySelector( 'button' );

			syncAllAriaStates();
			expect( button.getAttribute( 'aria-expanded' ) ).toBe( 'false' );

			dispatchCommand( details, '--toggle' );
			expect( button.getAttribute( 'aria-expanded' ) ).toBe( 'true' );

			details.open = false;
			details.dispatchEvent( new Event( 'toggle' ) );
			expect( button.getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		} );

		it( 'syncs aria-pressed on media toggle buttons', () => {
			document.body.innerHTML = `
				<video id="vid-1"></video>
				<button type="button" commandfor="vid-1" command="--play-pause">Play</button>
				<button type="button" commandfor="vid-1" command="--toggle-muted">Mute</button>
			`;
			const video = document.getElementById( 'vid-1' );
			const playBtn = document.querySelector(
				'button[command="--play-pause"]'
			);
			const muteBtn = document.querySelector(
				'button[command="--toggle-muted"]'
			);

			Object.defineProperty( video, 'paused', {
				value: true,
				configurable: true,
			} );

			syncAllAriaStates();
			expect( playBtn.getAttribute( 'aria-pressed' ) ).toBe( 'false' );
			expect( muteBtn.getAttribute( 'aria-pressed' ) ).toBe( 'false' );

			dispatchCommand( video, '--toggle-muted' );
			expect( muteBtn.getAttribute( 'aria-pressed' ) ).toBe( 'true' );

			Object.defineProperty( video, 'paused', {
				value: false,
				configurable: true,
			} );
			video.dispatchEvent( new Event( 'play' ) );
			expect( playBtn.getAttribute( 'aria-pressed' ) ).toBe( 'true' );

			Object.defineProperty( video, 'paused', {
				value: true,
				configurable: true,
			} );
			video.dispatchEvent( new Event( 'emptied' ) );
			expect( playBtn.getAttribute( 'aria-pressed' ) ).toBe( 'false' );
		} );
	} );
} );
