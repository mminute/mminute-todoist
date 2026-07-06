import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import "./App.css";
import { PrintSheets } from "./features/print/PrintSheets";
import { TodoBoard } from "./features/todos/TodoBoard";
import { loadTodoData, saveTodoData } from "./lib/api";
import { printCurrentWebview } from "./lib/nativePrint";
import {
  createEmptyTodoData,
  createTodoItem,
  createTodoList,
  normalizeTodoData,
  pruneBlankItems,
  reorderArray,
  timestamp,
  touchData,
} from "./lib/todoModel";
import {
  type TodoAppFileV1,
  type TodoList,
  type UndoAction,
} from "./types/todo";

type PersistOptions = {
  debounce?: boolean;
};

type DragSession =
  | {
      isDragging: boolean;
      kind: "list";
      listId: string;
      startX: number;
      startY: number;
    }
  | {
      isDragging: boolean;
      itemId: string;
      kind: "item";
      listId: string;
      startX: number;
      startY: number;
    };

function App() {
  const [data, setData] = useState<TodoAppFileV1 | null>(null);
  const [saveStatus, setSaveStatus] = useState("Loading...");
  const [printSelectedIds, setPrintSelectedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [printLists, setPrintLists] = useState<TodoList[]>([]);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [deleteListId, setDeleteListId] = useState<string | null>(null);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [draggedListId, setDraggedListId] = useState<string | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);
  const [dragOverListId, setDragOverListId] = useState<string | null>(null);
  const [pendingFocusItemId, setPendingFocusItemId] = useState<string | null>(
    null,
  );
  const debouncedSaveTimerRef = useRef<number | null>(null);
  const dragSessionRef = useRef<DragSession | null>(null);
  const pendingSaveRef = useRef<TodoAppFileV1 | null>(null);

  const saveNow = useCallback(async (nextData: TodoAppFileV1) => {
    setSaveStatus("Saving...");

    try {
      await saveTodoData(pruneBlankItems(normalizeTodoData(nextData)));
      setSaveStatus("Saved");
    } catch (error) {
      setSaveStatus(error instanceof Error ? error.message : "Unable to save");
    }
  }, []);

  const flushPendingSave = useCallback(() => {
    if (debouncedSaveTimerRef.current !== null) {
      window.clearTimeout(debouncedSaveTimerRef.current);
      debouncedSaveTimerRef.current = null;
    }

    const pendingSave = pendingSaveRef.current;
    pendingSaveRef.current = null;

    if (pendingSave) {
      void saveNow(pendingSave);
    }
  }, [saveNow]);

  const persistData = useCallback(
    (nextData: TodoAppFileV1, options: PersistOptions = {}) => {
      const normalizedData = normalizeTodoData(touchData(nextData));
      setData(normalizedData);

      if (options.debounce) {
        pendingSaveRef.current = normalizedData;
        setSaveStatus("Changes pending...");

        if (debouncedSaveTimerRef.current !== null) {
          window.clearTimeout(debouncedSaveTimerRef.current);
        }

        debouncedSaveTimerRef.current = window.setTimeout(() => {
          debouncedSaveTimerRef.current = null;
          const pendingSave = pendingSaveRef.current;
          pendingSaveRef.current = null;

          if (pendingSave) {
            void saveNow(pendingSave);
          }
        }, 600);
        return;
      }

      pendingSaveRef.current = null;

      if (debouncedSaveTimerRef.current !== null) {
        window.clearTimeout(debouncedSaveTimerRef.current);
        debouncedSaveTimerRef.current = null;
      }

      void saveNow(normalizedData);
    },
    [saveNow],
  );

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const loadedData = await loadTodoData();

        if (isMounted) {
          setData(normalizeTodoData(loadedData));
          setSaveStatus("Saved");
        }
      } catch (error) {
        if (isMounted) {
          setData(createEmptyTodoData());
          setSaveStatus(error instanceof Error ? error.message : "Unable to load");
        }
      }
    }

    void loadData();

    return () => {
      isMounted = false;
      removePointerDragListeners();
      flushPendingSave();
    };
  }, [flushPendingSave]);

  useEffect(() => {
    if (!pendingFocusItemId) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      const itemInput = document.querySelector<HTMLTextAreaElement>(
        `[data-focus-item-id="${pendingFocusItemId}"]`,
      );
      itemInput?.focus();
      itemInput?.setSelectionRange(itemInput.value.length, itemInput.value.length);
      setPendingFocusItemId(null);
    }, 0);

    return () => window.clearTimeout(focusTimer);
  }, [pendingFocusItemId, data]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const isUndoShortcut =
        event.key.toLowerCase() === "z" && (event.metaKey || event.ctrlKey);

      if (!isUndoShortcut || event.shiftKey || event.altKey) {
        return;
      }

      event.preventDefault();
      handleUndo();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (!data) {
    return (
      <div className="screen-app app-shell">
        <main className="loading-view">Loading todo lists...</main>
      </div>
    );
  }

  const todoData = data;

  function updateData(
    updater: (currentData: TodoAppFileV1) => TodoAppFileV1,
    options: PersistOptions = { debounce: true },
  ) {
    persistData(updater(todoData), options);
  }

  function handleNewList() {
    const list = createTodoList();
    setPendingFocusItemId(list.items[0]?.id ?? null);
    updateData((currentData) => ({
      ...currentData,
      lists: [...currentData.lists, list],
    }));
  }

  function handleTitleChanged(listId: string, title: string) {
    updateData((currentData) => ({
      ...currentData,
      lists: currentData.lists.map((list) =>
        list.id === listId
          ? { ...list, title, updatedAt: timestamp() }
          : list,
      ),
    }));
  }

  function handleItemTextChanged(listId: string, itemId: string, text: string) {
    updateData((currentData) => ({
      ...currentData,
      lists: currentData.lists.map((list) =>
        list.id === listId
          ? {
              ...list,
              items: list.items.map((item) =>
                item.id === itemId
                  ? { ...item, text, updatedAt: timestamp() }
                  : item,
              ),
              updatedAt: timestamp(),
            }
          : list,
      ),
    }));
  }

  function handleInputBlur() {
    flushPendingSave();
  }

  function handleItemBlur(listId: string, itemId: string) {
    updateData(
      (currentData) => ({
        ...currentData,
        lists: currentData.lists.map((list) =>
          list.id === listId
            ? {
                ...list,
                items: list.items.filter(
                  (item) => item.id !== itemId || item.text.trim().length > 0,
                ),
                updatedAt: timestamp(),
              }
            : list,
        ),
      }),
      { debounce: false },
    );
  }

  function handleToggleItem(listId: string, itemId: string) {
    updateData((currentData) => ({
      ...currentData,
      lists: currentData.lists.map((list) =>
        list.id === listId
          ? {
              ...list,
              items: list.items.map((item) =>
                item.id === itemId
                  ? {
                      ...item,
                      completed: !item.completed,
                      updatedAt: timestamp(),
                    }
                  : item,
              ),
              updatedAt: timestamp(),
            }
          : list,
      ),
    }));
  }

  function handleAddItem(listId: string) {
    const item = createTodoItem();
    setPendingFocusItemId(item.id);
    updateData((currentData) => ({
      ...currentData,
      lists: currentData.lists.map((list) =>
        list.id === listId
          ? {
              ...list,
              items: [...list.items, item],
              updatedAt: timestamp(),
            }
          : list,
      ),
    }));
  }

  function handleItemEnter(listId: string, itemId: string) {
    const item = createTodoItem();
    setPendingFocusItemId(item.id);
    updateData((currentData) => ({
      ...currentData,
      lists: currentData.lists.map((list) => {
        if (list.id !== listId) {
          return list;
        }

        const itemIndex = list.items.findIndex((currentItem) => currentItem.id === itemId);
        const nextItems = [...list.items];
        nextItems.splice(itemIndex + 1, 0, item);

        return {
          ...list,
          items: nextItems,
          updatedAt: timestamp(),
        };
      }),
    }));
  }

  function handleDeleteItem(listId: string, itemId: string) {
    const list = todoData.lists.find((currentList) => currentList.id === listId);
    const itemIndex = list?.items.findIndex((item) => item.id === itemId) ?? -1;
    const item = itemIndex >= 0 ? list?.items[itemIndex] : null;

    if (!list || !item || itemIndex < 0) {
      return;
    }

    setUndoStack((currentStack) => [
      ...currentStack,
      { kind: "restore-item", listId, item, index: itemIndex },
    ]);
    updateData(
      (currentData) => ({
        ...currentData,
        lists: currentData.lists.map((currentList) =>
          currentList.id === listId
            ? {
                ...currentList,
                items: currentList.items.filter((currentItem) => currentItem.id !== itemId),
                updatedAt: timestamp(),
              }
            : currentList,
        ),
      }),
      { debounce: false },
    );
  }

  function handleDeleteListRequested(listId: string) {
    setDeleteListId(listId);
  }

  function handleConfirmDeleteList() {
    if (!deleteListId) {
      return;
    }

    const listIndex = todoData.lists.findIndex((list) => list.id === deleteListId);
    const list = todoData.lists[listIndex];

    if (!list || listIndex < 0) {
      setDeleteListId(null);
      return;
    }

    setUndoStack((currentStack) => [
      ...currentStack,
      { kind: "restore-list", list, index: listIndex },
    ]);
    setPrintSelectedIds((currentIds) => {
      const nextIds = new Set(currentIds);
      nextIds.delete(deleteListId);
      return nextIds;
    });
    updateData(
      (currentData) => ({
        ...currentData,
        lists: currentData.lists.filter((currentList) => currentList.id !== deleteListId),
      }),
      { debounce: false },
    );
    setDeleteListId(null);
  }

  function handleClearCompleted(listId: string) {
    const list = todoData.lists.find((currentList) => currentList.id === listId);

    if (!list) {
      return;
    }

    const clearedItems = list.items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.completed);

    if (clearedItems.length === 0) {
      return;
    }

    setUndoStack((currentStack) => [
      ...currentStack,
      { kind: "restore-cleared-items", listId, items: clearedItems },
    ]);
    updateData(
      (currentData) => ({
        ...currentData,
        lists: currentData.lists.map((currentList) =>
          currentList.id === listId
            ? {
                ...currentList,
                items: currentList.items.filter((item) => !item.completed),
                updatedAt: timestamp(),
              }
            : currentList,
        ),
      }),
      { debounce: false },
    );
  }

  function handleUndo() {
    const action = undoStack[undoStack.length - 1];

    if (!action) {
      return;
    }

    setUndoStack((currentStack) => currentStack.slice(0, -1));
    updateData((currentData) => applyUndoAction(currentData, action), {
      debounce: false,
    });
  }

  function handlePrintSelectionChanged(listId: string, selected: boolean) {
    setPrintSelectedIds((currentIds) => {
      const nextIds = new Set(currentIds);

      if (selected) {
        nextIds.add(listId);
      } else {
        nextIds.delete(listId);
      }

      return nextIds;
    });
  }

  async function handlePrint() {
    const selectedLists = todoData.lists.filter((list) =>
      printSelectedIds.has(list.id),
    );

    if (selectedLists.length === 0) {
      return;
    }

    flushPendingSave();

    try {
      flushSync(() => {
        setPrintLists(selectedLists);
      });
      await waitForPrintLayout();
      await printCurrentWebview();
      setPrintSelectedIds(new Set());
    } catch (error) {
      setSaveStatus(formatErrorMessage(error, "Unable to print"));
    }
  }

  function handleListPointerDown(
    event: ReactPointerEvent<HTMLElement>,
    listId: string,
  ) {
    startPointerDrag("list", { listId }, event);
  }

  function handleItemPointerDown(
    event: ReactPointerEvent<HTMLDivElement>,
    listId: string,
    itemId: string,
  ) {
    event.stopPropagation();
    startPointerDrag("item", { listId, itemId }, event);
  }

  function startPointerDrag(
    kind: DragSession["kind"],
    ids: { itemId?: string; listId: string },
    event: ReactPointerEvent,
  ) {
    const target = event.target;
    if (
      event.button !== 0 ||
      (target instanceof HTMLElement &&
        target.closest("button, input, textarea, label"))
    ) {
      return;
    }

    event.preventDefault();
    clearTextSelection();
    document.body.classList.toggle("is-list-dragging", kind === "list");
    document.body.classList.toggle("is-item-dragging", kind === "item");

    dragSessionRef.current =
      kind === "list"
        ? {
            isDragging: false,
            kind,
            listId: ids.listId,
            startX: event.clientX,
            startY: event.clientY,
          }
        : {
            isDragging: false,
            itemId: ids.itemId ?? "",
            kind,
            listId: ids.listId,
            startX: event.clientX,
            startY: event.clientY,
          };

    window.addEventListener("pointermove", handleWindowPointerMoved);
    window.addEventListener("pointerup", handleWindowPointerReleased);
    window.addEventListener("pointercancel", handleWindowPointerCanceled);
    window.addEventListener("keydown", handleWindowDragKeyDown);
  }

  function handleWindowPointerMoved(event: PointerEvent) {
    const dragSession = dragSessionRef.current;
    if (!dragSession) {
      return;
    }

    const movement = Math.hypot(
      event.clientX - dragSession.startX,
      event.clientY - dragSession.startY,
    );
    if (!dragSession.isDragging && movement < 5) {
      return;
    }

    event.preventDefault();
    clearTextSelection();
    dragSession.isDragging = true;
    document.body.classList.add("is-pointer-dragging");
    updatePointerDragState(dragSession, event.clientX, event.clientY);
  }

  function handleWindowPointerReleased(event: PointerEvent) {
    const dragSession = dragSessionRef.current;
    if (!dragSession) {
      return;
    }

    const targetListId =
      dragSession.kind === "list"
        ? getListDropTarget(event.clientX, event.clientY, dragSession.listId)
        : null;
    const targetItemId =
      dragSession.kind === "item"
        ? getItemDropTarget(
            event.clientX,
            event.clientY,
            dragSession.listId,
            dragSession.itemId,
          )
        : null;
    const shouldDropList =
      dragSession.kind === "list" &&
      dragSession.isDragging &&
      targetListId !== null;
    const shouldDropItem =
      dragSession.kind === "item" &&
      dragSession.isDragging &&
      targetItemId !== null;
    removePointerDragListeners();
    dragSessionRef.current = null;
    clearTextSelection();

    if (shouldDropList && targetListId) {
      event.preventDefault();
      handleListDropped(dragSession.listId, targetListId);
      return;
    }

    if (shouldDropItem && targetItemId && dragSession.kind === "item") {
      event.preventDefault();
      handleItemDropped(dragSession.listId, dragSession.itemId, targetItemId);
      return;
    }

    handlePointerDragEnded();
  }

  function handleWindowPointerCanceled() {
    cancelPointerDrag();
  }

  function handleWindowDragKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape") {
      return;
    }

    event.preventDefault();
    cancelPointerDrag();
  }

  function removePointerDragListeners() {
    window.removeEventListener("pointermove", handleWindowPointerMoved);
    window.removeEventListener("pointerup", handleWindowPointerReleased);
    window.removeEventListener("pointercancel", handleWindowPointerCanceled);
    window.removeEventListener("keydown", handleWindowDragKeyDown);
  }

  function cancelPointerDrag() {
    removePointerDragListeners();
    dragSessionRef.current = null;
    handlePointerDragEnded();
  }

  function updatePointerDragState(
    dragSession: DragSession,
    clientX: number,
    clientY: number,
  ) {
    if (dragSession.kind === "list") {
      setDraggedListId(dragSession.listId);
      setDragOverListId(getListDropTarget(clientX, clientY, dragSession.listId));
      setDraggedItemId(null);
      setDragOverItemId(null);
      return;
    }

    setDraggedItemId(dragSession.itemId);
    setDragOverItemId(
      getItemDropTarget(clientX, clientY, dragSession.listId, dragSession.itemId),
    );
    setDraggedListId(null);
    setDragOverListId(null);
  }

  function getListDropTarget(clientX: number, clientY: number, draggedListId: string) {
    const element = document.elementFromPoint(clientX, clientY);
    if (!(element instanceof HTMLElement)) {
      return null;
    }

    const listElement = element.closest<HTMLElement>("[data-list-id]");
    const listId = listElement?.dataset.listId;

    if (!listId || listId === draggedListId) {
      return null;
    }

    return listId;
  }

  function getItemDropTarget(
    clientX: number,
    clientY: number,
    listId: string,
    draggedItemId: string,
  ) {
    const element = document.elementFromPoint(clientX, clientY);
    if (!(element instanceof HTMLElement)) {
      return null;
    }

    const listElement = element.closest<HTMLElement>("[data-list-id]");
    if (listElement?.dataset.listId !== listId) {
      return null;
    }

    const itemElement = element.closest<HTMLElement>("[data-item-id]");
    const itemId = itemElement?.dataset.itemId;

    if (!itemId || itemId === draggedItemId) {
      return null;
    }

    return itemId;
  }

  function handlePointerDragEnded() {
    clearTextSelection();
    document.body.classList.remove("is-pointer-dragging");
    document.body.classList.remove("is-item-dragging");
    document.body.classList.remove("is-list-dragging");
    setDraggedItemId(null);
    setDraggedListId(null);
    setDragOverItemId(null);
    setDragOverListId(null);
  }

  function handleListDropped(listId: string, targetListId: string) {
    updateData((currentData) => {
      const fromIndex = currentData.lists.findIndex((list) => list.id === listId);
      const toIndex = currentData.lists.findIndex((list) => list.id === targetListId);

      return {
        ...currentData,
        lists: reorderArray(currentData.lists, fromIndex, toIndex),
      };
    });
    handlePointerDragEnded();
  }

  function handleItemDropped(listId: string, itemId: string, targetItemId: string) {
    updateData((currentData) => ({
      ...currentData,
      lists: currentData.lists.map((list) => {
        if (list.id !== listId) {
          return list;
        }

        const fromIndex = list.items.findIndex((item) => item.id === itemId);
        const toIndex = list.items.findIndex((item) => item.id === targetItemId);

        return {
          ...list,
          items: reorderArray(list.items, fromIndex, toIndex),
          updatedAt: timestamp(),
        };
      }),
    }));
    handlePointerDragEnded();
  }

  function clearTextSelection() {
    window.getSelection()?.removeAllRanges();
  }

  return (
    <>
      <TodoBoard
        deleteListId={deleteListId}
        draggedItemId={draggedItemId}
        draggedListId={draggedListId}
        dragOverItemId={dragOverItemId}
        dragOverListId={dragOverListId}
        lists={todoData.lists}
        onAddItem={handleAddItem}
        onCancelDeleteList={() => setDeleteListId(null)}
        onClearCompleted={handleClearCompleted}
        onConfirmDeleteList={handleConfirmDeleteList}
        onDeleteItem={handleDeleteItem}
        onDeleteListRequested={handleDeleteListRequested}
        onItemBlur={handleItemBlur}
        onItemEnter={handleItemEnter}
        onItemPointerDown={handleItemPointerDown}
        onItemTextChanged={handleItemTextChanged}
        onListPointerDown={handleListPointerDown}
        onNewList={handleNewList}
        onPrint={handlePrint}
        onPrintSelectionChanged={handlePrintSelectionChanged}
        onTitleBlur={handleInputBlur}
        onTitleChanged={handleTitleChanged}
        onToggleItem={handleToggleItem}
        onUndo={handleUndo}
        printSelectedIds={printSelectedIds}
        saveStatus={saveStatus}
        undoDisabled={undoStack.length === 0}
      />
      {printLists.length > 0 ? <PrintSheets lists={printLists} /> : null}
    </>
  );
}

function waitForPrintLayout() {
  return new Promise<void>((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.setTimeout(resolve, 0);
      });
    });
  });
}

function applyUndoAction(data: TodoAppFileV1, action: UndoAction): TodoAppFileV1 {
  if (action.kind === "restore-list") {
    const lists = [...data.lists];
    lists.splice(Math.min(action.index, lists.length), 0, action.list);
    return { ...data, lists };
  }

  if (action.kind === "restore-item") {
    return {
      ...data,
      lists: data.lists.map((list) => {
        if (list.id !== action.listId) {
          return list;
        }

        const items = [...list.items];
        items.splice(Math.min(action.index, items.length), 0, action.item);
        return { ...list, items, updatedAt: timestamp() };
      }),
    };
  }

  return {
    ...data,
    lists: data.lists.map((list) => {
      if (list.id !== action.listId) {
        return list;
      }

      const items = [...list.items];

      for (const clearedItem of action.items) {
        items.splice(Math.min(clearedItem.index, items.length), 0, clearedItem.item);
      }

      return { ...list, items, updatedAt: timestamp() };
    }),
  };
}

function formatErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
}

export default App;
