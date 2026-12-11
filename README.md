# Reading Tracker

A simple website that remembers which page you stopped on and shows how much you read.

**Live site:** https://reading-tracker-d387c.web.app

## How to use it

1. **Add a book** - its name, author and number of pages.
2. **Read.**
3. **Press "Add reading"** and write what page you are on now.

The site counts your pages, your days in a row, your goals and your awards.

## Built with

React, Vite, Firebase (Authentication and Firestore), Recharts.

## Run it on your computer

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run lint` | Checks the code for mistakes |
| `npm run build` | Prepares the site in `dist/` |
| `npx firebase deploy` | Publishes the site |

## Where things are

| Folder | What is inside |
|---|---|
| `src/pages` | One file per page |
| `src/components` | Buttons, forms and menus |
| `src/context` | Sign-in and reading data shared by all pages |
| `src/services` | Saving to and deleting from Firestore |
| `src/utils` | Streak, awards and book progress calculations |
| `firestore.rules` | Who can see which data |
