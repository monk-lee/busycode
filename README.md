# BusyCode

BusyCode simulates Claude Code, Codex, Gemini CLI, and OpenCode in the browser. All prompts, diffs, commands, and token counts stay local. The simulator never runs the commands it displays.

Live demo: https://busycode.monklabs.dev

## Using BusyCode

- Click a CLI to open an idle session, or select one with ↑/↓ or 1–4 and press Enter. Type a task and press Enter to start.
- Choose **Shuffle** to change the example. **Run demo** or Space starts the selected example immediately.
- Press Esc to pause and Enter with an empty prompt to resume. Press Esc again while paused or Ctrl+B at any time to return to the launcher.
- Scroll up to read earlier output. **Latest** follows the running session again. The simulator keeps the last 80 entries.
- Press ? with an empty prompt or open **•••** for shortcuts. Modes and usage indicators are decorative.

## Development

Use Node.js 24 to match CI. Wrangler requires Node.js 22.19.0 or later.

```sh
pnpm install
pnpm dev
```

The launcher lives in `src/launcher`. The four terminal layouts in `src/terminal` share a playback reducer in `src/simulation/playback.ts`. Add jokes to [scenarios.ts](src/simulation/scenarios.ts) with a unique title, a pretend edit, a check, and a punchline. Free-form prompts can lead to deliberately unrelated results. Automatic playback cycles through the catalog without repeating a scenario. Each CLI independently shuffles its five [workflows](src/simulation/flows.ts), including repairs and reviews of pending changes.

## Verification

```sh
pnpm run verify:public
pnpm run lint
pnpm audit
```

The Cloudflare deploy step may print a Wrangler debug-log permission warning in restricted sandboxes, but the static asset build should still complete.

## Deployment

BusyCode is deployed as Cloudflare Workers Static Assets. Static assets are served from `dist/` without an application server.

```sh
pnpm run deploy
```

## Public Repository Notes

- Security reports should not be filed as public issues. See [SECURITY.md](SECURITY.md).
- BusyCode does not intentionally collect user data or call external providers from the browser. See [PRIVACY.md](PRIVACY.md).
- This project does not currently publish npm packages or signed release artifacts.
- [Third-party notices](public/licenses/README.txt) describe the adapted terminal artwork.
