# components/shared/

- **`theme-provider.tsx`** — beyond forcing light mode (already noted in `AGENTS.md`), it also wires a `ThemeHotkey` that listens for a bare `d` keypress (ignored while typing in an input/textarea/select) and calls `setTheme`. Because `forcedTheme="light"` is set on the provider, `resolvedTheme` stays pinned to light regardless — the hotkey's `setTheme` call has no visible effect in this app as currently configured. Leave it alone unless you're intentionally re-enabling dark mode (in which case also drop `forcedTheme`).
