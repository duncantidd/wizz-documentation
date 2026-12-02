# My Wizz App

A [Wizz](https://github.com/duncantidd/wizz.js) application: .wizz components compiled to platform-native DOM code, server-rendered and hydrated by default, with nothing to install beyond the Wizz CLI itself.

## Prerequisites

- Node.js 22 or newer
- The Wizz CLI:

    curl -fsSL https://raw.githubusercontent.com/duncantidd/wizz.js/main/scripts/install-cli.sh | bash

## Develop

    wizz dev

Builds the project, serves it at http://localhost:3000, and watches src/**/*.wizz for changes. Pages server-render on the server and hydrate in the browser.

## Build

    wizz build

Writes the production build to dist/: compiled component modules, the copied runtime, and the extracted styles, self-contained for static deployment. dist/ is disposable generated output — everything you edit lives in index.html, App.css, public/, and src/**/*.wizz.

## Docker build

The Dockerfile builds the site with the Wizz release pinned in WIZZ_VERSION, and Render deploys exactly that build. Check it locally with:

    docker compose up --build

To check the site against an unreleased compiler, build with the CLI from a local wizz.js working tree instead (default ../wizzjs, override with WIZZ_SOURCE_DIR):

    docker compose --profile local up --build web-local

and open http://localhost:8081 (the release build stays on http://localhost:8080, so the two are never confused). Without compose:

    docker build --build-arg WIZZ_SOURCE=local --build-context wizz=../wizzjs -t wizz-documentation:local .
    docker run --rm -p 8081:8080 wizz-documentation:local

### Sitemap

The Docker build writes dist/sitemap.xml from the build's route manifest (dist/runtime/routes.js), so it lists every page the site serves. A sitemap needs absolute URLs, so it uses the SITE_URL build argument, which defaults to the site's public address, https://www.wizzjs.com. To build for another address, pass --build-arg SITE_URL=... (or set SITE_URL on the Render service, which Render passes to Docker builds as a build argument); an empty SITE_URL writes no sitemap. Outside Docker:

    wizz build
    SITE_URL=https://www.wizzjs.com node scripts/sitemap.mjs dist

A local build only proves the site is ready: Render still uses the pinned release, so merge to main only after that compiler version is released and WIZZ_VERSION is bumped to it.

## Project layout

    index.html                   Document shell
    App.css                      Global design tokens and landing-page layout
    public/favicon.svg           Static file copied to dist/ (served at /favicon.svg)
    scripts/sitemap.mjs          Writes dist/sitemap.xml from the route manifest (needs SITE_URL)
    src/App.wizz                 Landing page (served at /)
    src/Error.wizz               Error page for unknown paths (404) and failures (500)
    src/pages/Home.wizz          Routed page (served at /home)
    src/components/Counter.wizz  Imported component with persistent state
    src/components/Card.wizz     Imported component
    src/server/api/health.js     Server API handler (served at /api/health)

## Server API routes

Scripts inside .wizz files compile to browser modules — anything they use,
including an API key, is visible to everyone. Code that must stay
server-side lives in src/server/api/*.js: each file's default export runs
inside the development server at its /api/* route and can call third-party
APIs with the global fetch.

Keep secrets in a gitignored .env.server file at the project root; the
development server loads it into process.env before the first request, and
handlers read keys at request time. Add .env.server to your .gitignore.

## Editor setup (VS Code)

Install the Wizz extension for .wizz syntax highlighting, compiler diagnostics, component navigation, and build commands. With the wizz CLI on your PATH, one command installs the latest release's extension package:

    wizz install-vscode-extension

Without the CLI, download the latest wizz-vscode-<version>.vsix from https://github.com/duncantidd/wizz.js/releases and install it:

    code --install-extension wizz-vscode-<version>.vsix

or from VS Code: Extensions view -> "Views and More Actions" (...) -> Install from VSIX...

The extension drives the installed wizz CLI, so keep the launcher on your PATH (or point the wizz.compilerPath setting at it).
