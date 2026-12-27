# Gaffr website

The website of [Gaffr](https://github.com/thomasguillot/gaffr): https://gaffr.space.fast

Gaffr is a live blog and match blocks for WordPress. This site has a home page about it and its documentation, as static pages.

The pages of the documentation are written in the plugin, in its [docs/ folder](https://github.com/thomasguillot/gaffr/tree/main/docs). To correct one, open a pull request there. Everything else is here, also the page about the extensions.

## Run it

You need [Node.js](https://nodejs.org) 22.23 or later.

```sh
npm install
npm run draft
```

The draft opens on http://localhost:4402. It is built and checked first, and the last line says what is wrong, such as a dead link.

## How it is made

The site uses [documentation-site](https://github.com/thomasguillot/documentation-site), a package with the layout, the components, the search and every check. This repository holds what is only about Gaffr: the home page, the pictures, the design, and what is read from the plugin.

See [AGENTS.md](AGENTS.md) for where things live, and how to refresh, check, publish and update the site.

## License

GPL-2.0-or-later, like Gaffr. See [LICENSE](LICENSE).
