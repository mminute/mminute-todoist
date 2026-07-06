import { type KeyboardEvent, type PointerEvent } from "react";
import { type TodoItem } from "../../types/todo";

type TodoItemRowProps = {
  isDragging: boolean;
  isDropTarget: boolean;
  item: TodoItem;
  itemIndex: number;
  listId: string;
  onBlur: (listId: string, itemId: string) => void;
  onDelete: (listId: string, itemId: string) => void;
  onItemEnter: (listId: string, itemId: string) => void;
  onItemPointerDown: (
    event: PointerEvent<HTMLDivElement>,
    listId: string,
    itemId: string,
  ) => void;
  onTextChanged: (listId: string, itemId: string, text: string) => void;
  onToggle: (listId: string, itemId: string) => void;
};

export function TodoItemRow({
  isDragging,
  isDropTarget,
  item,
  itemIndex,
  listId,
  onBlur,
  onDelete,
  onItemEnter,
  onItemPointerDown,
  onTextChanged,
  onToggle,
}: TodoItemRowProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }

    event.preventDefault();
    onItemEnter(listId, item.id);
  }

  return (
    <div
      className={[
        "todo-item-row",
        "todo-draggable",
        item.completed ? "todo-item-row-completed" : "",
        isDragging ? "todo-dragging" : "",
        isDropTarget ? "todo-drop-target" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-item-id={item.id}
      onPointerDown={(event) => onItemPointerDown(event, listId, item.id)}
    >
      <span
        aria-label={`Drag item ${itemIndex + 1}`}
        className="drag-handle item-drag-handle"
        role="button"
        tabIndex={0}
        title="Drag item"
      >
        ::
      </span>
      <input
        aria-label={`Mark item ${itemIndex + 1} complete`}
        checked={item.completed}
        className="todo-checkbox"
        onChange={() => onToggle(listId, item.id)}
        type="checkbox"
      />
      <textarea
        aria-label={`Todo item ${itemIndex + 1}`}
        className="todo-item-input"
        data-focus-item-id={item.id}
        onBlur={() => onBlur(listId, item.id)}
        onChange={(event) => onTextChanged(listId, item.id, event.currentTarget.value)}
        onKeyDown={handleKeyDown}
        rows={1}
        value={item.text}
      />
      <button
        aria-label={`Delete item ${itemIndex + 1}`}
        className="icon-button todo-item-delete"
        onClick={() => onDelete(listId, item.id)}
        title="Delete item"
        type="button"
      >
        x
      </button>
    </div>
  );
}
