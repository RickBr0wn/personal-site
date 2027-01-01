# rickbrown.co.uk

![Title screen](public/screenshot-portfolio-website.png)

Personal site for Richard Brown, who makes games and apps in the South East of England.

The site is built like a game. The homepage is a title screen with a reactive starfield and alien ships to shoot. **Play** drops you into a walkable 3D world with four districts (Games, Web, Apple and Lab), where every project is a level and there are data chips to collect.

## Pages

| Route | What it is |
|---|---|
| `/` | Title screen. Choose **Play** to enter the 3D world |
| `/dev` | Level select: projects grouped as games, web, Apple and tools, plus open source and skills |
| `/about` | Player profile: stats, bio and contact |

Link previews (`/opengraph-image`, `/twitter-image`) are generated at build time.

## Controls

**Title screen**

| Input | Action |
|---|---|
| `↑` `↓` or `W` `S` | Move the menu selector |
| `Enter` | Choose |
| Click a ship | Shoot it (your best score is saved in the browser) |

**3D world**

| Input | Action |
|---|---|
| `W` `A` `S` `D` or arrow keys | Run |
| Click the floor | Walk there |
| `Space` | Dash |
| Double-click the floor | Dash there |
| Reach a beacon | Open that project's level card |
| `E` / `R` | Open the project / its source, while a card is open |
| `Esc` | Close the level card |

With reduced motion turned on in your system settings, the title screen stays still and the 3D world uses a calmer camera: no shake, zoom or look-ahead.

## Stack

- [Next.js 16](https://nextjs.org/) (App Router) and React 19
- TypeScript
- [Tailwind CSS](https://tailwindcss.com/) 3
- [three.js](https://threejs.org/), [React Three Fiber](https://r3f.docs.pmnd.rs/), [Drei](https://github.com/pmndrs/drei) and [postprocessing](https://github.com/pmndrs/react-postprocessing) for the world
- A plain 2D canvas for the title screen
- `next/og` for the link preview image

## Where things live

| Path | Contents |
|---|---|
| `app/page.tsx` | Title screen, and the switch into the world |
| `components/title/`, `lib/title/` | Title screen background and alien ships |
| `components/world/worldConfig.ts` | **Project data**: levels, descriptions, stacks, links, collectibles. The world and `/dev` both read it |
| `components/world/` | The 3D world: character, camera, dioramas, level card, HUD |
| `lib/world/districts.ts` | The map: districts, project plots, and where roads, gates, bots and landmarks go |
| `lib/world/` | World palette, per-frame game feel state, game state store |
| `app/(site)/` | `/dev` and `/about`, with their shared nav and footer |
| `lib/og/`, `assets/fonts/` | Link preview image and its fonts (SIL Open Font Licence, included) |

To add a project, add an entry to `WORLD_NODES` in `worldConfig.ts` and a diorama in `components/world/diorama/`. Give it a `district` and it takes the next free plot there, with its road and beacon. Each district has six plots. For something not released yet, set `status` (such as "In development") and add a 16:10 screenshot to `public/projects/` as its `image`. Array order sets the level numbers and the order plots fill up.

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No environment variables are needed.

Before pushing, check the production build:

```bash
npx tsc --noEmit
npm run build
```

## Deployment

Deployed on [Vercel](https://vercel.com).

## Licence

Code: MIT, see [LICENSE.md](LICENSE.md). Fonts in `assets/fonts/`: SIL Open Font Licence, see the licence files beside them.
