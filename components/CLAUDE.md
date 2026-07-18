# components/

Router for `components/`. See `mirenta-website/AGENTS.md` for shared conventions (Server Components by default, shadcn CLI rule, dark mode forced off in `theme-provider.tsx`).

- **`auth/`** — see leaf `CLAUDE.md`; `or-divider.tsx` is currently dead code.
- **`contacts/`**, **`knowledge/`** — see leaf `CLAUDE.md`s for the data/call chain each component expects (which `lib/api/*` or `lib/<feature>/actions.ts` function feeds it).
- **`landing/`**, **`shared/`** — component names are self-explanatory; nothing beyond what `AGENTS.md` already covers.
- **`ui/`** — see leaf `CLAUDE.md`; generated shadcn/radix primitives, never hand-edited.
