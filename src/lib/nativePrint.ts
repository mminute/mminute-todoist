import { invoke } from "@tauri-apps/api/core";

export async function printCurrentWebview() {
  await invoke("print_current_webview");
}
