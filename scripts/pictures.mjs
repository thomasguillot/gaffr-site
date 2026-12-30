// Takes the pictures of the documentation, with the products in sources/. They have the names of those in Gaffr's docs/images/, and the
// site shows them in place of those.
// Needs a browser once: npx playwright-core install chromium. A name or two limits it, such as "standings live-blog-goal".
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { root } from 'documentation-site/config';
import { folderOf } from 'documentation-site/files';
import { api, close, editor, finish, open, origin, sharp, show, visit } from 'documentation-site/playground';

const only = process.argv.slice( 2 );
const out = join( root, 'images' );
const failed = [];
mkdirSync( out, { recursive: true } );

// The child theme of the tutorial, as the page tells you to write it.
const matchday = mkdtempSync( join( tmpdir(), 'matchday-' ) );
process.on( 'exit', () => rmSync( matchday, { recursive: true, force: true } ) );
const tutorial = readFileSync( join( folderOf( 'gaffr' ), 'docs/theming.md' ), 'utf8' );
writeFileSync( join( matchday, 'style.css' ), tutorial.match( /```css\n([\s\S]*?)```/ )[ 1 ] );
writeFileSync( join( matchday, 'theme.json' ), tutorial.match( /```json\n([\s\S]*?)```/ )[ 1 ] );

const sports = [ 'racing', 'rugby' ];
await open( [
	...[ 'twentytwentyfive', 'ipsum' ].map( ( slug ) => ( { step: 'installTheme', themeData: { resource: 'wordpress.org/themes', slug }, options: { activate: slug === 'ipsum' } } ) ),
	{ step: 'activatePlugin', pluginPath: 'gaffr/gaffr.php' },
	{ step: 'runPHP', code: '<?php require "/wordpress/wp-load.php"; update_option( "timezone_string", "America/New_York" );' },
	// It turns off every other plugin.
	{ step: 'wp-cli', command: 'wp eval-file /wordpress/wp-content/plugins/gaffr/demo/seed.php' },
	...sports.map( ( sport ) => ( { step: 'activatePlugin', pluginPath: `gaffr-${ sport }/gaffr-${ sport }.php` } ) ),
	{ step: 'runPHP', code: '<?php require "/wordpress/wp-load.php"; wp_set_current_user( 1 ); gaffr_site_seed();' },
	...sports.map( ( sport ) => ( { step: 'wp-cli', command: `wp eval-file /wordpress/wp-content/plugins/gaffr-${ sport }/demo/seed.php` } ) ),
], [
	[ folderOf( 'gaffr' ), 'plugins/gaffr' ],
	...sports.map( ( sport ) => [ join( folderOf( 'extensions' ), sport ), 'plugins/gaffr-' + sport ] ),
	[ matchday, 'themes/matchday' ],
	[ join( root, 'examples' ), 'examples' ],
	[ join( root, 'scripts/site.php' ), 'mu-plugins/site.php' ],
] );

async function picture( name, task ) {
	if ( only.length && ! only.some( ( word ) => name.startsWith( word ) ) ) {
		return;
	}
	try {
		await task( join( out, name + '.png' ) );
		console.log( name );
	} catch ( error ) {
		failed.push( name );
		console.error( name + ': ' + String( error ).split( '\n' ).slice( 0, 4 ).join( ' ' ) );
	}
}

/** Blocks of an extension from its demo, below each other. They come first, while the race in the demo is on. */
const stack = async ( path, blocks ) => {
	const parts = [];
	for ( const [ slug, selector ] of blocks ) {
		parts.push( await visit( 1280, 900, 2, async ( page ) => {
			await page.goto( `${ origin }/?look=${ slug }&theme=ipsum` );
			await page.addStyleTag( { content: '#wpadminbar{display:none!important}html{margin-top:0!important}.look{--look:24px;margin-inline:auto!important;width:800px!important}.gaffr-timeline__event:nth-child(n+6),.gaffr-liveblog__key-events,.gaffr-liveblog__more-wrap,.gaffr-liveblog__entry:nth-child(n+5){display:none!important}' } );
			await page.waitForTimeout( 500 );
			const box = await page.locator( selector ).first().boundingBox();
			const { x } = await page.locator( '.look' ).boundingBox();
			return page.screenshot( { fullPage: true, clip: { x, y: Math.max( 0, box.y - 24 ), width: 800, height: box.height + 48 } } );
		} ) );
	}
	const sizes = await Promise.all( parts.map( ( item ) => sharp( item ).metadata() ) );
	let top = 0;
	const placed = parts.map( ( input, index ) => {
		const part = { input, left: 0, top };
		top += sizes[ index ].height;
		return part;
	} );
	await sharp( { create: { width: 1600, height: top, channels: 3, background: '#fcfcfc' } } ).composite( placed ).png( { compressionLevel: 9 } ).toFile( path );
};
await picture( 'rugby', ( path ) => stack( path, [ [ 'brackenholt-saltmarrow', '.wp-block-gaffr-scoreboard' ], [ 'brackenholt-saltmarrow', '.wp-block-gaffr-timeline' ], [ 'seven-tides-table', '.wp-block-gaffr-standings' ] ] ) );
await picture( 'racing', ( path ) => stack( path, [ [ 'racing-circuit', '.wp-block-gaffr-racing-results' ], [ 'racing-circuit', '.wp-block-gaffr-liveblog' ], [ 'racing-championship', '.wp-block-gaffr-standings' ] ] ) );

/** Pictures of what readers see. */
const look = ( slug, theme, width, { height = 2000, style = '' } = {} ) => visit( width, 900, 2, async ( page ) => {
	await page.goto( `${ origin }/?look=${ slug }&theme=${ theme }` );
	await page.addStyleTag( { content: '#wpadminbar{display:none!important}html{margin-top:0!important}' + style } );
	await page.evaluate( () => document.fonts.ready );
	await page.waitForTimeout( 500 );
	const last = await page.locator( '.look > *' ).last().boundingBox();
	return page.screenshot( { fullPage: true, clip: { x: 0, y: 0, width, height: Math.min( height, Math.ceil( last.y + last.height + parseInt( style.match( /--look:(\d+)/ )[ 1 ] ) ) ) } } );
} );
const join2 = async ( path, pictures, { gap = 0, background = '#ffffff' } = {} ) => {
	const sizes = await Promise.all( pictures.map( ( item ) => sharp( item ).metadata() ) );
	const height = Math.max( ...sizes.map( ( size ) => size.height ) );
	let left = 0;
	const parts = pictures.map( ( input, index ) => {
		const part = { input, left, top: 0 };
		left += sizes[ index ].width + gap;
		return part;
	} );
	await sharp( { create: { width: left - gap, height, channels: 3, background } } ).composite( parts ).png( { compressionLevel: 9 } ).toFile( path );
};
await picture( 'before-after', async ( path ) => join2( path, [ await look( 'look-live', 'twentytwentyfive', 500, { height: 900, style: '.look{--look:16px}' } ), await look( 'look-live', 'matchday', 500, { height: 900, style: '.look{--look:16px}' } ) ] ) );
await picture( 'sections', async ( path ) => sharp( await look( 'look-sections', 'twentytwentyfive', 1240, { style: '.look{--look:0;display:grid;grid-template-columns:repeat(3,1fr)}.look>*{margin:0!important}' } ) ).toFile( path ) );
await picture( 'standings-phone', async ( path ) => join2( path, [ await look( 'look-table', 'ipsum', 358, { style: '.look{--look:20px}' } ), await look( 'look-table', 'ipsum', 685, { style: '.look{--look:20px}' } ) ], { background: '#fcfcfc' } ) );

/** A page of the demo of Gaffr, as a visitor sees it. */
const read = ( slug, width, height, task ) => visit( width, height, 2, async ( page, context ) => {
	await context.clearCookies();
	await context.addCookies( [ { name: 'playground_auto_login_already_happened', value: '1', url: origin } ] );
	// The site signs in every request that comes without its cookie, and the blocks ask for news without cookies.
	await page.route( '**/wp-json/gaffr/**', async ( route ) => {
		const answer = await fetch( route.request().url(), { headers: { cookie: 'playground_auto_login_already_happened=1' } } );
		await route.fulfill( { status: answer.status, contentType: 'application/json', body: await answer.text() } );
	} );
	await show( page, `/${ slug }/` );
	return task( page );
} );
/** A block and 24 pixels around it. */
const around = async ( page, path, block ) => {
	// Ipsum has a search button that floats above the page.
	await page.evaluate( () => {
		for ( const item of document.querySelectorAll( 'body *' ) ) {
			if ( [ 'fixed', 'sticky' ].includes( getComputedStyle( item ).position ) ) {
				item.style.display = 'none';
			}
		}
	} );
	const { x, y, width, height } = await block.boundingBox();
	const left = Math.max( 0, x - 24 );
	await page.screenshot( { path, fullPage: true, clip: { x: left, y: y - 24, width: Math.min( page.viewportSize().width - left, width + 48 ), height: height + 48 } } );
};
const soccer = 'lakemont-athletic-port-ellery-live';
const inTabs = 'saltmarsh-quarry-town-live';
await picture( 'live-scores-1', ( path ) => read( soccer, 390, 844, ( page ) => around( page, path, page.locator( '.wp-block-gaffr-live-scores' ) ) ) );
await picture( 'standings-1', ( path ) => read( 'table', 1280, 900, ( page ) => around( page, path, page.locator( '.wp-block-gaffr-standings' ).first() ) ) );

/** Tools for the editor of one post. */
async function write( path, task, height = 900 ) {
	await visit( 1280, height, 2, async ( page ) => {
		await editor( page, path );
		await page.evaluate( () => window.wp.data.dispatch( 'core/interface' ).disableComplementaryArea( 'core' ) );
		await page.waitForTimeout( 800 );
		const canvas = () => page.frames().find( ( frame ) => frame.name() === 'editor-canvas' ) ?? page.mainFrame();
		const block = ( name ) => canvas().locator( '.wp-block-gaffr-' + name );
		const pause = ( time = 500 ) => page.waitForTimeout( time );
		const wake = async () => {
			await page.mouse.move( 100, 300 );
			await page.mouse.move( 120, 340 );
			await pause();
		};
		const kit = {
			page, canvas, block, pause, wake,
			type: ( text ) => page.keyboard.type( text, { delay: 15 } ),
			select: ( name ) => page.evaluate( ( type ) => {
				const store = window.wp.data.select( 'core/block-editor' );
				window.wp.data.dispatch( 'core/block-editor' ).selectBlock( store.getClientIdsWithDescendants().find( ( id ) => store.getBlockName( id ) === type ) );
			}, 'gaffr/' + name ),
			insert: async ( name, attributes = {}, inner = [] ) => {
				await page.evaluate( ( [ type, values, children ] ) => {
					const { createBlock } = window.wp.blocks;
					const { dispatch, select } = window.wp.data;
					const made = createBlock( type, values, children.map( ( [ child, own ] ) => createBlock( child, own ) ) );
					dispatch( 'core/block-editor' ).insertBlock( made );
					dispatch( 'core/block-editor' ).selectBlock( made.clientId );
					return select( 'core/block-editor' ).getBlockCount();
				}, [ 'gaffr/' + name, attributes, inner ] );
				await pause( 1200 );
			},
			tool: async ( name ) => {
				await wake();
				await page.locator( '.block-editor-block-toolbar' ).getByRole( 'button', { name } ).first().click();
				await pause();
			},
			paste: async ( text ) => {
				await canvas().evaluate( ( value ) => {
					const data = new DataTransfer();
					data.setData( 'text/plain', value );
					document.activeElement.dispatchEvent( new ClipboardEvent( 'paste', { clipboardData: data, bubbles: true, cancelable: true } ) );
				}, text );
				await pause( 900 );
			},
			bare: ( isBare ) => page.addStyleTag( { content: `.block-editor-block-popover{visibility:${ isBare ? 'hidden' : 'visible' }!important}` } ),
			/** A picture of a block with what floats around it, at least 800 pixels wide. */
			shoot: async ( file, name, { floats = true, height = 850 } = {} ) => {
				await canvas().evaluate( () => {
					document.head.append( Object.assign( document.createElement( 'style' ), { textContent: '.editor-visual-editor__post-title-wrapper,.wp-block-post-title{visibility:hidden}' } ) );
				} );
				await page.addStyleTag( { content: '.components-snackbar-list{display:none!important}' } );
				await pause( 300 );
				const box = await block( name ).first().boundingBox();
				const boxes = [ { x: box.x, y: box.y, right: box.x + box.width, bottom: box.y + box.height } ];
				if ( floats ) {
					boxes.push( ...await page.evaluate( () => [ ...document.querySelectorAll( '.components-popover__content, .block-editor-block-toolbar' ) ].map( ( item ) => item.getBoundingClientRect() ).filter( ( { width, y } ) => width && y > 62 ).map( ( { x, y, right, bottom } ) => ( { x, y, right, bottom } ) ) ) );
				}
				const edge = 24;
				const y = Math.max( 66, Math.min( ...boxes.map( ( item ) => item.y ) ) - edge );
				const x = Math.max( 0, Math.min( 240, ...boxes.map( ( item ) => item.x - edge ) ) );
				const right = Math.min( 1280, Math.max( 1040, ...boxes.map( ( item ) => item.right + edge ) ) );
				const bottom = Math.min( height, Math.max( ...boxes.map( ( item ) => item.bottom ) ) + edge );
				await page.screenshot( { path: file, clip: { x, y, width: right - x, height: bottom - y } } );
			},
		};
		await task( kit );
	} );
}

const newPost = '/wp-admin/post-new.php';
const team = 'Team\tP\tW\tD\tL\tF\tA\tPts\nPort Ellery\t17\t11\t4\t2\t36\t18\t37\nLakemont Athletic\t17\t10\t4\t3\t30\t15\t34\nFort Adeline\t17\t10\t2\t5\t31\t20\t32\nBell River\t17\t7\t5\t5\t24\t18\t26';
const fill = async ( { block, type }, name, values ) => {
	for ( const [ label, text, index = 0 ] of values ) {
		await block( name ).getByRole( 'textbox', { name: label } ).nth( index ).click();
		await type( text );
	}
};

for ( const [ file, name ] of [ [ 'scoreboard-new', 'scoreboard' ], [ 'live-blog-new', 'liveblog' ], [ 'lineup-new', 'lineup' ], [ 'standings-new', 'standings' ] ] ) {
	await picture( file, ( path ) => write( newPost, async ( { canvas, insert, wake, shoot } ) => {
		await insert( name );
		await canvas().evaluate( () => document.activeElement.blur() );
		await wake();
		await shoot( path, name );
	} ) );
}
await picture( 'timeline-new', ( path ) => write( newPost, async ( { insert, page, tool, shoot } ) => {
	await insert( 'timeline', { homeName: 'Port Ellery', awayName: 'Fort Adeline' }, [
		[ 'gaffr/timeline-event', { minute: "12'", kind: 'goal', side: 'home', text: 'Brandvold, 1–0' } ],
		[ 'gaffr/timeline-event', { minute: "31'", kind: 'goal', side: 'away', text: 'Ruiz-Hale, 1–1' } ],
		[ 'gaffr/timeline-event', { minute: "54'", side: 'home', text: 'Venn, 2–1' } ],
	] );
	await page.evaluate( () => {
		const store = window.wp.data.select( 'core/block-editor' );
		window.wp.data.dispatch( 'core/block-editor' ).selectBlock( store.getClientIdsWithDescendants().filter( ( id ) => store.getBlockName( id ) === 'gaffr/timeline-event' ).at( -1 ) );
	} );
	await tool( 'Change type' );
	await shoot( path, 'timeline' );
} ) );
await picture( 'match-stats-new', ( path ) => write( newPost, async ( kit ) => {
	await kit.insert( 'match-stats', { homeName: 'Lakemont Athletic', awayName: 'Port Ellery' }, [
		[ 'gaffr/match-stat', { label: 'Possession', home: '55%', away: '45%' } ],
		[ 'gaffr/match-stat', { label: 'Shots', home: '9', away: '11' } ],
		[ 'gaffr/match-stat', { label: 'Shots on target' } ],
	] );
	await kit.wake();
	await kit.shoot( path, 'match-stats' );
} ) );
await picture( 'form-guide-new', ( path ) => write( newPost, async ( kit ) => {
	await kit.insert( 'form-guide', { teamName: 'Port Ellery' }, [ [ 'gaffr/form-result', {} ] ] );
	await kit.block( 'form-result' ).first().click();
	await kit.tool( 'Win' );
	await kit.page.getByRole( 'textbox', { name: 'Opponent' } ).fill( 'Three Pines' );
	await kit.page.getByRole( 'textbox', { name: 'Score' } ).fill( '2–0' );
	await kit.wake();
	await kit.shoot( path, 'form-guide' );
} ) );
await picture( 'player-card-new', ( path ) => write( newPost, async ( kit ) => {
	await kit.insert( 'player-card' );
	await fill( kit, 'player-card', [ [ 'Player name', 'Cal Osterman' ], [ 'Number', '2' ], [ 'Position', 'Right back' ], [ 'Team', 'Port Ellery' ] ] );
	await kit.select( 'player-card' );
	await kit.wake();
	await kit.shoot( path, 'player-card' );
} ) );
await picture( 'standings-toolbar', ( path ) => write( newPost, async ( kit ) => {
	await kit.insert( 'standings' );
	await kit.canvas().getByRole( 'button', { name: 'Create Table' } ).click();
	await kit.pause();
	await kit.block( 'standings' ).getByRole( 'textbox', { name: /team/i } ).first().click();
	await kit.paste( team );
	await kit.block( 'standings' ).getByText( 'Lakemont Athletic' ).click();
	await kit.tool( 'Edit table' );
	await kit.shoot( path, 'standings' );
} ) );
await picture( 'lineup-marks', ( path ) => write( newPost, async ( kit ) => {
	await kit.insert( 'lineup' );
	await kit.canvas().getByRole( 'button', { name: /4-3-3/ } ).click();
	await kit.pause();
	await kit.block( 'lineup' ).getByRole( 'textbox', { name: /name/ } ).first().click();
	await kit.paste( '1 Wexley\n2 Osterman (C)\n5 Quelm\n6 Dembinski\n3 Lorvey\n8 Ahldane\n4 Castorley\n7 Morvy\n10 Venn\n11 Ito-Reyes\n9 Brandvold\nSubstitutes\n13 Adlisk\n19 Hartmoss' );
	await kit.block( 'lineup' ).getByText( 'Brandvold' ).click();
	await kit.tool( /Goals, cards/ );
	await kit.shoot( path, 'lineup', { height: 730 } );
} ) );

/** The editor of one of the live posts that scripts/site.php makes. */
const live = async ( slug, task, { type = 'posts', height } = {} ) => {
	const id = await visit( 1280, 900, 1, async ( page ) => {
		await editor( page, newPost );
		return ( await api( page, `/wp/v2/${ type }?slug=${ slug }` ) )[ 0 ].id;
	} );
	await write( `/wp-admin/post.php?post=${ id }&action=edit`, ( kit ) => task( kit, id ), height );
};
const compose = async ( { block, page, pause, type }, minute, kind, text ) => {
	const form = block( 'liveblog' );
	await form.getByLabel( 'Minute or time' ).first().fill( minute );
	if ( kind ) {
		await form.getByRole( 'button', { name: /Change type/ } ).first().click();
		await page.getByRole( 'menuitemradio', { name: kind, exact: true } ).first().click();
		await pause( 300 );
	}
	await form.getByRole( 'textbox', { name: 'Entry text' } ).first().click();
	await type( text );
};

await picture( 'live-blog-goal', ( path ) => live( 'live-goal', async ( kit ) => {
	await compose( kit, '58', 'Goal', 'Brandvold rolls the defender and finds the corner.' );
	const form = kit.block( 'liveblog' );
	await form.getByRole( 'radio', { name: 'Port Ellery', exact: true } ).first().click();
	await form.getByLabel( 'Player', { exact: true } ).first().click();
	await kit.page.keyboard.type( 'Bra', { delay: 60 } );
	await kit.pause( 700 );
	await kit.shoot( path, 'liveblog', { floats: false, height: 840 } );
} ) );
await picture( 'live-blog-score', ( path ) => live( 'live-score', async ( { bare, shoot } ) => {
	await bare( true );
	await shoot( path, 'scoreboard', { floats: false } );
} ) );
await picture( 'scoreboard-typed', ( path ) => live( 'live-typed', async ( { block, page, type, wake, shoot } ) => {
	await block( 'scoreboard' ).getByRole( 'textbox', { name: 'Minute or result' } ).click();
	await page.keyboard.press( 'ControlOrMeta+a' );
	await type( 'Injury break' );
	await wake();
	await shoot( path, 'scoreboard' );
} ) );
await picture( 'live-blog-deleted', ( path ) => live( 'live-deleted', async ( { block, page, pause, bare } ) => {
	const feed = block( 'liveblog' );
	await feed.getByRole( 'button', { name: 'Options' } ).nth( 1 ).click();
	await page.getByRole( 'menuitem', { name: 'Delete' } ).click();
	await pause( 1500 );
	await feed.getByRole( 'button', { name: 'Recently Deleted' } ).scrollIntoViewIfNeeded();
	await feed.getByRole( 'button', { name: 'Recently Deleted' } ).click();
	await pause( 1000 );
	await bare( true );
	await page.addStyleTag( { content: '.components-snackbar-list{display:none!important}' } );
	const { y } = await feed.getByRole( 'button', { name: /^Restore/ } ).first().boundingBox();
	await page.screenshot( { path, clip: { x: 240, y: y - 190, width: 800, height: 260 } } );
} ) );
await picture( 'live-blog-conflict', ( path ) => live( 'live-conflict', async ( { block, page, pause, bare }, id ) => {
	const feed = block( 'liveblog' );
	await feed.getByRole( 'button', { name: 'Options' } ).nth( 1 ).click();
	await page.getByRole( 'menuitem', { name: 'Edit', exact: true } ).click();
	await pause();
	await feed.getByRole( 'textbox', { name: 'Entry text' } ).last().click();
	await page.keyboard.type( ' And here they come.' );
	const base = `/gaffr/v1/liveblogs/${ id }/live-blog-live-conflict`;
	const { entries } = await api( page, base + '/' );
	const { id: entry, version } = entries.find( ( item ) => item.minute === "46'" );
	await api( page, `${ base }/entries/${ entry }`, 'PUT', { version, content: 'Under way again.' } );
	await feed.getByRole( 'button', { name: 'Save Entry', exact: true } ).click();
	await pause( 1500 );
	await page.mouse.move( 100, 400 );
	await bare( true );
	await pause( 700 );
	await feed.getByRole( 'button', { name: 'Keep Mine' } ).evaluate( ( button ) => button.scrollIntoView( { block: 'center' } ) );
	await pause( 300 );
	const { y } = await feed.getByRole( 'button', { name: 'Keep Mine' } ).boundingBox();
	await page.screenshot( { path, clip: { x: 240, y: Math.max( 66, y - 70 ), width: 800, height: 300 } } );
} ) );
await picture( 'live-blog-laps', ( path ) => write( newPost, async ( kit ) => {
	await kit.insert( 'liveblog' );
	await kit.page.evaluate( () => window.wp.data.dispatch( 'core/editor' ).editPost( { title: 'Harbor Grand Prix, as it happened', status: 'publish' } ) );
	await kit.page.evaluate( () => window.wp.data.dispatch( 'core/editor' ).savePost() );
	await kit.pause( 2500 );
	await kit.select( 'liveblog' );
	await kit.tool( 'Change status' );
	await kit.page.getByRole( 'menuitemradio', { name: 'Live' } ).click();
	await kit.pause( 1200 );
	for ( const [ lap, text ] of [ [ 'Lap 1', 'Clean start. Nobody has touched anybody, which will not last.' ], [ 'Lap 34', 'Rain at the last corner. Half the field is on the wrong tires.' ] ] ) {
		await compose( kit, lap, '', text );
		await kit.block( 'liveblog' ).getByRole( 'button', { name: 'Publish Entry' } ).click();
		await kit.pause( 1500 );
	}
	await kit.bare( true );
	await kit.shoot( path, 'liveblog', { floats: false } );
} ) );

/** The canvas of a competition, without its toolbar. */
const league = ( height, task ) => live( 'seaboard-league', async ( kit ) => {
	await kit.page.evaluate( () => window.wp.data.dispatch( 'core/edit-post' ).openGeneralSidebar( 'edit-post/block' ) );
	await kit.select( 'competition' );
	await kit.bare( true );
	await kit.pause( 1200 );
	await task( kit );
}, { type: 'gaffr_competition', height } );
// A field for a date has the format of the computer that takes the picture. The site is American.
// The matches start as the picture is taken, so they get the day and the time of the story.
const american = ( { canvas, page } ) => Promise.all( [ ...new Set( [ canvas(), page.mainFrame() ] ) ].map( ( frame ) => frame.evaluate( () => {
	for ( const field of document.querySelectorAll( 'input[type="datetime-local"]' ) ) {
		const copy = field.cloneNode();
		copy.type = 'text';
		copy.value = '12/27/2026, 03:00 PM';
		field.after( copy );
		field.style.display = 'none';
	}
	const texts = document.createTreeWalker( document.body, NodeFilter.SHOW_TEXT );
	while ( texts.nextNode() ) {
		texts.currentNode.data = texts.currentNode.data.replace( /(kickoff )\d{1,2}:\d{2} [ap]m/, '$13:00 pm' );
	}
} ) ) );
const rest = async ( { canvas, page, pause } ) => {
	await canvas().evaluate( () => document.activeElement.blur() );
	await page.mouse.move( 700, 5 );
	await page.addStyleTag( { content: '.components-snackbar-list{display:none!important}' } );
	await pause( 700 );
};

await picture( 'competition-1', ( path ) => league( 1960, async ( kit ) => {
	await kit.canvas().getByText( 'Starting Table', { exact: true } ).click();
	await rest( kit );
	await american( kit );
	await kit.page.screenshot( { path } );
} ) );
await picture( 'competition-2', ( path ) => league( 900, async ( kit ) => {
	await american( kit );
	await kit.canvas().getByRole( 'button', { name: 'Paste Table' } ).click();
	const dialog = kit.page.getByRole( 'dialog' );
	await dialog.getByRole( 'textbox' ).first().fill( team.replace( 'Lakemont Athletic', 'Lakemont Ath.' ) );
	await rest( kit );
	await kit.page.screenshot( { path } );
} ) );
await picture( 'competition-3', ( path ) => live( soccer, async ( kit ) => {
	await kit.page.evaluate( () => window.wp.data.dispatch( 'core/edit-post' ).openGeneralSidebar( 'edit-post/block' ) );
	await kit.select( 'liveblog' );
	await kit.pause( 2000 );
	await rest( kit );
	await american( kit );
	await kit.page.screenshot( { path } );
}, { height: 1300 } ) );
await picture( 'match-page-1', ( path ) => write( newPost, async ( { page, pause } ) => {
	await page.getByRole( 'button', { name: 'Block Inserter', exact: true } ).click();
	await page.getByRole( 'tab', { name: 'Patterns' } ).click();
	await page.getByRole( 'tab', { name: 'Soccer', exact: true } ).or( page.getByRole( 'button', { name: 'Soccer', exact: true } ) ).first().click();
	await pause( 6000 );
	await page.getByRole( 'option', { name: 'Live Match with Tabs' } ).hover();
	await pause( 1000 );
	await page.screenshot( { path } );
} ) );
// Last, because it changes the scores.
await picture( 'match-page-2', ( path ) => read( inTabs, 390, 844, async ( page ) => {
	await page.getByRole( 'tab', { name: 'Table' } ).click();
	await visit( 1280, 900, 1, async ( desk ) => {
		await editor( desk, newPost );
		const publish = async ( slug, entries ) => {
			const [ { id } ] = await api( desk, '/wp/v2/posts?slug=' + slug );
			const { raw } = ( await api( desk, `/wp/v2/posts/${ id }?context=edit` ) ).content;
			for ( const entry of entries ) {
				await api( desk, `/gaffr/v1/liveblogs/${ id }/${ raw.match( /"liveblogId":"([^"]+)"/ )[ 1 ] }/entries`, 'POST', entry );
			}
		};
		await publish( inTabs, [ { minute: '68', content: 'A free kick, a long way out. Everybody goes up for it.' }, { minute: '69', content: 'Everybody comes back.' }, { minute: '70', content: 'Twenty minutes to find a winner.' } ] );
		await publish( soccer, [ { minute: '70', kind: 'goal', team: 'away', player: 'Venn', content: 'Lakemont Athletic 1–3 Port Ellery.' } ] );
	} );
	await page.waitForFunction( () => /3/.test( document.querySelector( '[role="tab"]' ).textContent ) && /1/.test( [ ...document.querySelectorAll( '[role="tab"]' ) ].at( -1 ).textContent ), null, { timeout: 150000 } );
	await page.locator( '[role="tablist"]' ).evaluate( ( list ) => scrollTo( 0, list.getBoundingClientRect().top + scrollY - 280 ) );
	await page.waitForTimeout( 600 );
	// Ipsum has a search button that floats above the page.
	await page.evaluate( () => {
		for ( const item of document.querySelectorAll( 'body *' ) ) {
			if ( [ 'fixed', 'sticky' ].includes( getComputedStyle( item ).position ) && ! item.closest( '[role="tablist"]' ) && ! item.querySelector( '[role="tablist"]' ) ) {
				item.style.display = 'none';
			}
		}
	} );
	await page.screenshot( { path } );
} ) );

await close();
finish( failed );
