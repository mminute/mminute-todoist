use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

pub const CURRENT_SCHEMA_VERSION: u8 = 1;
pub const TODO_DATA_FILE_NAME: &str = "todo-lists.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TodoAppFile {
    pub schema_version: u8,
    pub lists: Vec<TodoList>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TodoList {
    pub id: String,
    pub title: String,
    pub items: Vec<TodoItem>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TodoItem {
    pub id: String,
    pub text: String,
    pub completed: bool,
    pub created_at: String,
    pub updated_at: String,
}

impl TodoAppFile {
    pub fn empty() -> Self {
        let now = timestamp();

        Self {
            schema_version: CURRENT_SCHEMA_VERSION,
            lists: Vec::new(),
            created_at: now.clone(),
            updated_at: now,
        }
    }

    pub fn normalize(&mut self) {
        self.schema_version = CURRENT_SCHEMA_VERSION;

        if self.created_at.trim().is_empty() {
            self.created_at = timestamp();
        }

        if self.updated_at.trim().is_empty() {
            self.updated_at = timestamp();
        }

        for list in &mut self.lists {
            if list.created_at.trim().is_empty() {
                list.created_at = timestamp();
            }

            if list.updated_at.trim().is_empty() {
                list.updated_at = timestamp();
            }

            list.items.retain(|item| !item.text.trim().is_empty());

            for item in &mut list.items {
                if item.created_at.trim().is_empty() {
                    item.created_at = timestamp();
                }

                if item.updated_at.trim().is_empty() {
                    item.updated_at = timestamp();
                }
            }
        }
    }
}

fn timestamp() -> String {
    let millis = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis())
        .unwrap_or_default();

    format!("unix-ms-{millis}")
}
