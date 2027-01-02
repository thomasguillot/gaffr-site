# Agent instructions

The website of the WordPress plugin Gaffr: a home page and the documentation, as static pages. The layout, components, search and commands come from the package [documentation-site](https://github.com/thomasguillot/documentation-site), which is built with Astro and Fumadocs. Its README describes what a page in Markdown can use, and `npx site` lists every command.

## Run it

```sh
npm install
npm run draft    # builds, checks and serves the draft on http://localhost:4402
```

A draft lands in `dist-draft/` and has a page with every component at `/draft/components/`. What gets published is `dist/`, which only `npm run build` writes. For work on a page, `npx site dev` reloads it after every change.

## Where things live

| Path | What it holds |
| --- | --- |
| `site.config.mjs` | The facts about the site: address, sidebar, sources, texts for search engines |
| `family.json` | The sites that this one knows, and which are out. The same file in each of them |
| `look.mjs` | The design: tokens that point to values of the theme Gunnr |
| `look.css` | CSS on every page: what the package does not do yet. The same file on both sites |
| `src/pages/index.astro` | The home page |
| `images/` | The pictures of the documentation, and the social image |
| `social.mjs` | What the social image shows |
| `examples/` | The block markup of the live examples. The site of Gunnr has the same folder |
| `scripts/design.mjs` | Turns the theme Gunnr into the design of the site. The site of Gunnr has the same file |
| `docs/extensions.mdx` | The page about the extensions, which is not in the docs of Gaffr. `scripts/extensions.mjs` adds it to the others |
| `scripts/site.php` | The posts that the pictures are taken of |
| `src/slots/` | The live example that a page asks for |
| `src/pages/about.astro` | The About page. Its words are approved |
| `scripts/generate.mjs` | Reads the plugin and writes its facts and the design |
| `scripts/pictures.mjs` | Takes the pictures |
| `generated/` | Written by the commands. Never edit it by hand |
| `sources/` | The products, fetched from GitHub. Not in Git |

## Refresh it after a release of Gaffr

The scripts read the plugin from `sources/`, at the version in `ref` in `site.config.mjs`. Raise it, then run these in this order:

| Command | What it does | Time |
| --- | --- | --- |
| `npm run sources` | Fetches the products from GitHub | 1 minute |
| `npm run generate` | Facts and design, into `generated/` | seconds |
| `npm run docs` | The pages of the documentation, and what the search reads | seconds |
| `npm run examples` | The live examples in three themes, rendered in WordPress | 1 minute |
| `npm run pictures` | Every picture. Takes the start of a name or two: `npm run pictures -- standings` | 5 minutes |
| `npm run social` | The social image, from the home page of the last draft | seconds |

In full: `npm run sources`, `npm run generate`, `npm run docs`, `npm run examples`, `npm run pictures`, `npm run social`.

- WordPress runs in throwaway sites that the scripts start and delete. They share a port, so run one at a time. The scripts that take pictures need a browser once: `npx playwright-core install chromium`.
- A script checks what it needs before it changes anything, and replaces its old output only when the new one is complete.
- `generated/data/made-from.json` holds the commit that each part was made from. The build fails when a product has moved on. It does not notice old pictures: look at each one after `npm run pictures`.
- The build also makes `llms.txt`, `llms-full.txt` and a Markdown version of every page. Never edit them. The versions come from the product through `npm run generate`, the tagline is in `family.json`, and what else the product needs (`alone`), the license and the sidebar are in `site.config.mjs`. After a change to any of these, read `dist/llms.txt` before you publish: its first lines have to be true, and every page has to be in the right group. The files go live only when the site is published, so publish it after every release.
- When a control in the editor gets another name, `npm run pictures` says which picture it could not take. It does not notice an ugly crop, so look at every new picture.
- Two pictures come from Gunnr: `tuesday-night.jpg` is a photo-style picture of its demo, and `shot-home.jpg` its front page, smaller than on its site. `npm run pictures` does not take them. After a release of Gunnr, take its pictures first, with its site in the folder beside this one. Then run these, and `npm run social` after the next draft:

  ```sh
  sips -s format jpeg -s formatOptions 86 sources/gunnr/demo/home/media/tuesday-night.webp --out images/tuesday-night.jpg
  sips -s format jpeg -s formatOptions 86 -Z 1280 ../gunnr-site/images/shot-home.jpg --out images/shot-home.jpg
  ```
- The extensions have their own releases. After one, raise `ref` of `extensions`, run `npm run sources -- extensions`, `npm run docs` and `npm run pictures -- racing rugby`, and read `docs/extensions.mdx` again.

## Check it

| Command | What it checks |
| --- | --- |
| `npm run build` | Fails on a dead link, a missing picture, or a page that is in no menu. Its last line has to say 0 problems |
| `npm run audit` | Every page at four widths: accessibility, contrast, broken pictures, printing, and no JavaScript. Run `npm run draft` first |
| `npm run types` | The TypeScript |
| `npx site compare old new` | What differs for a visitor between two builds, with pictures. In a pull request, CI does this |
| `npm run family` | Whether the sites next to this folder have the same `family.json` and the same shared files. `npx site family copy` copies those of this one to the others |

Then look at the site at 390 and 1440 pixels.

## Publish it

The owner decides when. First set `out` to true in `family.json`, which lets search engines in. Once the site is published, run `npx site family copy`: it gives the file to the other sites, which link to this one after their next update. Do not do that earlier, or their links lead nowhere.

Spacefast is the host. `sf` is its command line tool: `npx spacefast`, signed in to the account of the owner.

1. Run `npm run build`, then `npm run ready`. Both have to say 0 problems. `ready` requests every address outside the site, and refuses a build that failed or is older than the source.
2. Publish the folder:

   ```sh
   cd dist
   sf publish . --prebuilt --team thomasguillot --slug gaffr --name "Gaffr" --access private --spa false --message "Gaffr 1.0.0" --no-open --wait --yes
   ```

3. The first time, before the Space is public, turn off everything that Spacefast adds to the pages. The footer says that the site does not track, and Stats sets cookies. Call `updateSpace` of the Spacefast API, or the tool of that name in its MCP server, with the id of the Space:

   ```json
   { "spaceId": "…", "body": { "config": { "spaceBar": "off", "superpowers": { "enabled": false, "disable_all_injection": true } } } }
   ```

   Turning off single tags is not enough.
4. The first time, make the Space public and let search engines in:

   ```sh
   sf access set --space gaffr --level public --role viewer --indexing
   ```

5. Run `npm run live`. It fails on a cookie, a request to another server, a script of the host, missing security headers, a page that does not open, or a site that search engines are told to skip.
6. Signed out, in a window of 390 pixels and in one of 1440, open the home page and a search. Press "Try it in WordPress Playground": WordPress has to open on the front page of the soccer magazine of Gunnr, with its live matches and the race. That takes about 80 seconds. Press the download button.

For an update, name the Space in place of the team, slug, name and access: `sf publish . --prebuilt --space gaffr --spa false --message "What changed" --no-open --wait --yes`. Steps 3 and 4 are done then.

When a page of the published site gets another address, add the old one to `moved` in `site.config.mjs`, which redirects it.

## Update the package

```sh
npm run update
```

It takes the newest version of documentation-site and compares the site before and after. Dependabot opens the same update as a pull request, where CI makes the comparison.

A change to a component, the layout or a check belongs in that package, because other sites use it too. To try one here before it has a version, run `npm install ../documentation-site`, and do not commit that.

## Rules

- State no fact about Gaffr by hand if `scripts/generate.mjs` can read it.
- The home page is for visitors who do not know Gaffr, and it is about Gaffr only. It says that it is free and open source. It does not say who makes it: that is on `/about/`, which only the footer and the sitemap link to. Keep names out of titles, descriptions, social images and the search.
- `src/pages/about.astro` is in British English on purpose, unlike the rest. The wording is approved, so do not correct it. The site of the other product has the same page.
- To change the look, change `look.mjs`, which names values of the theme, so the site follows the theme. Text has a contrast of WCAG AA. The audit measures it.
- Every page reads without JavaScript.
- No tracking, no cookies, no pop-ups. The footer says so.
- Write in US English, in short, plain sentences. No hype, no em dashes, no invented numbers, no testimonials. No first person outside the About page.
- The site looks like Gunnr in Goalkeeper, one of its four styles. Everything but the color is the same as on the site of Gunnr, so `look.mjs` is too.
- The build fails on a block without a page or an example, and on an attribute that neither its page nor the reference describes.
- The live examples keep the colors of their theme. They are offered in the order of `examples.themes` in `site.config.mjs`: Gunnr first, then Ipsum and Twenty Twenty-Five, which come from WordPress.org. The text beside them says that any block theme works. Never suggest that Gaffr needs Gunnr.
- The pictures replace those of the same name in `docs/images/` of the plugin. A picture without one here is taken from there.
- The words of Gaffr are Kickoff, Halftime, Full time and Substitutes. Say field in running text. A label of the plugin stays as it is on the screen, such as Pitch. Every club, player and match is made up. Never name or hint at a real one.
- The demo is not on the site. "Try it in WordPress Playground" opens the same demo as the button of Gunnr: its soccer magazine with the shop, Gaffr and both extensions, from `demo/home/blueprint-shop.json` on the main branch of the theme. The blueprint and the content are only in Gunnr. The path in `demos` leads there from the repository of the plugin, because the package takes a path there. The home page says that Gaffr works with any block theme: keep that line beside the button.
- `generated/data/heights.json` holds the first and the tallest height of each example, so that the page keeps still when somebody switches themes. `npm run examples` writes it.
