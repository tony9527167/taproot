# Project Context

## Coding style

- Format TypeScript, TSX, CSS, JavaScript and HTML with the project's Prettier configuration (`esbenp.prettier-vscode`) before saving.
- Use UTF-8 encoding, LF line endings, and descriptive English names. Keep the spelling dictionary minimal.
- Name function parameters after the domain meaning of their arguments, using consistent terminology at call sites and inside functions (for example, `id`, `displayName`, and `groupName`).
- Keep authored source files below 500 lines and functions below 100 lines; split by responsibility. Change generators or module boundaries for generated code instead of manually splitting generated output.
- Prefer YAML configuration whenever the tool supports it, including cspell configuration.
- Separate logical groups of statements with blank lines, such as validation, data preparation, transformation, state updates, and returns. Keep closely related statements together so source code is easy to read and maintain.
- Keep tests readable for humans: use blank lines between setup, actions, and assertions, and between test cases, lifecycle hooks, and helper functions. Keep closely related statements together; follow the existing `*.test.ts` style in `*.test.tsx` files as well.

## TypeScript and JavaScript

- Always use braces for `if`, `else if`, and `else` bodies, including single statements. Put body statements and closing braces on separate lines; do not put an `if` body on the same line as its condition or omit braces.

- Keep strict type checking enabled and align module resolution and imports with the target runtime. Follow the existing module system, runtime version, npm scripts, and lock file.
- Use `import type` for type-only dependencies. Define shared contracts once in their owning module and derive related types from those contracts instead of maintaining duplicate interfaces or parallel field lists.
- Use explicit types at module boundaries and useful inference inside implementations. Narrow unknown values before use; avoid `any` and forced casts that hide contract errors.
- Validate external data and configuration at runtime, including imported JSON and query parameters; type assertions do not validate data.
- Keep asynchronous failures observable: await or return promises, or handle them explicitly through a supported lifecycle. Use typed errors or explicit result variants for expected failures and preserve useful diagnostic context.
- Keep browser dependencies separate from build scripts and other runtime entry points. Keep reusable logic independent of runtime entry points.
- Check JavaScript with the configured lint/build/test tools; do not assume TypeScript checks cover it.

## Web architecture and lifecycle

- Separate route/page composition, reusable UI components, API access, domain logic, storage, and platform integrations. Extract cohesive hooks for complex stateful behavior.
- Use the existing Preact components, styling system, and libraries before introducing new infrastructure or parallel implementations.
- Keep component props and callbacks typed. Separate local UI state from shared application/settings state and use shared providers where appropriate.
- Centralize shared constants, meaningful duration units, labels, and enum-to-option mappings. Localize user-facing text through the existing translation system.
- When adding APIs, centralize client creation, authentication headers, and common response/error handling. Reuse generated contracts where available.
- Keep browser-only APIs within browser boundaries; guard access if server rendering or static generation is introduced.
- Handle loading, empty, success, and failure states explicitly with safe, consistent error messages.
- Keep hook dependencies explicit. Clean up listeners, sockets, timers, and temporary resources when inputs change or components unmount.
- Keep responsive layouts and navigation consistent across routes and screen sizes.
- If authentication is introduced, keep redirects and session cleanup consistent; client-side checks do not replace backend authorization.

## Engineering workflow and verification

- Preserve behavior during refactoring and keep unrelated formatting out of changes. Generate derived code from its source definitions instead of editing generated output.
- Keep build artifacts and secrets out of Git and never log credentials. Keep documentation aligned with behavior and reproducible build commands.
- Maintain a version-controlled pre-commit hook and document activation after cloning. Run spelling, formatting, and staged whitespace checks in the hook and block commits when checks fail.
- Run applicable checks through the existing scripts: `npm run type:check`, `npm run lint`, `npm run format:check`, `npm run cspell:check`, `npm run test:run`, and `npm run build`. Follow local testing policies and run affected tests.
- Verify changed forms, navigation, and responsive behavior in the browser; verify authentication flows when changed. Report passed, failed, and unavailable checks separately, and distinguish source/build checks from browser verification.

## Design and interaction

- When a reference app is provided, inspect its actual implementation before designing the flow. Reuse relevant interaction patterns while adapting the layout to the target platform.
- Reuse established layouts and interaction patterns for similar UI, including navigation placement, button styling, and focus behavior. Place settings subpage back buttons at the top left, before the title.
- Keep settings consistent: group related items under short section titles; use an icon, text, current value when relevant, and a navigation indicator for items that open another view.
- Keep settings pages focused on actions. Open forms and searchable pickers in a modal or dedicated view instead of displaying every field inline.
- Use short shared search placeholders such as "Search" when the surrounding view identifies the content; avoid content-specific variants. Display read-only detail fields as key-value pairs on the same row, allowing long values to wrap.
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
