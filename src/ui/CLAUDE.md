# src/ui — iOS-style visual system

Shared presentational components and theming. iOS Human Interface Guidelines look,
implemented on **both** platforms (Android too).

## Rules
- Follow patterns from the Expo **expo-native-ui** / **expo-design-system** skills;
  reuse the template's `src/components/themed-text.tsx`, `themed-view.tsx`, `theme.ts`.
- Respect light/dark via `use-color-scheme` / `use-theme` hooks.
- Keep components pure/presentational — no alarm or location side effects here.
- 60 FPS: `FlashList` for lists, `expo-image` for images, Reanimated for animation.

## Stitch → code workflow
- Generate screen mockups with the **Stitch** MCP (design tool).
- Translate mockups into components here; keep spacing/typography tokens in `theme.ts`.
- Do not hardcode colors — use semantic theme tokens.
