
Default to using Bun instead of Node.js.

- Use `bun <file>` instead of `node <file>` or `ts-node <file>`
- Use `bun test` instead of `jest` or `vitest`
- Use `bun build <file.html|file.ts|file.css>` instead of `webpack` or `esbuild`
- Use `bun install` instead of `npm install` or `yarn install` or `pnpm install`
- Use `bun run <script>` instead of `npm run <script>` or `yarn run <script>` or `pnpm run <script>`
- Bun automatically loads .env, so don't use dotenv.

## APIs

- `Bun.serve()` supports WebSockets, HTTPS, and routes. Don't use `express`.
- `bun:sqlite` for SQLite. Don't use `better-sqlite3`.
- `Bun.redis` for Redis. Don't use `ioredis`.
- `Bun.sql` for Postgres. Don't use `pg` or `postgres.js`.
- `WebSocket` is built-in. Don't use `ws`.
- Prefer `Bun.file` over `node:fs`'s readFile/writeFile
- Bun.$`ls` instead of execa.

## Testing

Use `bun test` to run tests.

```ts#index.test.ts
import { test, expect } from "bun:test";

test("hello world", () => {
  expect(1).toBe(1);
});
```

## Frontend

Use HTML imports with `Bun.serve()`. Don't use `vite`. HTML imports fully support React, CSS, Tailwind.

Server:

```ts#index.ts
import index from "./index.html"

Bun.serve({
  routes: {
    "/": index,
    "/api/users/:id": {
      GET: (req) => {
        return new Response(JSON.stringify({ id: req.params.id }));
      },
    },
  },
  // optional websocket support
  websocket: {
    open: (ws) => {
      ws.send("Hello, world!");
    },
    message: (ws, message) => {
      ws.send(message);
    },
    close: (ws) => {
      // handle close
    }
  },
  development: {
    hmr: true,
    console: true,
  }
})
```

HTML files can import .tsx, .jsx or .js files directly and Bun's bundler will transpile & bundle automatically. `<link>` tags can point to stylesheets and Bun's CSS bundler will bundle.

```html#index.html
<html>
  <body>
    <h1>Hello, world!</h1>
    <script type="module" src="./frontend.tsx"></script>
  </body>
</html>
```

With the following `frontend.tsx`:

```tsx#frontend.tsx
import React from "react";

// import .css files directly and it works
import './index.css';

import { createRoot } from "react-dom/client";

const root = createRoot(document.body);

export default function Frontend() {
  return <h1>Hello, world!</h1>;
}

root.render(<Frontend />);
```

Then, run index.ts

```sh
bun --hot ./index.ts
```

For more information, read the Bun API docs in `node_modules/bun-types/docs/**.md`.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 言語設定 / Language Setting

このプロジェクトでは **日本語** で対応してください。コメント、エラーメッセージ、説明などは全て日本語で記述してください。

Please respond in **Japanese** for this project. All comments, error messages, and explanations should be written in Japanese.

## Discord Bot Development

This project is a Discord bot built with Bun and Discord.js for voice recording functionality.

### Common Commands

**Development:**
```bash
# Install dependencies
bun install

# Start bot in development mode
bun --hot index.ts

# Run tests
bun test

# Type check
bun run tsc --noEmit
```

**Dependencies:**
```bash
# Install Discord.js
bun add discord.js

# Install voice dependencies for audio recording
bun add @discordjs/voice libsodium-wrappers ffmpeg-static

# Install development dependencies
bun add -d @types/node
```

### Project Architecture

**Core Structure:**
- `index.ts` - Main bot entry point and server setup
- `src/commands/` - Slash command handlers
- `src/events/` - Discord event listeners
- `src/voice/` - Voice channel recording logic
- `src/utils/` - Utility functions and helpers

**Environment Setup:**
- Bot requires `DISCORD_TOKEN` in `.env` file
- Use `DISCORD_CLIENT_ID` for application commands
- Consider `GUILD_ID` for development guild-specific commands

### Discord.js Patterns

**Bot Initialization:**
```ts
import { Client, GatewayIntentBits } from 'discord.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages
  ]
});
```

**Voice Channel Integration:**
- Use `@discordjs/voice` for joining voice channels
- Handle voice state updates for user tracking
- Implement recording streams with proper cleanup

**Command Structure:**
- Use slash commands with proper permission checks
- Implement command cooldowns for recording functionality
- Handle errors gracefully with user feedback

### Development Workflow

**Local Testing:**
1. Create test Discord server
2. Set up bot application in Discord Developer Portal
3. Use guild-specific commands during development
4. Test voice functionality with multiple users

**Audio Processing:**
- Use FFmpeg for audio conversion to WAV format
- Implement proper stream handling for 30-second recordings
- Handle concurrent recording requests appropriately

### Security Considerations

- Never commit Discord tokens or sensitive credentials
- Implement proper permission checks before recording
- Consider user privacy and consent for voice recording
- Rate limit recording commands to prevent abuse
