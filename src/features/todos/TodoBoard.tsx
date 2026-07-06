import { type PointerEvent } from "react";
import { TodoListCard } from "./TodoListCard";
import { type TodoList } from "../../types/todo";

type TodoBoardProps = {
  deleteListId: string | null;
  draggedItemId: string | null;
  draggedListId: string | null;
  dragOverItemId: string | null;
  dragOverListId: string | null;
  lists: TodoList[];
  onAddItem: (listId: string) => void;
  onClearCompleted: (listId: string) => void;
  onConfirmDeleteList: () => void;
  onCancelDeleteList: () => void;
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
  onNewList: () => void;
  onPrint: () => void;
  onPrintSelectionChanged: (listId: string, selected: boolean) => void;
  onTitleBlur: () => void;
  onTitleChanged: (listId: string, title: string) => void;
  onToggleItem: (listId: string, itemId: string) => void;
  onUndo: () => void;
  printSelectedIds: Set<string>;
  saveStatus: string;
  undoDisabled: boolean;
};

export function TodoBoard({
  deleteListId,
  draggedItemId,
  draggedListId,
  dragOverItemId,
  dragOverListId,
  lists,
  onAddItem,
  onCancelDeleteList,
  onClearCompleted,
  onConfirmDeleteList,
  onDeleteItem,
  onDeleteListRequested,
  onItemBlur,
  onItemEnter,
  onItemPointerDown,
  onItemTextChanged,
  onListPointerDown,
  onNewList,
  onPrint,
  onPrintSelectionChanged,
  onTitleBlur,
  onTitleChanged,
  onToggleItem,
  onUndo,
  printSelectedIds,
  saveStatus,
  undoDisabled,
}: TodoBoardProps) {
  return (
    <div className="screen-app app-shell">
      <header className="app-header">
        <div className="brand-block">
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          <div>
            <h1>Mminute Todoist</h1>
            <p>{saveStatus}</p>
          </div>
        </div>
        <div className="top-toolbar">
          <button className="primary-button" onClick={onNewList} type="button">
            New List
          </button>
          <button
            className="secondary-button"
            disabled={printSelectedIds.size === 0}
            onClick={onPrint}
            type="button"
          >
            Print Selected
          </button>
          <button
            className="secondary-button"
            disabled={undoDisabled}
            onClick={onUndo}
            type="button"
          >
            Undo
          </button>
        </div>
      </header>

      <main className="app-main">
        {lists.length === 0 ? (
          <section className="empty-state">
            <h2>No todo lists yet</h2>
            <p>Create a list to start building printable todo sheets.</p>
          </section>
        ) : (
          <div className="todo-board-grid">
            {lists.map((list, index) => (
              <TodoListCard
                draggedItemId={draggedItemId}
                dragOverItemId={dragOverItemId}
                isDragging={draggedListId === list.id}
                isDropTarget={dragOverListId === list.id}
                isPrintSelected={printSelectedIds.has(list.id)}
                key={list.id}
                list={list}
                listIndex={index}
                onAddItem={onAddItem}
                onClearCompleted={onClearCompleted}
                onDeleteItem={onDeleteItem}
                onDeleteListRequested={onDeleteListRequested}
                onItemBlur={onItemBlur}
                onItemEnter={onItemEnter}
                onItemPointerDown={onItemPointerDown}
                onItemTextChanged={onItemTextChanged}
                onListPointerDown={onListPointerDown}
                onPrintSelectionChanged={onPrintSelectionChanged}
                onTitleBlur={onTitleBlur}
                onTitleChanged={onTitleChanged}
                onToggleItem={onToggleItem}
              />
            ))}
          </div>
        )}
      </main>

      {deleteListId ? (
        <div className="modal-backdrop" role="presentation">
          <section
            aria-labelledby="delete-list-title"
            aria-modal="true"
            className="confirm-modal"
            role="dialog"
          >
            <h2 id="delete-list-title">Delete todo list?</h2>
            <p>This removes the list and its items. You can undo it afterward.</p>
            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={onCancelDeleteList}
                type="button"
              >
                Cancel
              </button>
              <button
                className="danger-button"
                onClick={onConfirmDeleteList}
                type="button"
              >
                Delete
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
