<?php
/**
 * What the pictures of Gaffr need, on a throwaway site. A must-use plugin, loaded by scripts/pictures.mjs.
 *
 * /?look=slug&theme=slug prints one of the posts below without the template around it.
 */

if ( isset( $_GET['theme'] ) ) {
	$gaffr_site_themes = array(
		'ipsum'            => 'ipsum',
		'twentytwentyfive' => 'twentytwentyfive',
		'matchday'         => 'twentytwentyfive',
	);
	$gaffr_site_theme  = sanitize_key( $_GET['theme'] );
	add_filter( 'pre_option_stylesheet', fn() => $gaffr_site_theme );
	add_filter( 'pre_option_template', fn() => $gaffr_site_themes[ $gaffr_site_theme ] );
}

add_action(
	'template_redirect',
	function () {
		if ( empty( $_GET['look'] ) ) {
			return;
		}
		$post = get_page_by_path( sanitize_key( $_GET['look'] ), OBJECT, 'post' );
		query_posts( array( 'p' => $post->ID ) );
		the_post();
		$content = apply_filters( 'the_content', get_the_content() );
		add_filter( 'show_admin_bar', '__return_false' );
		echo '<!doctype html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
		wp_head();
		echo '</head><body class="' . esc_attr( implode( ' ', get_body_class() ) ) . '"><div class="wp-site-blocks"><main class="look is-layout-flow">' . $content . '</main></div>';
		wp_footer();
		echo '<style>.look{box-sizing:border-box;margin:0!important;padding:var(--look,12px)}.look>*{max-width:none!important}</style></body></html>';
		exit;
	}
);

/**
 * Creates the posts. Called once by the blueprint.
 */
function gaffr_site_seed() {
	$data  = json_decode( file_get_contents( WP_CONTENT_DIR . '/examples/live-match.json' ), true );
	$block = fn( $name, $attributes ) => '<!-- wp:gaffr/' . $name . ' ' . wp_json_encode( $attributes, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . ' /-->' . "\n\n";
	$board = $block(
		'scoreboard',
		array(
			'homeName'    => 'Lakemont Athletic',
			'awayName'    => 'Port Ellery',
			'competition' => 'Seaboard League, matchday 18',
			'venue'       => 'Mill Reach, Lakemont',
		)
	);
	$names = array(
		'Lakemont Athletic' => '1 Strudwen, 2 Abvell, 4 Kerrowby, 5 Molina-Tate, 3 Whitsorrow, 7 Fenwold, 8 Galmorrow, 6 Osei-Hart, 11 Prindow, 9 Harvold, 10 Delacorn',
		'Port Ellery'       => '1 Wexley, 2 Osterman, 5 Quelm, 6 Dembinski, 3 Lorvey, 8 Ahldane, 4 Castorley, 7 Morvy, 10 Venn, 11 Ito-Reyes, 9 Brandvold',
	);
	$teams = '';
	foreach ( $names as $team => $players ) {
		$teams .= $block(
			'lineup',
			array(
				'teamName'  => $team,
				'formation' => 'Port Ellery' === $team ? '4-2-3-1' : '4-4-2',
				'players'   => array_map( fn( $player ) => array_combine( array( 'number', 'name' ), explode( ' ', $player, 2 ) ), explode( ', ', $players ) ),
			)
		);
	}
	$intro = "<!-- wp:paragraph -->\n<p>First against second. The champions can go six points clear. Follow it here.</p>\n<!-- /wp:paragraph -->\n\n";
	foreach ( array(
		'live-goal'     => 14,
		'live-score'    => 14,
		'live-typed'    => 14,
		'live-deleted'  => 14,
		'live-conflict' => 14,
		'look-live'     => 99,
	) as $slug => $count ) {
		$live = 'live-blog-' . $slug;
		$id   = wp_insert_post(
			array(
				'post_title'   => 'Live: Lakemont Athletic v Port Ellery',
				'post_name'    => $slug,
				'post_status'  => 'publish',
				'post_author'  => 1,
				'post_content' => wp_slash( $board . ( 'look-live' === $slug ? $intro : '' ) . $block( 'liveblog', array( 'liveblogId' => $live ) ) . ( 'look-live' === $slug ? '' : $block( 'timeline', array( 'align' => 'wide' ) ) . $teams ) ),
			)
		);
		$entries = array_slice( $data['entries'], 0, $count );
		$late    = end( $entries )['ago'] - 1;
		foreach ( $entries as $entry ) {
			$entry['date'] = time() - ( $entry['ago'] - $late ) * MINUTE_IN_SECONDS;
			unset( $entry['ago'] );
			gaffr_save_entry( $id, $live, $entry );
		}
		gaffr_update_state( $id, $live, array( 'status' => 'live' ) );
	}

	$table   = file_get_contents( WP_CONTENT_DIR . '/examples/standings.html' );
	$typed   = file_get_contents( WP_CONTENT_DIR . '/examples/scoreboard.html' );
	$section = fn( $colors ) => '<!-- wp:group {"style":{"color":' . wp_json_encode( $colors ) . ',"spacing":{"padding":{"top":"1.25rem","right":"1.25rem","bottom":"1.25rem","left":"1.25rem"}}}} --><div class="wp-block-group has-text-color has-background" style="color:' . $colors['text'] . ';background-color:' . $colors['background'] . ';padding:1.25rem">' . $typed . str_replace( array( '"showForm":true,', '"showUpdated":true,' ), '', $table ) . '</div><!-- /wp:group -->';
	foreach ( array(
		'look-table'    => $table,
		'look-sections' => $section( array( 'text' => '#111111', 'background' => '#ffffff' ) ) . $section( array( 'text' => '#ffffff', 'background' => '#111111' ) ) . $section( array( 'text' => '#111111', 'background' => '#ffe94d' ) ),
	) as $slug => $content ) {
		wp_insert_post(
			array(
				'post_title'   => $slug,
				'post_name'    => $slug,
				'post_status'  => 'publish',
				'post_author'  => 1,
				'post_content' => wp_slash( $content ),
			)
		);
	}
}
