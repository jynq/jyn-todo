# JYN Todo

**English** | [Polski](README.pl.md)

A to-do list for ideas and projects, made for both a computer and a phone.

- One task can be in many categories, and every category has its own order.
- Progress is a percentage, so a task can be partly done.
- Priorities, long notes, drag and drop, and undo after completing or deleting.
- On a phone, swipe a task right to complete it or left to delete it. Pull the list down to refresh it.
- Changes are saved on the device first and synchronized between devices after signing in.
- Polish and English interface, light and dark theme.

Type `New app !1 30%` to add a task with high priority and 30% progress.

## Installation

Requires Node.js 22.12 or newer.

```bash
git clone https://github.com/jynq/jyn-todo.git
cd jyn-todo
npm install
npm run dev
```

Without any settings the app runs without accounts and keeps the data in the browser.

## Accounts and synchronization

Copy `.env.example` to `.env.local` and fill in the address and the public key of a Supabase project. Accounts are created by invitation only. The app handles links that end with `#invite=CODE` and `#recovery=CODE`.

For a local database, install Docker and run `npx supabase start`. It applies the files from `supabase/migrations` and prints the address and the key. Add a user to `private.app_members` with `app` set to `jyn_todo` to give access.

`00000000000000_local_base.sql` is for local use only and must never run on the server.

## Checks and build

```bash
npm run lint
npm test
npm run test:database
npm run build
```

`test:database` needs `psql` and the local database. The build is a static site in `dist`, served from the root of a domain.

## Adding a language

Add a file to `src/i18n/locales` and an entry to `languages` in `src/i18n/translate.ts`.

## License

© 2027 Łukasz Filip Jyn. All rights reserved.
