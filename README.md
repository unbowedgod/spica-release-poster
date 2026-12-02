# Spica Post Release Poster (GitHub Action + `@spicapost/sdk` Starter)

Automatically turn every GitHub Release into validated, per-network social media **drafts** for **X, LinkedIn, Bluesky, and Mastodon** using the official zero-dependency [`@spicapost/sdk`](https://www.npmjs.com/package/@spicapost/sdk) and [Spica Post](https://spicapost.com/developers/).

- **Human-in-the-loop by default:** Saves validated drafts and posts the direct Spica Post review link to your GitHub Actions Step Summary. Nothing publishes until you approve (or pass `publish: 'true'`).
- **Strict brand isolation:** Every `sp_live_...` API key is locked to one brand on the server, and every write uses an idempotency key (`gh-release:<repo>:<tag>`) so retried CI jobs never double-post.
- **Per-network length compliance:** Formats release highlights cleanly for X (280 weighted chars), Bluesky (300 graphemes via `Intl.Segmenter`), Mastodon (500 chars), and LinkedIn.

## 1. Use as a GitHub Action

1. Create a brand-scoped Bearer API key (`sp_live_...`) on your [Spica Post Developers page](https://app.spicapost.com/developers).
2. Add it as a repository secret named `SPICA_API_KEY`.
3. Add `.github/workflows/release-social-drafts.yml`:

```yaml
name: Draft social posts on release

on:
  release:
    types: [published]

jobs:
  spica-draft:
    runs-on: ubuntu-latest
    steps:
      - name: Create validated social drafts in Spica Post
        uses: unbowedgod/spica-release-poster@main
        with:
          spica_api_key: ${{ secrets.SPICA_API_KEY }}
          publish: 'false'
```

## 2. Run Locally (or Dry-Run)

```bash
npm install
RELEASE_REPO="acme/app" \
RELEASE_TAG="v1.4.0" \
RELEASE_TITLE="OAuth 2.1 + Fast Indexing" \
RELEASE_NOTES="- Added remote OAuth 2.1 discovery\n- Cut cold start latency by 40%" \
RELEASE_URL="https://github.com/acme/app/releases/tag/v1.4.0" \
node src/index.mjs --dry-run
```

To push a live draft into your brand workspace, set `SPICA_API_KEY="sp_live_..."` and omit `--dry-run`.

## 3. Or Drive Releases Directly From Your Coding Agent

Prefer drafting release posts interactively inside Claude Code, Codex, Cursor, VS Code, or Antigravity without storing static API keys? Connect the hosted remote OAuth MCP server (`https://app.spicapost.com/mcp`, 39-tool default + progressive discovery across 250+ tools):

```bash
# Claude Code
claude mcp add --transport http spica-post https://app.spicapost.com/mcp

# Codex CLI
codex mcp add spica-post --url https://app.spicapost.com/mcp

# Antigravity
agy mcp add spica-post https://app.spicapost.com/mcp

# Terminal / CI zero-dependency CLI (live on npm)
npx spica-cli help --json
```

## Supported Networks

- **Live today:** X, LinkedIn (personal profiles + PDF carousels), Bluesky (including video and chained threads), Mastodon (any public server), and WordPress (REST API v2).
- **Built and awaiting platform review:** Instagram, Facebook Pages, Threads, Google Business Profile, YouTube, TikTok, Pinterest, and LinkedIn Company Pages.

## Links

- Official SDK on npm: [`@spicapost/sdk`](https://www.npmjs.com/package/@spicapost/sdk)
- Official CLI on npm: [`spica-cli`](https://www.npmjs.com/package/spica-cli)
- MCP Plugin & Skills repo: [`unbowedgod/spica-post-mcp`](https://github.com/unbowedgod/spica-post-mcp)
- REST API & OpenAPI 3.0.3 docs: [spicapost.com/developers/](https://spicapost.com/developers/)
- Machine-readable agent guide: [spicapost.com/agents.txt](https://spicapost.com/agents.txt)
