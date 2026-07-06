import { invoke } from "@tauri-apps/api/core";
import { type TodoAppFileV1 } from "../types/todo";

export function loadTodoData() {
  return invoke<TodoAppFileV1>("load_todo_data");
}

export function saveTodoData(data: TodoAppFileV1) {
  return invoke<void>("save_todo_data", { data });
}
