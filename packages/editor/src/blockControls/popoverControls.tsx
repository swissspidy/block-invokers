import { __ } from '@wordpress/i18n';
import { InspectorControls } from '@wordpress/block-editor';
import { PanelBody, SelectControl } from '@wordpress/components';

// @ts-ignore
export function PopoverControls( { attributes, setAttributes } ) {
	return (
		<InspectorControls>
			<PanelBody
				initialOpen={ false }
				title={ __( 'Popover', 'block-invokers' ) }
			>
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Popover mode', 'block-invokers' ) }
					options={ [
						{
							label: __( 'None', 'block-invokers' ),
							value: '',
						},
						{
							label: __(
								'Auto (light dismiss)',
								'block-invokers'
							),
							value: 'auto',
						},
						{
							label: __( 'Manual', 'block-invokers' ),
							value: 'manual',
						},
					] }
					value={ attributes.popover || '' }
					onChange={ ( value ) =>
						setAttributes( { popover: value } )
					}
					help={ __(
						'Turn this group into a native HTML popover controllable by Button blocks.',
						'block-invokers'
					) }
				/>
			</PanelBody>
		</InspectorControls>
	);
}
