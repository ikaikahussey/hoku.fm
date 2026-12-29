# Hoku.fm

Hawai'i's independent media network. A digital-first news aggregation and media platform based in Kalihi, Honolulu.

## Architecture

```
RSS feeds → nuhou (aggregation) → Airtable (editorial) → Netlify Function → Preact island
```

- **nuhou** fetches and clusters RSS feeds from Hawai'i news sources
- **Airtable** serves as the editorial CMS — editors review, curate, and publish stories
- **Netlify Function** reads published stories from Airtable and serves JSON
- **Astro site** renders static pages + a Preact island for the live news feed

## Tech Stack

- [Astro](https://astro.build) — static site generator
- [Tailwind CSS](https://tailwindcss.com) — utility-first styling
- [Preact](https://preactjs.com) — lightweight client-side interactivity
- [Airtable](https://airtable.com) — editorial CMS
- [Netlify](https://netlify.com) — hosting + serverless functions

## Local Development

```bash
npm install
npm run dev
```

The site runs at `http://localhost:4321`.

**Note:** The news feed requires Airtable credentials to display stories. Without them, it shows a graceful empty state.

## Environment Variables

Create a `.env` file:

```
AIRTABLE_API_KEY=pat_xxxxx
AIRTABLE_BASE_ID=appXXXXXXXXX
```

These are used by:
- The Netlify serverless function (`netlify/functions/stories.js`)
- The Airtable client (`src/lib/airtable.ts`)

## Build

```bash
npm run build    # Generates static site in dist/
npm run preview  # Preview the built site
```

## Deployment

Deployed via Netlify. Build configuration is in `netlify.toml`.

## Project Structure

```
src/
  layouts/       Shared page layout
  pages/         Astro pages (index, mobile, 404). Files starting with _ are kept but not published
  components/    Astro + Preact components
  lib/           Config and Airtable client
  styles/        Global CSS + Tailwind
  assets/        Logo SVGs
netlify/
  functions/     Serverless API (stories endpoint)
nuhou/
  airtable-sync.js   Standalone sync script for the nuhou server
```

## Editorial Workflow

1. nuhou fetches and clusters feeds every 5 minutes
2. Clusters sync to Airtable `Stories` table with `Status: inbox`
3. Editors set stories to `published`, `draft`, or `killed`
4. Published stories appear on hoku.fm via the serverless function
