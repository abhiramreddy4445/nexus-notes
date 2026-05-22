# Nexus Notes — Local-First CRDT Notes App

A modern, production-grade collaborative markdown note-taking platform inspired by Notion, built with offline-first architecture using CRDT synchronization.

## Features

- **Offline-First**: Works completely offline with IndexedDB persistence
- **CRDT Sync**: Conflict-free replicated data types (Y.js) for seamless merging
- **Real-time Collaboration**: Live cursors and collaborative editing
- **Rich Editor**: TipTap-based editor with markdown shortcuts, slash commands, code blocks, tables, checklists
- **Nested Pages**: Hierarchical document structure with drag-and-drop sidebar
- **Version History**: Automatic versioning with restore capability
- **Document Sharing**: Share documents with unique links
- **Command Palette**: Quick navigation with `⌘K`
- **PWA Support**: Installable as a desktop/mobile app
- **Dark Theme**: Futuristic glassmorphism UI
- **Search**: Full-text search across all documents
- **Keyboard Shortcuts**: Power-user shortcuts throughout

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React, TypeScript, Tailwind CSS |
| Editor | TipTap v3, Y.js, y-websocket, y-indexeddb |
| State | Zustand |
| Storage | IndexedDB via Dexie.js |
| Backend | Express, WebSocket (ws), Y.js |
| Animation | Framer Motion |
| Icons | Lucide React |

## Quick Start

### Frontend

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start development server
npm run dev
```

The app runs at `http://localhost:3000`.

### Backend (Sync Server)

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Start development server
npm run dev
```

The sync server runs at `http://localhost:4000` with WebSocket at `ws://localhost:4000/ws`.

## Usage

1. **Create a Page**: Click "New Page" in the sidebar or use `⌘⇧N`
2. **Edit**: Type directly in the editor. Use `/` for slash commands
3. **Format**: Use the toolbar or markdown shortcuts (`#` for headings, `-` for lists, etc.)
4. **Navigate**: Use `⌘K` to open the command palette
5. **Share**: Click the Share button in the editor header
6. **Search**: Use the search bar in the sidebar or command palette

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘ + K` | Open command palette |
| `⌘ + \` | Toggle sidebar |
| `⌘ + ⇧ + N` | New page |
| `⌘ + Z` | Undo |
| `⌘ + ⇧ + Z` | Redo |
| `⌘ + B` | Bold |
| `⌘ + I` | Italic |
| `⌘ + U` | Underline |

## Project Structure

```
crdt-notes/
├── app/                    # Next.js app router pages
│   ├── page.tsx           # Landing page
│   ├── layout.tsx         # Root layout
│   ├── dashboard/         # Dashboard page
│   ├── editor/[id]/       # Dynamic editor page
│   ├── shared/            # Shared documents
│   ├── settings/          # Settings page
│   └── history/           # Version history
├── components/
│   ├── editor/            # TipTap collaborative editor
│   ├── sidebar/           # Sidebar navigation
│   ├── layout/            # App shell layout
│   └── ui/                # Reusable UI components
├── lib/
│   ├── crdt/              # Y.js CRDT integration
│   └── db/                # Dexie.js IndexedDB layer
├── hooks/                 # Custom React hooks
├── store/                 # Zustand state management
├── types/                 # TypeScript type definitions
└── server/                # Backend sync server
```

## How CRDT Sync Works

1. **Offline Editing**: Changes save instantly to IndexedDB via y-indexeddb
2. **Local CRDT**: Y.js generates conflict-free updates locally
3. **WebSocket Sync**: When online, y-websocket syncs with the server
4. **Automatic Merge**: Y.js merges changes from all peers without conflicts
5. **Multi-tab**: Works across browser tabs via shared IndexedDB

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:4000` | WebSocket server URL |
| `PORT` | `4000` | Server port |

## License

MIT
