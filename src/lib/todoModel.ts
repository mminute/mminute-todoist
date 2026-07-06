import {
  type TodoAppFileV1,
  type TodoItem,
  type TodoList,
} from "../types/todo";

export function createEmptyTodoData(): TodoAppFileV1 {
  const now = timestamp();

  return {
    schemaVersion: 1,
    lists: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createTodoList(): TodoList {
  const now = timestamp();

  return {
    id: newBrowserId("list"),
    title: "",
    items: [createTodoItem()],
    createdAt: now,
    updatedAt: now,
  };
}

export function createTodoItem(text = ""): TodoItem {
  const now = timestamp();

  return {
    id: newBrowserId("item"),
    text,
    completed: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function normalizeTodoData(data: TodoAppFileV1): TodoAppFileV1 {
  const now = timestamp();

  return {
    schemaVersion: 1,
    lists: data.lists.map((list) => ({
      ...list,
      title: list.title ?? "",
      items: list.items.map((item) => ({
        ...item,
        text: item.text ?? "",
        completed: Boolean(item.completed),
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || now,
      })),
      createdAt: list.createdAt || now,
      updatedAt: list.updatedAt || now,
    })),
    createdAt: data.createdAt || now,
    updatedAt: data.updatedAt || now,
  };
}

export function pruneBlankItems(data: TodoAppFileV1): TodoAppFileV1 {
  return {
    ...data,
    lists: data.lists.map((list) => ({
      ...list,
      items: list.items.filter((item) => item.text.trim().length > 0),
    })),
  };
}

export function touchData(data: TodoAppFileV1): TodoAppFileV1 {
  return {
    ...data,
    updatedAt: timestamp(),
  };
}

export function reorderArray<T>(items: T[], fromIndex: number, toIndex: number) {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }

  const reordered = [...items];
  const [movedItem] = reordered.splice(fromIndex, 1);
  reordered.splice(toIndex, 0, movedItem);
  return reordered;
}

export function timestamp() {
  return new Date().toISOString();
}

export function newBrowserId(prefix: string) {
  if (globalThis.crypto?.randomUUID) {
    return `${prefix}_${globalThis.crypto.randomUUID()}`;
  }

  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2)}`;
}
