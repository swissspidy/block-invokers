import { useEffect } from '@wordpress/element';
import { createHigherOrderComponent } from '@wordpress/compose';
import { addFilter } from '@wordpress/hooks';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { useDispatch, useSelect } from '@wordpress/data';
import { v4 as uuidv4 } from 'uuid';

import { ButtonControls } from './buttonControls';
import { PopoverControls } from './popoverControls';

/**
 * Ensures duplicated blocks do not keep the same `commandId` as the original,
 * which would otherwise render duplicate HTML `id` attributes.
 *
 * @param props           Component props.
 * @param props.clientId  Block client ID.
 * @param props.commandId Block command ID.
 */
function UniqueCommandId( {
	clientId,
	commandId,
}: {
	clientId: string;
	commandId: string;
} ) {
	const { updateBlockAttributes, __unstableMarkNextChangeAsNotPersistent } =
		useDispatch( blockEditorStore );

	const isDuplicate = useSelect(
		( select ) => {
			const { getClientIdsWithDescendants, getBlockAttributes } =
				select( blockEditorStore );
			const matchingIds = getClientIdsWithDescendants().filter(
				( id: string ) =>
					getBlockAttributes( id )?.commandId === commandId
			);
			return matchingIds.length > 1 && matchingIds[ 0 ] !== clientId;
		},
		[ clientId, commandId ]
	);

	useEffect( () => {
		if ( isDuplicate ) {
			void __unstableMarkNextChangeAsNotPersistent();
			void updateBlockAttributes( clientId, { commandId: uuidv4() } );
		}
	}, [
		isDuplicate,
		clientId,
		__unstableMarkNextChangeAsNotPersistent,
		updateBlockAttributes,
	] );

	return null;
}

const addInvokerControls = createHigherOrderComponent(
	( BlockEdit ) => ( props ) => {
		const commandId = props.attributes?.commandId;

		if ( props.name === 'core/button' ) {
			return (
				<>
					<BlockEdit { ...props } />
					<ButtonControls { ...props } />
				</>
			);
		}

		if ( props.name === 'core/group' ) {
			return (
				<>
					<BlockEdit { ...props } />
					<PopoverControls { ...props } />
					{ commandId && (
						<UniqueCommandId
							clientId={ props.clientId }
							commandId={ commandId }
						/>
					) }
				</>
			);
		}

		if ( commandId ) {
			return (
				<>
					<BlockEdit { ...props } />
					<UniqueCommandId
						clientId={ props.clientId }
						commandId={ commandId }
					/>
				</>
			);
		}

		return <BlockEdit { ...props } />;
	},
	'withInvokerControls'
);

addFilter(
	'editor.BlockEdit',
	'block-invokers/add-invoker-controls',
	addInvokerControls
);
