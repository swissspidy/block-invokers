/**
 * WordPress dependencies
 */
import { test, expect } from '@wordpress/e2e-test-utils-playwright';

test.describe( 'Invoker commands', () => {
	test.beforeEach( async ( { admin } ) => {
		await admin.createNewPost();
	} );

	test( 'wires up a button to toggle a details block', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'core/details',
			attributes: { summary: 'More info' },
			innerBlocks: [
				{
					name: 'core/paragraph',
					attributes: { content: 'Hidden text' },
				},
			],
		} );

		await editor.insertBlock( {
			name: 'core/buttons',
			innerBlocks: [
				{
					name: 'core/button',
					attributes: { text: 'Toggle' },
				},
			],
		} );

		// Wire the button up to the details block via the Commands panel.
		await editor.canvas
			.getByRole( 'document', { name: 'Block: Button', exact: true } )
			.click();
		await editor.openDocumentSettingsSidebar();

		const commandsPanel = page.getByRole( 'button', {
			name: 'Commands',
			expanded: true,
		} );
		await expect( commandsPanel ).toBeVisible();

		// The details block is the only controllable block in the post, so it
		// is the first option after "None". Selecting by index rather than by
		// label since the label is the block title, which can vary.
		await page
			.getByRole( 'combobox', { name: 'Block', exact: true } )
			.selectOption( { index: 1 } );
		await page
			.getByRole( 'combobox', { name: 'Command', exact: true } )
			.selectOption( '--toggle' );

		// The button now holds the command attributes.
		const buttonBlock = ( await editor.getBlocks() ).find(
			( { name }: { name: string } ) => name === 'core/buttons'
		)?.innerBlocks?.[ 0 ];
		expect( buttonBlock?.attributes.command ).toBe( '--toggle' );
		expect( buttonBlock?.attributes.commandFor ).toEqual(
			expect.any( String )
		);

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );

		// The rendered markup wires the button to the details element.
		const details = page.locator( 'details.wp-block-details' );
		const button = page.getByRole( 'button', {
			name: 'Toggle',
			exact: true,
		} );
		await expect( button ).toHaveAttribute( 'command', '--toggle' );
		await expect( button ).toHaveAttribute(
			'commandfor',
			( await details.getAttribute( 'id' ) ) as string
		);

		// Clicking the button toggles the details block.
		await expect( details ).toHaveJSProperty( 'open', false );
		await button.click();
		await expect( details ).toHaveJSProperty( 'open', true );
		await expect(
			page.getByText( 'Hidden text', { exact: true } )
		).toBeVisible();
		await button.click();
		await expect( details ).toHaveJSProperty( 'open', false );
	} );

	test( 'shows no Command select until a block is chosen', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'core/buttons',
			innerBlocks: [
				{
					name: 'core/button',
					attributes: { text: 'Click me' },
				},
			],
		} );

		await editor.canvas
			.getByRole( 'document', { name: 'Block: Button', exact: true } )
			.click();
		await editor.openDocumentSettingsSidebar();

		await expect(
			page.getByRole( 'combobox', { name: 'Block', exact: true } )
		).toBeVisible();
		await expect(
			page.getByRole( 'combobox', { name: 'Command', exact: true } )
		).toBeHidden();
	} );

	test( 'wires up a button to toggle a popover group block natively', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'core/group',
			attributes: { popover: 'auto' },
			innerBlocks: [
				{
					name: 'core/paragraph',
					attributes: { content: 'Popover body' },
				},
			],
		} );

		await editor.insertBlock( {
			name: 'core/buttons',
			innerBlocks: [
				{
					name: 'core/button',
					attributes: { text: 'Open popover' },
				},
			],
		} );

		await editor.canvas
			.getByRole( 'document', { name: 'Block: Button', exact: true } )
			.click();
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'combobox', { name: 'Block', exact: true } )
			.selectOption( { index: 1 } );
		await page
			.getByRole( 'combobox', { name: 'Command', exact: true } )
			.selectOption( 'toggle-popover' );

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );

		const popover = page.locator( '.wp-block-group[popover="auto"]' );
		const button = page.getByRole( 'button', {
			name: 'Open popover',
			exact: true,
		} );

		await expect( button ).toHaveAttribute( 'command', 'toggle-popover' );
		await expect( button ).toHaveAttribute(
			'commandfor',
			( await popover.getAttribute( 'id' ) ) as string
		);
		await expect( popover ).toBeHidden();

		await button.click();
		await expect( popover ).toBeVisible();
		await expect(
			page.getByText( 'Popover body', { exact: true } )
		).toBeVisible();

		await button.click();
		await expect( popover ).toBeHidden();
	} );

	test( 'syncs --play-pause aria-pressed when a playing video is emptied via load()', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( {
			name: 'core/video',
			attributes: {
				src: 'about:blank',
				muted: true,
			},
		} );

		await editor.insertBlock( {
			name: 'core/buttons',
			innerBlocks: [
				{
					name: 'core/button',
					attributes: { text: 'Play/Pause' },
				},
			],
		} );

		await editor.canvas
			.getByRole( 'document', { name: 'Block: Button', exact: true } )
			.click();
		await editor.openDocumentSettingsSidebar();

		await page
			.getByRole( 'combobox', { name: 'Block', exact: true } )
			.selectOption( { index: 1 } );
		await page
			.getByRole( 'combobox', { name: 'Command', exact: true } )
			.selectOption( '--play-pause' );

		const postId = await editor.publishPost();
		await page.goto( `/?p=${ postId }` );

		const video = page.locator( 'figure.wp-block-video video' );
		const button = page.getByRole( 'button', {
			name: 'Play/Pause',
			exact: true,
		} );

		await expect( button ).toHaveAttribute( 'aria-pressed', 'false' );

		// Attach a live canvas stream so the browser genuinely plays the video.
		await video.evaluate( ( el: HTMLVideoElement ) => {
			const canvas = document.createElement( 'canvas' );
			canvas.width = 16;
			canvas.height = 16;
			const ctx = canvas.getContext( '2d' );
			ctx?.fillRect( 0, 0, 16, 16 );
			el.muted = true;
			el.srcObject = canvas.captureStream( 5 );
		} );

		await button.click();
		await expect( button ).toHaveAttribute( 'aria-pressed', 'true' );

		// Calling load() on a playing video pauses it and fires `emptied` (not `pause`).
		await video.evaluate( ( el: HTMLVideoElement ) => {
			el.srcObject = null;
			el.load();
		} );

		await expect( video ).toHaveJSProperty( 'paused', true );
		await expect( button ).toHaveAttribute( 'aria-pressed', 'false' );
	} );
} );
