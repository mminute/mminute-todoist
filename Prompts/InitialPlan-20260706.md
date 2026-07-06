# Desktop Todo List Printer Application Plan

Date: 2026-07-06

## Goal

Build a Tauri desktop todo list application in TypeScript, React, and Rust. The application should let users manage multiple todo lists in a two-column board and print selected lists onto portrait 8.5"x11" sheets divided into four equal quadrants.

This plan is based on the initial prompt, follow-up interview, the starter app in `/Users/masonjennings/code/mminute-todoist`, and the visual/style reference in `/Users/masonjennings/code/mminute-project-management`.

## Implementation Boundary

All implementation changes for this project must be made only within `/Users/masonjennings/code/mminute-todoist`.

Do not edit `/Users/masonjennings/code/mminute-project-management` or any other sibling directory under `/Users/masonjennings/code`. The project-management app may be inspected as read-only reference material for visual style, interaction patterns, and implementation ideas, but it must not be modified.

## Clarified Product Decisions

- Todo lists should persist locally between app launches.
- Storage should be application-managed; users do not need to manage files directly.
- Recommended persistence: an app-managed JSON file in the Tauri app data directory.
- The main screen should be a two-column board showing multiple todo lists at once.
- The first screen should be the board plus a top toolbar, not a navigation-heavy shell.
- Toolbar actions for the first version:
  - New List
  - Print Selected
  - Undo
- `Print Selected` should be disabled when no lists are selected.
- A single `New List` button should live at the top of the board.
- New lists should be appended to the bottom of the board.
- New lists should start with a placeholder title and one blank item focused for typing.
- Todo list titles are edited inline.
- Todo list titles are not required for printing.
- Todo items support multiline text.
- In a todo item editor:
  - `Enter` creates a blank item below and leaves current text unchanged.
  - `Shift+Enter` inserts a newline into the current item.
- There should also be a `+` icon button at the bottom of each list to add an item.
- Blank items should be removed when the user leaves them.
- Todo items can be completed and should show checked state plus strikethrough on screen.
- Completed items should also print with a checkmark at the left and strikethrough text.
- Todo items should be deletable without confirmation.
- Deleting an entire todo list should require confirmation.
- The clear-completed button should be visible only when the list has completed items.
- Clear-completed immediately removes completed items from that list.
- Destructive actions should be undoable through an undo stack.
- Undo scope is destructive actions only:
  - delete todo list
  - delete todo item
  - clear completed items
- Undo should use standard shortcuts:
  - macOS: `Cmd+Z`
  - Windows/Linux: `Ctrl+Z`
- Redo is not required.
- Todo items should be draggable/reorderable, including completed items.
- Todo lists should also be draggable/reorderable.
- Print selection should be controlled by a checkbox on each list.
- Print selection state should reset when the app launches and after printing completes.
- If more than four lists are selected, printing should create additional pages.
- Printed list order should match board order, filling page quadrants left-to-right, top-to-bottom.
- Printing should generate a print-only layout when the user clicks Print.
- If a selected list cannot fit even after applying the print fitting rules, show a red outline error state on the printed sheet but still allow printing.
- Empty selected lists should still print.
- Empty items should not be saved, so printed lists generally should not contain blank saved items.

## Existing Project State

The todo app is currently a fresh Tauri/Vite React starter:

- `src/App.tsx` contains the default Tauri greeting example.
- `src/App.css` contains default starter styling.
- `src-tauri/src/lib.rs` and `src-tauri/src/main.rs` contain the starter Rust command setup.
- `src-tauri/capabilities/default.json` currently grants `core:default` and `opener:default`.
- No todo domain model, storage commands, board UI, or print UI exists yet.

The project directory does not appear to be an independent git repository at the time of inspection.

## Visual Direction

The todo app should feel visually cohesive with `mminute-project-management` without copying its full navigation model.

Reference characteristics to reuse:

- Warm neutral app background: `#f3f1ec`
- Light panels/cards: `#fbfaf7` and white inputs
- Muted borders: `#d7d2c7`, `#c9c3b8`, `#d2ccc1`
- Primary teal: `#1f4e5f`
- Primary hover teal: `#173f4d`
- Focus ring: teal border with pale blue outline, similar to `#327083` and `#b9d8df`
- Danger red: approximately `#9f2f2f`
- Compact 8px border radius
- Dense, work-focused layout
- Header/toolbar with restrained controls
- Buttons and inputs consistent with the reference app's `.primary-button`, `.secondary-button`, `.danger-button`, and `.icon-button` patterns

Todo-specific layout:

- Use a simple app shell:
  - full-height app container
  - compact top toolbar
  - scrollable board workspace
- Use a two-column board grid with responsive constraints:
  - two columns on desktop/tablet widths
  - likely one column on narrow mobile-sized windows for usability
- Todo lists should be cards because they are repeated individual items.
- Avoid nested cards inside list cards.

## Proposed Data Model

TypeScript domain types:

```ts
type TodoAppFileV1 = {
  schemaVersion: 1;
  lists: TodoList[];
  createdAt: string;
  updatedAt: string;
};

type TodoList = {
  id: string;
  title: string;
  items: TodoItem[];
  createdAt: string;
  updatedAt: string;
};

type TodoItem = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};
```

Notes:

- List order is represented by array order.
- Item order is represented by array order.
- Print selection is UI-only state and is not persisted.
- Undo stack is UI-only state and is not persisted.
- Empty item text is pruned on blur before persistence.
- List title may be empty; the UI shows placeholder text rather than persisting a fake title.

Rust should mirror this schema with `serde` structs and normalize loaded data.

## Persistence Plan

Use Rust/Tauri commands to manage one JSON file in the application data directory.

Proposed file:

- App data directory: resolved through Tauri's path APIs.
- File name: `todo-lists.json`.

Rust commands:

- `load_todo_data() -> Result<TodoAppFile, String>`
  - Ensure app data directory exists.
  - If no data file exists, create an empty v1 file.
  - Read JSON.
  - Normalize schema and missing fields.
  - Return data to React.
- `save_todo_data(data: TodoAppFile) -> Result<(), String>`
  - Normalize before writing.
  - Write atomically using a temporary file and rename.

Frontend API wrapper:

- `src/lib/api.ts`
  - `loadTodoData()`
  - `saveTodoData(data)`

Autosave:

- Most edits update React state immediately.
- Persistence is debounced, likely 500-700ms to match the reference app's `600ms` board save behavior.
- Blur from title/item inputs flushes any pending save immediately.
- App unmount should also attempt to flush pending data.
- Save status can be lightweight, for example "Saved", "Saving...", or "Unable to save".

## Undo Plan

Undo should cover destructive operations only.

Represent each undoable action as a small command record:

```ts
type UndoAction =
  | { kind: "restore-list"; list: TodoList; index: number }
  | { kind: "restore-item"; listId: string; item: TodoItem; index: number }
  | { kind: "restore-cleared-items"; listId: string; items: IndexedTodoItem[] };

type IndexedTodoItem = {
  item: TodoItem;
  index: number;
};
```

Behavior:

- Deleting a list pushes `restore-list`.
- Deleting an item pushes `restore-item`.
- Clearing completed pushes `restore-cleared-items`.
- Undo restores data and persists immediately.
- Undo button is disabled when the stack is empty.
- Standard `Cmd+Z` / `Ctrl+Z` handler triggers undo.
- Redo is intentionally omitted.
- Non-destructive actions do not enter the undo stack:
  - text edits
  - completion toggles
  - list creation
  - list reorder
  - item reorder

Open implementation decision:

- If a list is deleted, then restored, it should return to its original index.
- If an item is restored and its parent list no longer exists, no-op and surface a status message. This edge case can only happen through unusual sequences after list deletion/undo interactions.

## Drag and Drop Plan

The reference app currently uses native drag/pointer behavior and does not add a drag-and-drop dependency.

Recommendation for this app:

- Start with native pointer/drag logic to stay aligned with the reference app and avoid new dependencies.
- Keep drag state isolated in hooks/components so a library can be introduced later if keyboard-accessible drag-and-drop or touch behavior becomes a product requirement.

Needed drag behaviors:

- Drag entire todo lists to reorder the board.
- Drag todo items to reorder within the same list.
- Completed items remain draggable.
- Show clear visual drag state:
  - dragging opacity
  - drop indicator or target outline
  - stable card dimensions to avoid layout shift

For v1, this plan does not include moving todo items between lists unless requested later. The clarified requirement was rearranging items, not cross-list transfer.

## Component Plan

Proposed frontend structure:

- `src/App.tsx`
  - bootstraps data loading
  - owns top-level app state
  - handles autosave, undo stack, print selection reset
- `src/types/todo.ts`
  - shared TypeScript domain types
- `src/lib/api.ts`
  - Tauri command wrappers
- `src/lib/todoModel.ts`
  - pure helpers for creating ids, timestamps, normalizing, adding/removing/reordering
- `src/lib/printLayout.ts`
  - pure print fitting calculations
- `src/features/todos/TodoBoard.tsx`
  - toolbar and two-column list board
- `src/features/todos/TodoListCard.tsx`
  - list title, print checkbox, clear-completed button, delete list button, item list, add item button
- `src/features/todos/TodoItemRow.tsx`
  - checkbox, multiline editor, drag handle, delete item button
- `src/features/print/PrintSheets.tsx`
  - print-only DOM layout

CSS:

- Replace starter CSS with app-specific styles in `src/App.css`, or split into feature CSS only if it becomes large.
- Include `@media print` rules in the main CSS for the print-only layout.

## Interaction Details

Board:

- Header toolbar contains:
  - brand/title area
  - `New List`
  - `Print Selected`
  - `Undo`
  - optional save status text
- Main content shows a two-column grid of todo list cards.
- Empty board should still show the toolbar and a restrained empty state.

List card:

- Top-right controls:
  - print selection checkbox
  - clear completed icon/button, visible only if completed items exist
  - delete list icon/button
- Title is an inline input with placeholder text.
- Item list is ordered and draggable.
- Bottom `+` icon adds a blank item and focuses it.

Item row:

- Checkbox toggles completed state.
- Textarea supports multiline text.
- Completed state applies strikethrough.
- Delete removes immediately and pushes undo action.
- `Enter` creates a blank item below.
- `Shift+Enter` inserts a newline.
- Blur removes blank items and flushes save.

Delete list confirmation:

- Use a simple in-app modal for consistency and control, or `window.confirm` for first implementation speed.
- Recommendation: implement a small in-app confirmation modal styled like the reference app.

## Printing Plan

High-level behavior:

- When `Print Selected` is clicked:
  - Build selected lists from current board order.
  - Render a print-only DOM layout.
  - Wait for layout measurement.
  - Apply fitting rules.
  - Call `window.print()`.
  - Reset selected-for-print state after print completes or after returning from print.

Pages:

- Use portrait letter pages: 8.5in x 11in.
- Each page contains four equal quadrants:
  - top-left
  - top-right
  - bottom-left
  - bottom-right
- Draw divider lines:
  - one vertical line at page center
  - one horizontal line at page center
- Selected lists fill quadrants left-to-right, top-to-bottom.
- More than four lists create additional pages.

Print CSS:

```css
@page {
  size: letter portrait;
  margin: 0;
}

@media print {
  .screen-app {
    display: none;
  }

  .print-root {
    display: block;
  }
}
```

The on-screen app should hide print sheets outside print mode.

Fitting algorithm:

1. Render each quadrant with:
   - fixed printable quadrant dimensions
   - title at the top
   - items below title
   - default item font size
   - one-column item flow
2. Measure whether content fits vertically.
3. If it does not fit, reduce item font size stepwise or by binary search down to 10pt.
4. If one-column content still does not fit at 10pt:
   - switch that list to two columns
   - restore default item font size
   - distribute items by order into two columns
5. Measure two-column layout.
6. If needed, reduce item font size down to 10pt.
7. If it still does not fit, mark the containing sheet with the red outline error state.

Multiline items:

- Printed item text wraps naturally.
- Measurement uses wrapped height, not just item count.
- Completed printed items show a checkmark and strikethrough.

Important implementation detail:

- Because browser print layout measurement can be sensitive, fitting should happen against actual DOM nodes using refs after render, not by estimating text height only from character counts.

## Tauri/Rust Plan

Rust modules to add:

- `src-tauri/src/domain/mod.rs`
- `src-tauri/src/domain/todo_file.rs`
- `src-tauri/src/fs/mod.rs`
- `src-tauri/src/fs/atomic_write.rs`
- `src-tauri/src/commands/mod.rs`
- `src-tauri/src/commands/todos.rs`

`lib.rs` changes:

- Register new commands in `invoke_handler`.
- Keep `tauri_plugin_opener` unless removed later.

Potential Tauri capability changes:

- If commands only use app data paths internally, extra filesystem plugin permissions may not be required.
- If using Tauri path APIs from Rust, keep permissions minimal.

Rust responsibilities:

- Generate default empty file if missing.
- Validate and normalize incoming data.
- Preserve array ordering.
- Maintain schema version.
- Atomic writes.
- Return clear error messages to the frontend.

## Testing and Verification Plan

Minimum checks:

- `pnpm build`
- Rust compile through Tauri build path if feasible:
  - `pnpm tauri build` may be slower and platform-dependent.
  - At minimum, run TypeScript build and any Rust checks available locally.

Recommended code tests:

- Add pure TypeScript tests only if the project gets a test runner.
- Without a test runner, keep print fitting helpers pure enough for easy future tests.

Manual verification:

- App launches and loads empty state.
- New List appends a list at the bottom and focuses the first blank item.
- Title edits autosave.
- Item edits autosave.
- Blur flushes pending saves.
- Blank item is removed on blur.
- `Enter` creates a blank item below.
- `Shift+Enter` creates a newline.
- Completed item shows check plus strikethrough.
- Completed item remains draggable.
- Item delete is immediate and undo restores it.
- List delete shows confirmation and undo restores it.
- Clear completed is visible only with completed items and undo restores cleared items.
- List drag reorder persists.
- Item drag reorder persists.
- Print checkbox selection does not persist after relaunch.
- `Print Selected` is disabled with no selected lists.
- Printing one to four lists creates one sheet.
- Printing more than four lists creates multiple sheets.
- Print order matches board order.
- Completed printed items show checkmark plus strikethrough.
- Long multiline items wrap.
- Font size reduces before switching to two columns.
- Two-column fallback happens at 10pt minimum.
- Red outline appears when content still cannot fit, and printing is still allowed.

## Implementation Phases

### Phase 1: Foundation

- Replace starter React UI with app shell, toolbar, and empty board.
- Add todo TypeScript types and pure model helpers.
- Add Rust JSON persistence commands.
- Add frontend API wrappers.
- Implement app data load/save flow.
- Establish visual tokens from the project-management app.

### Phase 2: Core Todo Editing

- Create list card UI.
- Add new list behavior.
- Inline title editing with debounced autosave and blur flush.
- Add item editing with multiline support.
- Implement `Enter` and `Shift+Enter` behavior.
- Add item completion state and strikethrough styling.
- Add delete item and delete list confirmation.
- Add clear-completed button visibility and behavior.

### Phase 3: Undo

- Add destructive-action undo stack.
- Wire Undo toolbar button.
- Wire `Cmd+Z` / `Ctrl+Z`.
- Ensure undo persists restored state.

### Phase 4: Drag and Drop

- Implement list reorder.
- Implement item reorder within each list.
- Add drag affordances and drop indicators.
- Verify no layout shift or accidental text editing conflicts.

### Phase 5: Print Selection and Print Layout

- Add print selection checkboxes.
- Add `Print Selected` enable/disable behavior.
- Build print-only sheet layout.
- Add letter portrait page CSS and quadrant divider lines.
- Implement multi-page generation.
- Reset selection after print.

### Phase 6: Print Fitting and Error State

- Add DOM measurement-based fitting pass.
- Implement item font-size reduction to 10pt minimum.
- Implement two-column fallback.
- Implement red outline sheet error state.
- Verify multiline item wrapping and completed item styling in print.

### Phase 7: Polish and Verification

- Align spacing, typography, buttons, borders, and focus states with reference app.
- Add save/error status handling.
- Run build checks.
- Manually verify core workflows and print behavior.

## Open Questions Deferred Until Review

- Should item drag-and-drop allow moving items between lists later? Current plan is reorder within the same list only.
- Should list deletion confirmation be a custom modal or native confirmation? Recommendation is custom modal for visual cohesion.
- Should native drag/drop remain the long-term approach, or should we add a focused DnD library if keyboard/touch drag behavior becomes important?
