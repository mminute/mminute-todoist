export type TodoAppFileV1 = {
  schemaVersion: 1;
  lists: TodoList[];
  createdAt: string;
  updatedAt: string;
};

export type TodoList = {
  id: string;
  title: string;
  items: TodoItem[];
  createdAt: string;
  updatedAt: string;
};

export type TodoItem = {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UndoAction =
  | { kind: "restore-list"; list: TodoList; index: number }
  | { kind: "restore-item"; listId: string; item: TodoItem; index: number }
  | {
      kind: "restore-cleared-items";
      listId: string;
      items: Array<{ item: TodoItem; index: number }>;
    };
