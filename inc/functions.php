<?php
/**
 * Collection of functions.
 *
 * @package BlockInvokers
 */

declare(strict_types = 1);

namespace BlockInvokers;

use WP_Block_Type_Registry;
use WP_HTML_Tag_Processor;

/**
 * Filters block metadata to add command information.
 *
 * @param array $metadata Block metadata.
 * @return array Filtered block metadata.
 */
function add_commands_to_block_metadata( array $metadata ): array {
	switch ( $metadata['name'] ) {
		case 'core/button':
			$metadata['attributes']['command']    = [
				'type' => 'string',
			];
			$metadata['attributes']['commandFor'] = [
				'type' => 'string',
			];
			break;

		case 'core/group':
			/*
			 * Popover commands are built into the HTML spec and require no
			 * custom JavaScript in supporting browsers.
			 */
			$metadata['supports']['commands']    = [
				'toggle-popover' => [
					'label'       => __( 'Toggle Popover', 'block-invokers' ),
					'description' => __( 'If the popover is open, hide it, otherwise show it.', 'block-invokers' ),
				],
				'show-popover'   => [
					'label'       => __( 'Show Popover', 'block-invokers' ),
					'description' => __( 'If the popover is hidden, show it.', 'block-invokers' ),
				],
				'hide-popover'   => [
					'label'       => __( 'Hide Popover', 'block-invokers' ),
					'description' => __( 'If the popover is showing, hide it.', 'block-invokers' ),
				],
			];
			$metadata['attributes']['popover']   = [
				'type' => 'string',
			];
			$metadata['attributes']['commandId'] = [
				'type' => 'string',
			];
			break;

		case 'core/details':
			/*
			 * The `toggle`, `open`, and `close` commands for `<details>` are still
			 * an Open UI proposal, so custom (`--`-prefixed) commands are used
			 * until they are part of the HTML spec and supported by browsers.
			 * See https://open-ui.org/components/future-invokers.explainer/.
			 */
			$metadata['supports']['commands']    = [
				'--toggle' => [
					'label'       => __( 'Toggle', 'block-invokers' ),
					'description' => __( 'If the <details> is open, then close it, otherwise open it.', 'block-invokers' ),
				],
				'--open'   => [
					'label'       => __( 'Open', 'block-invokers' ),
					'description' => __( 'If the <details> is not open, then open it.', 'block-invokers' ),
				],
				'--close'  => [
					'label'       => __( 'Close', 'block-invokers' ),
					'description' => __( 'If the <details> is open, then close it.', 'block-invokers' ),
				],
			];
			$metadata['attributes']['commandId'] = [
				'type' => 'string',
			];
			break;

		case 'core/video':
			/*
			 * The media commands for `<video>` are still an Open UI proposal,
			 * so custom (`--`-prefixed) commands are used until they are part
			 * of the HTML spec and supported by browsers.
			 * See https://open-ui.org/components/future-invokers.explainer/.
			 */
			$metadata['supports']['commands']    = [
				'--play-pause'   => [
					'label'       => __( 'Play/Pause', 'block-invokers' ),
					'description' => __( 'If the video is not playing, plays the video. Otherwise pauses it.', 'block-invokers' ),
				],
				'--play'         => [
					'label'       => __( 'Play', 'block-invokers' ),
					'description' => __( 'If the video is not playing, play the video.', 'block-invokers' ),
				],
				'--pause'        => [
					'label'       => __( 'Pause', 'block-invokers' ),
					'description' => __( 'If the video is playing, pause the video.', 'block-invokers' ),
				],
				'--toggle-muted' => [
					'label'       => __( 'Toggle Muted', 'block-invokers' ),
					'description' => __( 'If the video is muted, it unmutes the video, otherwise it mutes it.', 'block-invokers' ),
				],
			];
			$metadata['attributes']['commandId'] = [
				'type' => 'string',
			];
			break;

		case 'core/audio':
			/*
			 * The media commands for `<audio>` are still an Open UI proposal,
			 * so custom (`--`-prefixed) commands are used until they are part
			 * of the HTML spec and supported by browsers.
			 * See https://open-ui.org/components/future-invokers.explainer/.
			 */
			$metadata['supports']['commands']    = [
				'--play-pause'   => [
					'label'       => __( 'Play/Pause', 'block-invokers' ),
					'description' => __( 'If the audio is not playing, plays the audio. Otherwise pauses it.', 'block-invokers' ),
				],
				'--play'         => [
					'label'       => __( 'Play', 'block-invokers' ),
					'description' => __( 'If the audio is not playing, play the audio.', 'block-invokers' ),
				],
				'--pause'        => [
					'label'       => __( 'Pause', 'block-invokers' ),
					'description' => __( 'If the audio is playing, pause the audio.', 'block-invokers' ),
				],
				'--toggle-muted' => [
					'label'       => __( 'Toggle Muted', 'block-invokers' ),
					'description' => __( 'If the audio is muted, it unmutes the audio, otherwise it mutes it.', 'block-invokers' ),
				],
			];
			$metadata['attributes']['commandId'] = [
				'type' => 'string',
			];
			break;

		case 'core/image':
			$metadata['supports']['commands']    = [
				'--show-lightbox' => [
					'label'       => __( 'Show Lightbox', 'block-invokers' ),
					'description' => __( 'If the lightbox is not visible, show the lightbox', 'block-invokers' ),
				],
				'--hide-lightbox' => [
					'label'       => __( 'Hide Lightbox', 'block-invokers' ),
					'description' => __( 'If the lightbox is visible, hide the lightbox.', 'block-invokers' ),
				],
			];
			$metadata['attributes']['commandId'] = [
				'type' => 'string',
			];
			break;
	}

	return $metadata;
}

add_filter( 'block_type_metadata', __NAMESPACE__ . '\add_commands_to_block_metadata' );

/**
 * Checks whether a commands map contains any custom (`--`-prefixed) commands.
 *
 * @param array<string, mixed> $commands Supported commands keyed by command name.
 * @return bool Whether at least one custom command is present.
 */
function has_custom_commands( array $commands ): bool {
	foreach ( array_keys( $commands ) as $command ) {
		if ( str_starts_with( (string) $command, '--' ) ) {
			return true;
		}
	}

	return false;
}

/**
 * Schedules the conditional polyfill loader to be printed in the footer.
 */
function enqueue_polyfill_loader(): void {
	if ( ! has_action( 'wp_footer', __NAMESPACE__ . '\print_polyfill_loader' ) ) {
		add_action( 'wp_footer', __NAMESPACE__ . '\print_polyfill_loader' );
	}
}

/**
 * Prints a small feature-detection script that loads `invokers-polyfill`
 * only in browsers without native Invoker Commands API support.
 */
function print_polyfill_loader(): void {
	$scripts = wp_scripts();

	if ( ! isset( $scripts->registered['block-invokers-polyfill'] ) ) {
		return;
	}

	$dependency = $scripts->registered['block-invokers-polyfill'];
	$src        = $dependency->src;

	if ( ! is_string( $src ) || '' === $src ) {
		return;
	}

	if ( is_string( $dependency->ver ) && '' !== $dependency->ver ) {
		$src = add_query_arg( 'ver', $dependency->ver, $src );
	}

	$loader = sprintf(
		"if('HTMLButtonElement'in window&&!('commandForElement'in HTMLButtonElement.prototype)){var s=document.createElement('script');s.src=%s;s.async=true;document.head.appendChild(s);}",
		wp_json_encode( $src )
	);

	wp_print_inline_script_tag( $loader );
}

/**
 * Filters rendered block markup to add necessary attributes for invokers.
 *
 * @param string $block_content Rendered block markup.
 * @param array  $block Block metadata.
 * @return string Filtered block markup.
 */
function add_command_attributes( $block_content, $block ) {
	$block_name = $block['blockName'] ?? '';

	if ( 'core/button' === $block_name && isset( $block['attrs']['commandFor'], $block['attrs']['command'] ) && '' !== $block['attrs']['commandFor'] && '' !== $block['attrs']['command'] ) {
		$processor = new WP_HTML_Tag_Processor( $block_content );

		if ( $processor->next_tag( 'button' ) ) {
			if ( null === $processor->get_attribute( 'type' ) ) {
				$processor->set_attribute( 'type', 'button' );
			}

			$command = $block['attrs']['command'];

			$processor->set_attribute( 'commandfor', $block['attrs']['commandFor'] );
			$processor->set_attribute( 'command', $command );

			if ( str_starts_with( $command, '--' ) ) {
				if ( null === $processor->get_attribute( 'aria-controls' ) ) {
					$processor->set_attribute( 'aria-controls', $block['attrs']['commandFor'] );
				}

				if ( '--show-lightbox' === $command && null === $processor->get_attribute( 'aria-haspopup' ) ) {
					$processor->set_attribute( 'aria-haspopup', 'dialog' );
				}
			}

			enqueue_polyfill_loader();
		}

		return $processor->get_updated_html();
	}

	$has_popover    = 'core/group' === $block_name && isset( $block['attrs']['popover'] ) && in_array( $block['attrs']['popover'], [ 'auto', 'manual' ], true );
	$has_command_id = isset( $block['attrs']['commandId'] ) && '' !== $block['attrs']['commandId'];

	if ( ! $has_popover && ! $has_command_id ) {
		return $block_content;
	}

	$processor = new WP_HTML_Tag_Processor( $block_content );

	if ( $has_popover && $processor->next_tag() ) {
		$processor->set_attribute( 'popover', $block['attrs']['popover'] );

		if ( $has_command_id && null === $processor->get_attribute( 'id' ) ) {
			$processor->set_attribute( 'id', $block['attrs']['commandId'] );
		}

		return $processor->get_updated_html();
	}

	if ( $has_command_id ) {
		$core_target_tags = [
			'core/video'   => 'video',
			'core/audio'   => 'audio',
			'core/details' => 'details',
			'core/image'   => 'img',
		];

		if ( isset( $core_target_tags[ $block_name ] ) ) {
			if ( $processor->next_tag( $core_target_tags[ $block_name ] ) ) {
				if ( null === $processor->get_attribute( 'id' ) ) {
					$processor->set_attribute( 'id', $block['attrs']['commandId'] );
				}

				wp_enqueue_script( 'block-invokers-view' );
			}

			return $processor->get_updated_html();
		}

		$block_type = WP_Block_Type_Registry::get_instance()->get_registered( $block_name );
		$commands   = $block_type->supports['commands'] ?? [];

		if ( is_array( $commands ) && [] !== $commands && $processor->next_tag() ) {
			if ( null === $processor->get_attribute( 'id' ) ) {
				$processor->set_attribute( 'id', $block['attrs']['commandId'] );
			}

			if ( has_custom_commands( $commands ) ) {
				wp_enqueue_script( 'block-invokers-view' );
			}

			return $processor->get_updated_html();
		}
	}

	return $block_content;
}

add_filter( 'render_block', __NAMESPACE__ . '\add_command_attributes', 10, 2 );

/**
 * Enqueues scripts for the block editor.
 */
function enqueue_block_editor_assets(): void {
	$asset_file = dirname( __DIR__ ) . '/build/editor.asset.php';
	$asset      = is_readable( $asset_file ) ? require $asset_file : [];

	$asset['dependencies'] = $asset['dependencies'] ?? [];
	$asset['version']      = $asset['version'] ?? '';

	wp_enqueue_script(
		'block-invokers-editor',
		plugins_url( 'build/editor.js', __DIR__ ),
		$asset['dependencies'],
		$asset['version'],
		array(
			'strategy' => 'defer',
		)
	);

	wp_set_script_translations( 'block-invokers-editor', 'block-invokers' );

	wp_enqueue_style(
		'block-invokers-editor',
		plugins_url( 'build/style-editor.css', __DIR__ ),
		array( 'wp-components' ),
		$asset['version']
	);

	wp_style_add_data( 'block-invokers-editor', 'rtl', 'replace' );
}

add_action( 'enqueue_block_editor_assets', __NAMESPACE__ . '\enqueue_block_editor_assets' );

/**
 * Registers assets for the frontend.
 */
function register_frontend_assets() {
	$asset_file = dirname( __DIR__ ) . '/build/polyfill.asset.php';
	$asset      = is_readable( $asset_file ) ? require $asset_file : [];

	$asset['dependencies'] = $asset['dependencies'] ?? [];
	$asset['version']      = $asset['version'] ?? '';

	wp_register_script(
		'block-invokers-polyfill',
		plugins_url( 'build/polyfill.js', __DIR__ ),
		$asset['dependencies'],
		$asset['version'],
		array(
			'strategy' => 'async',
		)
	);

	$view_asset_file = dirname( __DIR__ ) . '/build/view.asset.php';
	$view_asset      = is_readable( $view_asset_file ) ? require $view_asset_file : [];

	$view_asset['dependencies'] = $view_asset['dependencies'] ?? [];
	$view_asset['version']      = $view_asset['version'] ?? '';

	/*
	 * Implements the custom commands for `<details>`, `<video>`, `<audio>`,
	 * and image elements by listening to `command` events, which are dispatched either
	 * natively (custom commands are part of the Invoker Commands API) or by
	 * the polyfill in browsers without support.
	 */
	wp_register_script(
		'block-invokers-view',
		plugins_url( 'build/view.js', __DIR__ ),
		$view_asset['dependencies'],
		$view_asset['version'],
		array(
			'strategy' => 'defer',
		)
	);
}

add_action( 'init', __NAMESPACE__ . '\register_frontend_assets', PHP_INT_MAX );
