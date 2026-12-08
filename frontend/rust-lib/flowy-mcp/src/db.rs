//! Database helpers for the MCP tools: property types, value parsing and typed cell writes.

use std::sync::Arc;

use collab_database::fields::Field;
use collab_database::rows::RowId;
use flowy_database2::entities::FieldType;
use flowy_database2::services::cell::{
  apply_cell_changeset, insert_checkbox_cell, insert_date_cell, insert_select_option_cell,
  insert_text_cell, insert_url_cell, stringify_cell,
};
use flowy_database2::services::database::DatabaseEditor;
use flowy_database2::services::field::{select_type_option_from_field, SelectTypeOptionSharedAction};
use lib_infra::box_any::BoxAny;
use serde_json::{json, Value};

/// Property type names accepted by the tools.
pub const TYPE_NAMES: &str =
  "text, number, date, select, multi_select, checkbox, url, checklist, created_time, last_edited_time";

pub fn parse_type(t: &str) -> Option<FieldType> {
  let t = t.trim().to_ascii_lowercase().replace([' ', '-'], "_");
  Some(match t.as_str() {
    "text" | "rich_text" | "title" => FieldType::RichText,
    "number" => FieldType::Number,
    "date" | "datetime" | "date_time" => FieldType::DateTime,
    "select" | "single_select" | "status" => FieldType::SingleSelect,
    "multi_select" | "multiselect" | "tags" => FieldType::MultiSelect,
    "checkbox" | "bool" | "boolean" => FieldType::Checkbox,
    "url" | "link" => FieldType::URL,
    "checklist" => FieldType::Checklist,
    "created_time" => FieldType::CreatedTime,
    "last_edited_time" => FieldType::LastEditedTime,
    _ => return None,
  })
}

pub fn type_name(field_type: i64) -> &'static str {
  match FieldType::from(field_type) {
    FieldType::RichText => "text",
    FieldType::Number => "number",
    FieldType::DateTime => "date",
    FieldType::SingleSelect => "select",
    FieldType::MultiSelect => "multi_select",
    FieldType::Checkbox => "checkbox",
    FieldType::URL => "url",
    FieldType::Checklist => "checklist",
    FieldType::LastEditedTime => "last_edited_time",
    FieldType::CreatedTime => "created_time",
    FieldType::Relation => "relation",
    FieldType::Summary => "ai_summary",
    FieldType::Translate => "ai_translate",
    FieldType::Time => "time",
    FieldType::Media => "files",
  }
}

/// Field description for list_databases: id, name, type and (for selects) option names.
pub fn describe_field(f: &Field) -> Value {
  let mut v = json!({"id": f.id, "name": f.name, "type": type_name(f.field_type), "primary": f.is_primary});
  let ft = FieldType::from(f.field_type);
  if matches!(ft, FieldType::SingleSelect | FieldType::MultiSelect) {
    if let Ok(to) = select_type_option_from_field(f) {
      v["options"] = json!(to.options().iter().map(|o| o.name.clone()).collect::<Vec<_>>());
    }
  }
  v
}

/// Find a field by id or (case-insensitive) name.
pub async fn resolve_field(editor: &Arc<DatabaseEditor>, view_id: &str, key: &str) -> Result<Field, String> {
  let fields = editor.get_fields(view_id, None).await;
  fields
    .iter()
    .find(|f| f.id == key)
    .or_else(|| fields.iter().find(|f| f.name.eq_ignore_ascii_case(key.trim())))
    .cloned()
    .ok_or_else(|| {
      let names: Vec<&str> = fields.iter().map(|f| f.name.as_str()).collect();
      format!("property '{key}' not found; properties are: {}", names.join(", "))
    })
}

fn as_text(v: &Value) -> Option<String> {
  match v {
    Value::String(s) => Some(s.clone()),
    Value::Number(n) => Some(n.to_string()),
    Value::Bool(b) => Some(b.to_string()),
    _ => None,
  }
}

fn parse_bool(v: &Value) -> Option<bool> {
  match v {
    Value::Bool(b) => Some(*b),
    Value::Number(n) => Some(n.as_i64() == Some(1)),
    Value::String(s) => match s.trim().to_ascii_lowercase().as_str() {
      "true" | "yes" | "1" | "checked" | "done" | "x" => Some(true),
      "false" | "no" | "0" | "unchecked" | "" => Some(false),
      _ => None,
    },
    _ => None,
  }
}

/// Local wall-clock time -> unix seconds (falls back to UTC if the local time is ambiguous/invalid).
fn local_ts(dt: chrono::NaiveDateTime) -> i64 {
  use chrono::TimeZone;
  chrono::Local
    .from_local_datetime(&dt)
    .earliest()
    .map(|d| d.timestamp())
    .unwrap_or_else(|| dt.and_utc().timestamp())
}

/// Returns (unix seconds, has_time). Accepts unix seconds, "YYYY-MM-DD", "YYYY-MM-DD HH:MM" or
/// "YYYY-MM-DDTHH:MM[:SS]". Dates and times are read in the computer's local time zone, like the UI.
fn parse_date(v: &Value) -> Option<(i64, bool)> {
  if let Some(n) = v.as_i64() {
    return Some((n, false));
  }
  let s = v.as_str()?.trim();
  if let Ok(n) = s.parse::<i64>() {
    return Some((n, false));
  }
  for fmt in ["%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M"] {
    if let Ok(dt) = chrono::NaiveDateTime::parse_from_str(s, fmt) {
      return Some((local_ts(dt), true));
    }
  }
  chrono::NaiveDate::parse_from_str(s, "%Y-%m-%d")
    .ok()
    .and_then(|d| d.and_hms_opt(0, 0, 0))
    .map(|dt| (local_ts(dt), false))
}

fn select_names(v: &Value) -> Option<Vec<String>> {
  match v {
    Value::Array(a) => a.iter().map(as_text).collect(),
    Value::String(s) if s.trim().is_empty() => Some(vec![]),
    Value::String(s) => Some(s.split(',').map(|x| x.trim().to_string()).filter(|x| !x.is_empty()).collect()),
    _ => None,
  }
}

/// Check a value against the field type at propose time; returns a human-readable version.
pub fn check_value(field: &Field, v: &Value) -> Result<String, String> {
  let bad = |what: &str| format!("property '{}' ({}) needs {what}", field.name, type_name(field.field_type));
  match FieldType::from(field.field_type) {
    FieldType::RichText | FieldType::URL => as_text(v).ok_or_else(|| bad("a text value")),
    FieldType::Number => {
      let s = as_text(v).ok_or_else(|| bad("a number"))?;
      s.trim().parse::<f64>().map(|_| s.trim().to_string()).map_err(|_| bad("a number"))
    },
    FieldType::Checkbox => parse_bool(v)
      .map(|b| if b { "checked".into() } else { "unchecked".into() })
      .ok_or_else(|| bad("true or false")),
    FieldType::DateTime => parse_date(v)
      .map(|_| as_text(v).unwrap_or_default())
      .ok_or_else(|| bad("a date like 2026-12-31 or 2026-12-31 14:30 (local time)")),
    FieldType::SingleSelect => {
      let names = select_names(v).ok_or_else(|| bad("an option name"))?;
      if names.len() > 1 {
        return Err(bad("exactly one option name"));
      }
      Ok(names.join(""))
    },
    FieldType::MultiSelect => select_names(v)
      .map(|n| n.join(", "))
      .ok_or_else(|| bad("a list of option names")),
    _ => Err(format!(
      "property '{}' is a {} property; the MCP can't set that type yet",
      field.name,
      type_name(field.field_type)
    )),
  }
}

pub async fn current_value(editor: &Arc<DatabaseEditor>, field: &Field, row_id: &RowId) -> String {
  // After a restart rows are loaded lazily; without opening the row first get_cell returns
  // nothing even though the value is saved.
  let _ = editor.init_database_row(row_id).await;
  editor
    .get_cell(&field.id, row_id)
    .await
    .map(|c| stringify_cell(&c, field))
    .unwrap_or_default()
}

/// Write one typed value into a row. Select options that don't exist yet are created.
pub async fn write_value(
  editor: &Arc<DatabaseEditor>,
  view_id: &str,
  row_id: &RowId,
  field: &Field,
  v: &Value,
) -> Result<(), String> {
  let ft = FieldType::from(field.field_type);
  let cell = match ft {
    FieldType::RichText => insert_text_cell(as_text(v).unwrap_or_default(), field),
    FieldType::URL => insert_url_cell(as_text(v).unwrap_or_default(), field),
    FieldType::Number => {
      let s = as_text(v).unwrap_or_default().trim().to_string();
      apply_cell_changeset(BoxAny::new(s), None, field, None).map_err(|e| e.to_string())?
    },
    FieldType::Checkbox => insert_checkbox_cell(parse_bool(v).unwrap_or(false), field),
    FieldType::DateTime => {
      let (ts, has_time) = parse_date(v).ok_or("bad date")?;
      insert_date_cell(ts, None, Some(has_time), field)
    },
    FieldType::SingleSelect | FieldType::MultiSelect => {
      let mut names = select_names(v).unwrap_or_default();
      if ft == FieldType::SingleSelect {
        names.truncate(1);
      }
      let existing = select_type_option_from_field(field)
        .map(|to| to.options().clone())
        .unwrap_or_default();
      let mut ids = vec![];
      let mut new_options = vec![];
      for name in &names {
        if let Some(o) = existing.iter().find(|o| o.name.eq_ignore_ascii_case(name)) {
          ids.push(o.id.clone());
        } else if let Some(o) = editor.create_select_option(&field.id, name.clone()).await {
          ids.push(o.id.clone());
          new_options.push(o);
        }
      }
      if !new_options.is_empty() {
        editor
          .insert_select_options(view_id, &field.id, row_id.clone(), new_options)
          .await
          .map_err(|e| e.to_string())?;
      }
      let field_now = editor.get_field(&field.id).await.unwrap_or_else(|| field.clone());
      insert_select_option_cell(ids, &field_now)
    },
    _ => return Err(format!("can't set a {} property", type_name(field.field_type))),
  };
  editor
    .update_cell(view_id, row_id, &field.id, cell)
    .await
    .map_err(|e| e.to_string())
}
