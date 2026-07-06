# Tauri + React + Typescript

This template should help get you started developing with Tauri, React and Typescript in Vite.

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)

## Development

Install dependencies:

```sh
pnpm install
```

Run the desktop app in development:

```sh
pnpm tauri dev
```

Build the frontend:

```sh
pnpm build
```

Run backend tests:

```sh
cd src-tauri
cargo test
```