# Project Context

## Coding style

- Format CSS, JavaScript and HTML with Prettier (`esbenp.prettier-vscode`) before saving.
- Keep tests readable for humans: use blank lines between setup, actions, and assertions, and between test cases, lifecycle hooks, and helper functions. Keep closely related statements together; follow the existing `*.test.ts` style in `*.test.tsx` files as well.

## Design and interaction

- When a reference app is provided, inspect its actual implementation before designing the flow. Reuse relevant interaction patterns while adapting the layout to the target platform.
- Keep settings consistent: group related items under short section titles; use an icon, text, current value when relevant, and a navigation indicator for items that open another view.
- Keep settings pages focused on actions. Open forms and searchable pickers in a modal or dedicated view instead of displaying every field inline.
- Keep similar interactions consistent and use generic action labels wherever the surrounding context makes the action clear: use "Save" instead of "Save xxx", and "Yes" or "Confirm" instead of "Remove all xxx". Put action-specific details in the surrounding title or description, and reuse shared components and translation keys rather than creating special cases.
- Keep operation feedback non-blocking. After an action succeeds or fails, dismiss its confirmation UI and show an automatically disappearing notification or hint; do not require an extra "OK" or acknowledgment. Keep failed operations retryable.
- Ask for information only when needed. For imports, select the file first and request a password only if the file is encrypted.
- Optional features must remain optional in the UI and implementation. For optional encryption, allow a blank password and explain its effect briefly beside the field.
- Select inputs with more than 5 options must be searchable.
- Search by stable codes and recognizable names, including supported UI languages and native aliases where available, regardless of the current display language.
- Make list options easy to distinguish with relevant metadata. For regions, show the flag, localized name, two-letter region code, currency code, and selected state.
- Support mouse and keyboard selection, visible focus, empty results, cancellation, and focus restoration. Search text alone must not change the saved selection.
- Preview destructive imports and confirm replacement before saving. Preserve current data and retryable drafts when validation or persistence fails.
- Avoid silently truncating or rounding financial input. Preserve stored precision when editing existing data unless a change is explicitly intended.

## Reference code and comments

- Carry over applicable comments that explain business rules, boundaries, or design decisions when adapting reference code. Keep them accurate for the adapted implementation.
- Describe the rule directly; omit comparison wording such as "as in iOS." Keep concrete source attribution and regeneration instructions for generated data.
- Use an explicit, reproducible source for shared domain metadata, such as currency precision, rather than relying on platform-dependent defaults.
