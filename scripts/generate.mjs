// Reads the plugin and writes what the site states as fact about it, and the design of the site, which is Gunnr in Goalkeeper.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { collect, folderOf, needFiles } from 'documentation-site/files';
import { json, pluginFacts, themeFacts } from 'documentation-site/wordpress';
import look from '../look.mjs';
import { designOf, duotonesOf, kitsOf } from './design.mjs';

needFiles( { gaffr: [ 'gaffr.php', 'readme.txt', 'src' ], gunnr: [ 'theme.json', 'style.css', 'readme.txt' ] } );
const [ gaffr, gunnr ] = [ 'gaffr', 'gunnr' ].map( folderOf );
const { save, saveFont, write } = collect();
const order = [ 'liveblog', 'scoreboard', 'timeline', 'match-stats', 'lineup', 'form-guide', 'player-card', 'standings', 'live-scores' ];
// A competition is a block too, but only its own screen uses it.
const blocks = readdirSync( join( gaffr, 'src' ) )
	.filter( ( folder ) => existsSync( join( gaffr, 'src', folder, 'block.json' ) ) && json( gaffr, 'src', folder, 'block.json' ).supports?.inserter !== false )
	.sort( ( a, b ) => order.indexOf( a ) - order.indexOf( b ) )
	.map( ( slug ) => {
		const { name, title, description, keywords, attributes, supports } = json( gaffr, 'src', slug, 'block.json' );
		return { slug, name, title, description, keywords, attributes, supports };
	} );
const { name, version, requires, tested, php } = themeFacts( gunnr );

save( 'styles/look.css', designOf( { folder: gunnr, look, wears: 'goalkeeper', band: { slug: 'gunnr', wears: 'home', spine: [ 'accent', 'accent-ink' ] }, saveFont } ) );
save( 'data/duotones.json', duotonesOf( kitsOf( gunnr ) ).filter( ( { id } ) => id === 'goalkeeper' ) );
save( 'data/product.json', { ...pluginFacts( gaffr, 'gaffr.php' ), blocks } );
save( 'data/blocks.json', blocks.map( ( { slug, title } ) => ( { slug, title } ) ) );
save( 'data/versions.json', [ { slug: 'gunnr', name, version, requires, tested, php, note: 'It works without Gaffr, and without any other plugin.' } ] );
write( [ 'gaffr', 'gunnr' ] );
