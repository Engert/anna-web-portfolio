import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdmin } from "@/lib/is-admin";

// The fields the form is allowed to set. Anything else in a request is ignored,
// so nobody can overwrite id or created_at through this route.
const FIELDS = ["title", "place", "start_date", "end_date", "body", "link"];

// Builds a clean database row from the request: only known fields,
// whitespace trimmed, and empty strings turned into NULL.
function toRow(body) {
  const row = {};
  for (const field of FIELDS) {
    const value = typeof body[field] === "string" ? body[field].trim() : "";
    row[field] = value === "" ? null : value;
  }
  return row;
}

// Checks a row before saving. Returns an error message, or null if it's fine.
function validate(row) {
  if (!row.title) return "Title is required.";
  // Only allow web links. Without this, a link like "javascript:..." would run
  // code in the visitor's browser when clicked on the public news page.
  if (row.link && !/^https?:\/\//i.test(row.link)) {
    return "The link must start with http:// or https://";
  }
  return null;
}

function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

// Turns a database error into a message the admin can act on
function dbError(error) {
  // 23514 is Postgres's code for a violated CHECK constraint.
  // The news table has one: the end date can't be before the start date.
  if (error.code === "23514") {
    return Response.json({ error: "The end date can't be before the start date." }, { status: 400 });
  }
  console.error(error);
  return Response.json({ error: "Database error." }, { status: 500 });
}

// GET: list all items, newest first
export async function GET() {
  if (!(await isAdmin())) return unauthorized();

  const { data, error } = await supabaseAdmin
    .from("news")
    .select("*")
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });

  if (error) return dbError(error);
  return Response.json({ items: data });
}

// POST: create a new item
export async function POST(request) {
  if (!(await isAdmin())) return unauthorized();

  const row = toRow(await request.json());
  const problem = validate(row);
  if (problem) return Response.json({ error: problem }, { status: 400 });

  const { error } = await supabaseAdmin.from("news").insert(row);
  if (error) return dbError(error);
  return Response.json({ success: true });
}

// PUT: update an existing item (identified by id)
export async function PUT(request) {
  if (!(await isAdmin())) return unauthorized();

  const body = await request.json();
  if (!body.id) return Response.json({ error: "Missing id." }, { status: 400 });

  const row = toRow(body);
  const problem = validate(row);
  if (problem) return Response.json({ error: problem }, { status: 400 });

  const { error } = await supabaseAdmin.from("news").update(row).eq("id", body.id);
  if (error) return dbError(error);
  return Response.json({ success: true });
}

// DELETE: remove an item (identified by id)
export async function DELETE(request) {
  if (!(await isAdmin())) return unauthorized();

  const { id } = await request.json();
  if (!id) return Response.json({ error: "Missing id." }, { status: 400 });

  const { error } = await supabaseAdmin.from("news").delete().eq("id", id);
  if (error) return dbError(error);
  return Response.json({ success: true });
}