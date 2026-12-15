import { v4 as uuidv4 } from 'uuid';

import { __ } from '@wordpress/i18n';
import { store as blocksStore } from '@wordpress/blocks';
import {
	InspectorControls,
	store as blockEditorStore,
	BlockTitle,
} from '@wordpress/block-editor';
import { Notice, PanelBody, SelectControl } from '@wordpress/components';
import { link } from '@wordpress/icons';
import { useSelect, useDispatch } from '@wordpress/data';

import type { BlockWithCommand } from './types';

const INNER_TARGET_BLOCKS = new Set( [
	'core/video',
	'core/audio',
	'core/image',
] );

// @ts-ignore
export function ButtonControls( { attributes, setAttributes } ) {
	const { updateBlockAttributes, __unstableMarkNextChangeAsNotPersistent } =
		useDispatch( blockEditorStore );
	const blockTypesWithCommands: Record<
		string,
		Record< string, { label: string; description: string } >
	> = useSelect( ( select ) => {
		return Object.fromEntries(
			// eslint-disable-next-line prettier/prettier
			(
				// @ts-ignore
				select( blocksStore ).getBlockTypes() as Array<
					BlockWithCommand< any >
				>
			 )
				.filter(
					( { supports } ) =>
						supports?.commands &&
						Object.keys( supports?.commands ).length > 0
				)
				.map( ( { name, supports } ) => [ name, supports.commands ] )
		);
	}, [] );

	const allClientIds = useSelect( ( select ) => {
		const { getClientIdsWithDescendants } = select( blockEditorStore );
		return getClientIdsWithDescendants();
	}, [] );

	const blocksWithCommands = useSelect(
		( select ) => {
			const { getBlock, getSettings } = select( blockEditorStore );
			const features = (
				getSettings() as {
					__experimentalFeatures?: {
						lightbox?: { enabled?: boolean };
						blocks?: {
							'core/image'?: {
								lightbox?: { enabled?: boolean };
							};
						};
					};
				}
			 ).__experimentalFeatures;
			const globalLightboxEnabled = Boolean(
				features?.blocks?.[ 'core/image' ]?.lightbox?.enabled ??
				features?.lightbox?.enabled
			);

			return allClientIds
				.map( ( clientId ) => getBlock( clientId ) )
				.filter( ( block ) => block !== null )
				.filter( ( { name } ) =>
					Object.hasOwn( blockTypesWithCommands, name )
				)
				.map( ( { name, clientId, attributes: blockAttributes } ) => {
					const blockLightbox = blockAttributes.lightbox as
						{ enabled?: boolean } | undefined;
					const lightboxEnabled =
						typeof blockLightbox?.enabled === 'boolean'
							? blockLightbox.enabled
							: globalLightboxEnabled;

					return {
						clientId,
						name,
						anchor: INNER_TARGET_BLOCKS.has( name )
							? undefined
							: ( blockAttributes.anchor as string | undefined ),
						commandId: blockAttributes.commandId as
							string | undefined,
						lightboxEnabled,
						popover: blockAttributes.popover as string | undefined,
						commands: blockTypesWithCommands[ name ],
					};
				} );
		},
		[ allClientIds, blockTypesWithCommands ]
	);

	const targetIdCounts = new Map< string, number >();
	for ( const block of blocksWithCommands ) {
		const effectiveId = block.commandId || block.anchor;
		if ( effectiveId ) {
			targetIdCounts.set(
				effectiveId,
				( targetIdCounts.get( effectiveId ) ?? 0 ) + 1
			);
		}
	}

	const matchingBlocks = attributes.commandFor
		? blocksWithCommands.filter(
				( { anchor, commandId } ) =>
					( commandId || anchor ) === attributes.commandFor
			)
		: [];

	const isAmbiguousTarget = matchingBlocks.length > 1;
	const controlledBlock = isAmbiguousTarget ? undefined : matchingBlocks[ 0 ];

	const selectableBlocks = blocksWithCommands.filter( ( block ) => {
		if ( block.clientId === controlledBlock?.clientId ) {
			return true;
		}
		if ( block.name === 'core/image' ) {
			return block.lightboxEnabled;
		}
		if ( block.name === 'core/group' ) {
			return block.popover === 'auto' || block.popover === 'manual';
		}
		return true;
	} );

	const isOrphanedTarget =
		Boolean( attributes.commandFor ) &&
		! controlledBlock &&
		! isAmbiguousTarget;

	return (
		<InspectorControls>
			<PanelBody
				initialOpen={ true }
				icon={ link }
				title={ __( 'Commands', 'block-invokers' ) }
			>
				{ isAmbiguousTarget && (
					<Notice status="warning" isDismissible={ false }>
						{ __(
							'Multiple blocks share the same HTML anchor. Give each target block a unique anchor or reselect the target block.',
							'block-invokers'
						) }
					</Notice>
				) }
				{ isOrphanedTarget && (
					<Notice status="warning" isDismissible={ false }>
						{ __(
							'The target block is no longer available. Select another block or choose None to clear.',
							'block-invokers'
						) }
					</Notice>
				) }
				{ controlledBlock?.name === 'core/image' &&
					! controlledBlock.lightboxEnabled && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'Enable "Expand on click" on the target image block for lightbox commands to work.',
								'block-invokers'
							) }
						</Notice>
					) }
				{ controlledBlock?.name === 'core/group' &&
					controlledBlock.popover !== 'auto' &&
					controlledBlock.popover !== 'manual' && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'Enable Popover on the target group block for popover commands to work.',
								'block-invokers'
							) }
						</Notice>
					) }
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Block', 'block-invokers' ) }
					options={ [
						{
							label: __( 'None', 'block-invokers' ),
							value: '',
						},
						...selectableBlocks.map( ( { clientId } ) => ( {
							label: (
								<BlockTitle clientId={ clientId } />
							 ) as unknown as string,
							value: clientId,
						} ) ),
					] }
					value={ controlledBlock?.clientId || '' }
					onChange={ ( value ) => {
						if ( '' === value ) {
							setAttributes( {
								commandFor: '',
								command: '',
								tagName: 'a',
							} );
							return;
						}

						const nextBlock = blocksWithCommands.find(
							( { clientId } ) => clientId === value
						);
						const uniqueAnchor =
							nextBlock?.anchor &&
							( targetIdCounts.get( nextBlock.anchor ) ?? 0 ) ===
								1
								? nextBlock.anchor
								: undefined;
						const existingId = nextBlock?.commandId || uniqueAnchor;
						const commandFor = existingId || uuidv4();
						const hasCommand = Boolean(
							attributes.command &&
							nextBlock?.commands &&
							Object.hasOwn(
								nextBlock.commands,
								attributes.command
							)
						);
						setAttributes( {
							commandFor,
							...( hasCommand
								? {}
								: { command: '', tagName: 'a' } ),
						} );

						if ( ! existingId ) {
							// This side effect should not create an undo level.
							void __unstableMarkNextChangeAsNotPersistent();
							void updateBlockAttributes( value, {
								commandId: commandFor,
							} );
						}
					} }
					help={ __(
						'Select the block to control',
						'block-invokers'
					) }
				/>
				{ controlledBlock && (
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Command', 'block-invokers' ) }
						options={ [
							{
								label: __( 'None', 'block-invokers' ),
								value: '',
							},
							...Object.entries( controlledBlock.commands ).map(
								( [ key, value ] ) => ( {
									label: value.label,
									value: key,
								} )
							),
						] }
						value={ attributes.command || '' }
						onChange={ ( value ) =>
							setAttributes( {
								command: value,
								tagName: value ? 'button' : 'a',
							} )
						}
						help={ __(
							'Select the command to perform on the block.',
							'block-invokers'
						) }
					/>
				) }
			</PanelBody>
		</InspectorControls>
	);
}
