import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineSite, readJson, root } from 'documentation-site/config';

// The name, the address, the tagline and the port are in family.json, which the other sites have too.
export default defineSite( {
	slug: 'gaffr',
	kind: 'plugin',
	repository: 'https://github.com/thomasguillot/gaffr',
	scheme: 'dark',
	icon: { color: '#12683a', path: 'M9 6h14v5H14v10h4v-3h-2v-4h7v12H9z' },
	social: 'Gaffr: Live match coverage for WordPress, beside a turnstile counter in the rain',
	readers: 'For the people who write the coverage, and for those who run the site.',
	alone: 'It works in any block theme, so it does not need Gunnr.',
	license: 'GPL',
	free: true,
	avoid: [ '—' ],
	everything: 'Every block and every setting is in the plugin.',
	note: 'The clubs, players and matches on these pages are made up.',
	links: [ { text: 'About', href: '/about/' } ],
	menu: { text: 'Blocks', href: '/#blocks' },
	sources: {
		gaffr: { repository: 'https://github.com/thomasguillot/gaffr.git', ref: '1.0.0', build: [ 'npm ci --no-audit --no-fund', 'npm run build' ] },
		// For the design and the live examples.
		gunnr: { repository: 'https://github.com/thomasguillot/gunnr.git', ref: '1.0.0' },
		// For their page and its pictures.
		extensions: { repository: 'https://github.com/thomasguillot/gaffr-extensions.git', ref: '1.0.0' },
	},
	// The themes that show the blocks, in the order they are offered. The first one is open at first.
	examples: {
		plugin: 'gaffr',
		themes: [ { slug: 'gunnr', name: 'Gunnr' }, { slug: 'ipsum', name: 'Ipsum' }, { slug: 'twentytwentyfive', name: 'Twenty Twenty-Five' } ],
		styles: '.example>.wp-block-gaffr-lineup{max-width:30rem}.example>*+*{margin-block-start:2.5rem!important}.example>.wp-block-columns{max-width:70rem}body::before{content:none!important}html{height:100%}body{display:flex;flex-direction:column;min-height:100%!important}body>.wp-site-blocks{margin-block:auto!important;width:100%}',
	},
	related: {
		slug: 'gunnr',
		relation: 'Gunnr is a theme made to go with Gaffr.',
		menu: true,
		spine: true,
		pages: [
			{ here: '/cover/live/', there: '/match-day/' },
			{ here: '/blocks/scoreboard/', there: '/match-day/#scoreboard' },
			{ here: '/blocks/live-blog/', there: '/match-day/#live-blog' },
			{ here: '/blocks/match-stats/', there: '/match-day/#match-stats' },
			{ here: '/blocks/lineup/', there: '/match-day/#lineup' },
			{ here: '/blocks/timeline/', there: '/match-day/#match-timeline' },
			{ here: '/blocks/standings/', there: '/match-day/#standings' },
			{ here: '/blocks/form-guide/', there: '/match-day/#form-guide' },
			{ here: '/blocks/player-card/', there: '/match-day/#player-card' },
			{ here: '/blocks/live-scores/', there: '/match-day/#live-scores' },
			{ here: '/docs/', there: '/docs/' },
			{ here: '/install/', there: '/install/' },
			{ here: '/contribute/', there: '/contribute/' },
			{ here: '/changelog/', there: '/changelog/' },
			{ here: '/about/', there: '/about/' },
		],
	},
	// The site of the other product has the same files: "npm run family" says when they differ.
	alike: [ 'look.mjs', 'look.css', 'scripts/design.mjs', 'examples' ],
	alt: {
		'rugby.png': 'A rugby match: Brackenholt 27, Saltmarrow 21, with the scorers of tries, conversions and penalties, the first events of the timeline, and the table of the Seven Tides League after round 9, with points for and against, the points difference and bonus points',
	},
	/** Every attribute of a block is described on its page or in the reference. */
	checkDoc( page, source, say ) {
		const block = readJson( 'generated/data/product.json' ).blocks.find( ( { slug } ) => slug === page.block );
		const reference = readFileSync( join( root, 'sources/gaffr/docs/reference.md' ), 'utf8' );
		for ( const name of Object.keys( block?.attributes ?? {} ) ) {
			if ( ! ( source + reference ).includes( '`' + name + '`' ) ) {
				say( 'has an attribute that is described nowhere, ' + name );
			}
		}
	},
	/** Every block has a page, and an example in each theme. */
	check() {
		const listed = this.docs.flatMap( ( { pages } ) => pages ).map( ( { block } ) => block );
		return readJson( 'generated/data/product.json' ).blocks.flatMap( ( { slug, title } ) => [
			...( listed.includes( slug ) ? [] : [ title + ': the block has no page' ] ),
			...this.examples.themes.filter( ( theme ) => ! existsSync( join( root, 'generated/public/examples', theme.slug, slug + '.html' ) ) ).map( ( theme ) => `${ title }: there is no example in ${ theme.name }` ),
		] );
	},
	demos: [ { blueprint: '../../gunnr/main/demo/home/blueprint-shop.json' } ],
	docs: [
		{
			title: 'Getting started',
			pages: [
				{ text: 'Install Gaffr', href: '/install/', doc: 'install.md', keywords: 'download upload activate requirements update zip demo' },
				{ text: 'Your first live blog', href: '/first-live-blog/', doc: 'first-live-blog.md', keywords: 'start begin tutorial entry publish live' },
			],
		},
		{
			title: 'Guides',
			pages: [
				{ text: 'Cover a match live', href: '/cover/live/', doc: 'cover/live.md', keywords: 'match day goal card substitution own goal penalty var kickoff half-time soccer football' },
				{ text: 'One page for the match', href: '/cover/match-page/', doc: 'cover/match-page.md', keywords: 'match day pattern tabs live stats lineups table scores soccer football' },
				{ text: 'Write a match report', href: '/cover/report/', doc: 'cover/report.md', keywords: 'recap by hand manual result after soccer football' },
				{ text: 'Cover a whole matchday', href: '/cover/competition/', doc: 'cover/competition.md', keywords: 'competition league live table scores round fixtures paste postponed abandoned points deducted other matches' },
				{ text: 'Work with other editors', href: '/cover/together/', doc: 'cover/together.md', keywords: 'lock take over several people team conflict' },
				{ text: 'Live events other than soccer', href: '/cover/other-events/', doc: 'cover/other-events.md', keywords: 'election race concert lap sport rugby tennis' },
				{ text: 'Extensions', href: '/extensions/' },
				{ text: 'When something goes wrong', href: '/cover/trouble/', doc: 'cover/trouble.md', keywords: 'problem error wrong score undo restore offline help fix' },
			],
		},
		{
			title: 'Blocks',
			pages: [
				{ text: 'Live Blog', block: 'liveblog', href: '/blocks/live-blog/', doc: 'blocks/live-blog.md', keywords: 'updates feed entries status convert' },
				{ text: 'Scoreboard', block: 'scoreboard', href: '/blocks/scoreboard/', doc: 'blocks/scoreboard.md', keywords: 'score result scorers minute crest' },
				{ text: 'Match Timeline', block: 'timeline', href: '/blocks/timeline/', doc: 'blocks/timeline.md', keywords: 'key events minute goals cards' },
				{ text: 'Match Stats', block: 'match-stats', href: '/blocks/match-stats/', doc: 'blocks/match-stats.md', keywords: 'possession shots numbers compare' },
				{ text: 'Lineup', block: 'lineup', href: '/blocks/lineup/', doc: 'blocks/lineup.md', keywords: 'formation team sheet players bench captain pitch' },
				{ text: 'Form Guide', block: 'form-guide', href: '/blocks/form-guide/', doc: 'blocks/form-guide.md', keywords: 'results win draw loss last five' },
				{ text: 'Player Card', block: 'player-card', href: '/blocks/player-card/', doc: 'blocks/player-card.md', keywords: 'photo profile number position' },
				{ text: 'Standings', block: 'standings', href: '/blocks/standings/', doc: 'blocks/standings.md', keywords: 'soccer football league table ranking points live as it stands competition' },
				{ text: 'Live Scores', block: 'live-scores', href: '/blocks/live-scores/', doc: 'blocks/live-scores.md', keywords: 'results fixtures round matchday other matches competition' },
			],
		},
		{
			title: 'Developers',
			pages: [
				{ text: 'Gaffr in your theme', href: '/theming/', doc: 'theming.md', keywords: 'css theme.json colors style child theme' },
				{ text: 'Recipes', href: '/recipes/', doc: 'recipes.md', keywords: 'css code kinds zones dark classic' },
				{ text: 'Style reference', href: '/reference/', doc: 'reference.md', keywords: 'css properties classes hooks filters actions attributes' },
				{ text: 'Theme compatibility', href: '/compatibility/', doc: 'compatibility.md', keywords: 'ipsum twenty twenty-five browsers tested' },
				{ text: 'Add another sport', href: '/add-another-sport/', doc: 'add-another-sport.md', keywords: 'extension plugin rugby points kinds filter' },
				{ text: 'REST API', href: '/develop/rest-api/', doc: 'develop/rest-api.md', keywords: 'routes json application password app' },
				{ text: 'Caching and big audiences', href: '/develop/caching/', doc: 'develop/caching.md', keywords: 'performance traffic cdn nginx redis host scale' },
				{ text: 'Data and removal', href: '/develop/data/', doc: 'develop/data.md', keywords: 'uninstall delete export privacy storage' },
			],
		},
		{
			title: 'Project',
			pages: [
				{ text: 'Contribute', href: '/contribute/', doc: 'CONTRIBUTING.md', keywords: 'bug issue pull request help' },
				{ text: 'Changelog', href: '/changelog/', doc: 'changelog.md', keywords: 'version release' },
			],
		},
	],
} );
