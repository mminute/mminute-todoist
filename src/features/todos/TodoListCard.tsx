import { type PointerEvent } from "react";
import { TodoItemRow } from "./TodoItemRow";
import { type TodoList } from "../../types/todo";

type TodoListCardProps = {
  draggedItemId: string | null;
  dragOverItemId: string | null;
  isDragging: boolean;
  isDropTarget: boolean;
  isPrintSelected: boolean;
  list: TodoList;
  listIndex: number;
  onAddItem: (listId: string) => void;
  onClearCompleted: (listId: string) => void;
  onDeleteItem: (listId: string, itemId: string) => void;
  onDeleteListRequested: (listId: string) => void;
  onItemBlur: (listId: string, itemId: string) => void;
  onItemEnter: (listId: string, itemId: string) => void;
  onItemPointerDown: (
    event: PointerEvent<HTMLDivElement>,
    listId: string,
    itemId: string,
  ) => void;
  onItemTextChanged: (listId: string, itemId: string, text: string) => void;
  onListPointerDown: (
    event: PointerEvent<HTMLElement>,
    listId: string,
  ) => void;
  onPrintSelectionChanged: (listId: string, selected: boolean) => void;
  onTitleBlur: () => void;
  onTitleChanged: (listId: string, title: string) => void;
  onToggleItem: (listId: string, itemId: string) => void;
};

export function TodoListCard({
  draggedItemId,
  dragOverItemId,
  isDragging,
  isDropTarget,
  isPrintSelected,
  list,
  listIndex,
  onAddItem,
  onClearCompleted,
  onDeleteItem,
  onDeleteListRequested,
  onItemBlur,
  onItemEnter,
  onItemPointerDown,
  onItemTextChanged,
  onListPointerDown,
  onPrintSelectionChanged,
  onTitleBlur,
  onTitleChanged,
  onToggleItem,
}: TodoListCardProps) {
  const completedCount = list.items.filter((item) => item.completed).length;

  return (
    <section
      aria-label={list.title.trim() || `Todo list ${listIndex + 1}`}
      className={[
        "todo-list-card",
        "todo-draggable",
        isDragging ? "todo-dragging" : "",
        isDropTarget ? "todo-drop-target" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-list-id={list.id}
      onPointerDown={(event) => onListPointerDown(event, list.id)}
    >
      <header className="todo-list-header">
        <span
          aria-label={`Drag todo list ${listIndex + 1}`}
          className="drag-handle list-drag-handle"
          role="button"
          tabIndex={0}
          title="Drag list"
        >
          ::
        </span>
        <label className="print-select-label">
          <input
            checked={isPrintSelected}
            onChange={(event) =>
              onPrintSelectionChanged(list.id, event.currentTarget.checked)
            }
            type="checkbox"
          />
          <span>Print</span>
        </label>
        <div className="todo-list-actions">
          {completedCount > 0 ? (
            <button
              className="secondary-button compact-button"
              onClick={() => onClearCompleted(list.id)}
              type="button"
            >
              Clear checked
            </button>
          ) : null}
          <button
            aria-label="Delete todo list"
            className="icon-button danger-icon-button"
            onClick={() => onDeleteListRequested(list.id)}
            title="Delete list"
            type="button"
          >
            x
          </button>
        </div>
      </header>

      <input
        aria-label="Todo list title"
        className="todo-list-title-input"
        onBlur={onTitleBlur}
        onChange={(event) => onTitleChanged(list.id, event.currentTarget.value)}
        placeholder="Untitled List"
        value={list.title}
      />

      <div className="todo-items" role="list">
        {list.items.map((item, itemIndex) => (
          <TodoItemRow
            isDragging={draggedItemId === item.id}
            isDropTarget={dragOverItemId === item.id}
            item={item}
            itemIndex={itemIndex}
            key={item.id}
            listId={list.id}
            onBlur={onItemBlur}
            onDelete={onDeleteItem}
            onItemEnter={onItemEnter}
            onItemPointerDown={onItemPointerDown}
            onTextChanged={onItemTextChanged}
            onToggle={onToggleItem}
          />
        ))}
      </div>

      <button
        aria-label="Add todo item"
        className="icon-button add-item-button"
        onClick={() => onAddItem(list.id)}
        title="Add item"
        type="button"
      >
        +
      </button>
    </section>
  );
}
