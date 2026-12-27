// Adds the page about the extensions of Gaffr, docs/extensions.mdx, to the pages that come from Gaffr itself. Run it after "site docs",
// which "npm run docs" does. The versions come from the extensions.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadSite, readJson, root } from 'documentation-site/config';
import { folderOf, needFiles, stamp } from 'documentation-site/files';
import { pluginFacts } from 'documentation-site/wordpress';

const slugs = [ 'racing', 'rugby' ];
needFiles( { extensions: slugs.map( ( slug ) => `${ slug }/readme.txt` ) } );
const save = ( path, data ) => writeFileSync( join( root, 'generated', path ), data );
const folder = folderOf( 'extensions' );
const known = readdirSync( folder ).filter( ( name ) => readdirSync( folder, { withFileTypes: true } ).some( ( item ) => item.name === name && item.isDirectory() ) && readdirSync( join( folder, name ) ).includes( 'readme.txt' ) );
const missing = known.filter( ( slug ) => ! slugs.includes( slug ) );
if ( missing.length ) {
	throw new Error( 'docs/extensions.mdx says nothing about ' + missing.join( ', ' ) );
}
save( 'data/extensions.json', JSON.stringify( slugs.map( ( slug ) => {
	const { version, requires, php } = pluginFacts( join( folder, slug ), `gaffr-${ slug }.php` );
	return { slug, name: readFileSync( join( folder, slug, 'readme.txt' ), 'utf8' ).match( /^=== (.+) ===/ )[ 1 ], version, requires, php };
} ), null, '\t' ) + '\n' );

const { alt } = await loadSite();
const search = readJson( 'generated/search.json' ).filter( ( { url } ) => url !== '/extensions/' );
const title = 'Extensions';
const description = 'Small plugins that add another sport to the blocks of Gaffr, such as motor racing and rugby.';
const source = readFileSync( join( root, 'docs/extensions.mdx' ), 'utf8' )
	.replace( '{ ALT }', () => JSON.stringify( alt[ 'rugby.png' ] ) )
	.replace( /\{ about\( '([^']+)' \) \}/g, ( match, href ) => JSON.stringify( search.find( ( { url } ) => url === href ).description ) );
save( 'docs/extensions.mdx', `---\ntitle: ${ title }\ndescription: ${ JSON.stringify( description ) }\npath: extensions\nsource: ''\n---\n\n${ source }` );

const idOf = ( heading ) => heading.toLowerCase().replaceAll( ' ', '-' );
const words = ( text ) => text.replace( /^<[\s\S]*?>$/gm, '' ).replace( /\[([^\]]+)\]\([^)]+\)/g, '$1' ).trim();
const [ intro, ...sections ] = source.replace( /^import .+\n/gm, '' ).split( /^## /m ).map( ( text, index ) => ( index ? [ text.split( '\n' )[ 0 ], words( text.slice( text.indexOf( '\n' ) ) ) ] : words( text ) ) );
search.push( { title, description, url: '/extensions/', structuredData: {
	contents: [
		{ content: 'Keywords: ' + 'racing motorsport formula endurance gt rally rugby union sevens sport add plugin' },
		{ content: intro },
		...sections.flatMap( ( [ heading, text ] ) => text.split( /\n+/ ).filter( Boolean ).map( ( content ) => ( { heading: idOf( heading ), content: content.replace( /^(- |\d+\. )/, '' ) } ) ) ),
	],
	headings: sections.map( ( [ heading ] ) => ( { id: idOf( heading ), content: heading } ) ),
} } );
save( 'search.json', JSON.stringify( search, null, '\t' ) + '\n' );
stamp( 'docs', [ 'extensions' ] );
