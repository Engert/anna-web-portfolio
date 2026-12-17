"use client"; // Runs in the browser: needed for the form and buttons

import { useState, useEffect } from "react";
import Link from "next/link";

// An empty form. Every value is a string, because form inputs always hold text.
// The API turns empty strings into NULL before saving.
const EMPTY_FORM = { title: "", place: "", start_date: "", end_date: "", body: "", link: "" };

export default function NewsAdminPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null); // null = adding a new item
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: "ok" or "error", text }

  async function fetchItems() {
    const res = await fetch("/api/admin/news");
    const data = await res.json();
    setItems(data.items || []);
  }

  useEffect(() => {
    fetchItems();
  }, []);

  // One handler for every field: each input's "name" says which field it updates
  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function startEdit(item) {
    setEditingId(item.id);
    // Copy the item into the form. "?? ''" turns NULL into an empty string,
    // because an input can't show NULL.
    setForm({
      title: item.title ?? "",
      place: item.place ?? "",
      start_date: item.start_date ?? "",
      end_date: item.end_date ?? "",
      body: item.body ?? "",
      link: item.link ?? "",
    });
    setMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" }); // the form is at the top
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setMessage(null);
  }

  async function handleSave() {
    setSaving(true);
    setMessage(null);

    // PUT updates an existing item, POST creates a new one
    const res = await fetch("/api/admin/news", {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
    });
    const data = await res.json();

    if (res.ok) {
      setMessage({ type: "ok", text: editingId ? "Changes saved." : "Item added." });
      setEditingId(null);
      setForm(EMPTY_FORM);
      fetchItems();
    } else {
      // Show the API's own error text, e.g. "Title is required."
      setMessage({ type: "error", text: data.error || "Save failed." });
    }

    setSaving(false);
  }

  async function handleDelete(item) {
    if (!confirm(`Delete "${item.title}"?`)) return;

    const res = await fetch("/api/admin/news", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id }),
    });

    if (res.ok) {
      if (editingId === item.id) cancelEdit(); // don't keep editing a deleted item
      fetchItems();
    } else {
      alert("Delete failed");
    }
  }

  // Shared styling for the text inputs
  const inputClass = "border p-2 rounded text-base text-gray-800";

  return (
    <main className="min-h-screen p-8 max-w-3xl mx-auto">
      <div className="flex gap-6 text-sm mb-4">
        <Link href="/admin" className="text-gray-400 hover:text-gray-600">← Back to admin</Link>
        <Link href="/news" className="text-gray-400 hover:text-gray-600">View news page</Link>
      </div>
      <h1 className="text-3xl font-bold text-gray-600 mb-8">News</h1>

      {/* ---------- Form: add or edit ---------- */}
      <div className="flex flex-col gap-4 mb-12 border rounded-lg p-6">
        <h2 className="text-xl font-semibold text-gray-500">
          {editingId ? "Edit item" : "Add item"}
        </h2>

        <label className="flex flex-col gap-1 text-sm text-gray-600">
          Title *
          <input name="title" value={form.title} onChange={handleChange} className={inputClass} />
        </label>

        <label className="flex flex-col gap-1 text-sm text-gray-600">
          Place (e.g. gallery and city)
          <input name="place" value={form.place} onChange={handleChange} className={inputClass} />
        </label>

        {/* Dates side by side. type="date" gives a date picker. */}
        <div className="flex gap-4">
          <label className="flex flex-col gap-1 text-sm text-gray-600 flex-1">
            Start date
            <input type="date" name="start_date" value={form.start_date} onChange={handleChange} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-sm text-gray-600 flex-1">
            End date (leave empty for one day)
            <input type="date" name="end_date" value={form.end_date} onChange={handleChange} className={inputClass} />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-sm text-gray-600">
          Text (line breaks are kept)
          <textarea name="body" value={form.body} onChange={handleChange} className={`${inputClass} h-32`} />
        </label>

        <label className="flex flex-col gap-1 text-sm text-gray-600">
          Link (optional, must start with https://)
          <input type="url" name="link" value={form.link} onChange={handleChange} className={inputClass} />
        </label>

        <div className="flex gap-2 items-center">
          <button
            onClick={handleSave}
            disabled={saving || !form.title.trim()}
            className="bg-gray-700 text-white px-6 py-2 rounded hover:bg-gray-600 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Save changes" : "Add item"}
          </button>
          {editingId && (
            <button onClick={cancelEdit} className="px-4 py-2 rounded text-gray-600 hover:bg-gray-100">
              Cancel
            </button>
          )}
        </div>

        {message && (
          <p className={message.type === "ok" ? "text-green-700" : "text-red-500"}>{message.text}</p>
        )}
      </div>

      {/* ---------- List of existing items ---------- */}
      <h2 className="text-xl font-semibold text-gray-500 mb-4">All items</h2>
      {items.length === 0 && <p className="text-gray-400">No items yet.</p>}

      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.id}
            // Highlight the item currently being edited
            className={`border rounded-lg p-4 flex justify-between gap-4 items-start ${
              editingId === item.id ? "border-gray-700" : ""
            }`}
          >
            <div>
              <p className="font-medium text-gray-700">{item.title}</p>
              {item.place && <p className="text-gray-500 text-sm">{item.place}</p>}
              {item.start_date && (
                <p className="text-gray-400 text-sm">
                  {item.start_date}
                  {item.end_date && item.end_date !== item.start_date && ` – ${item.end_date}`}
                </p>
              )}
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={() => startEdit(item)}
                className="bg-gray-600 text-white px-3 py-1 rounded hover:bg-gray-500 text-sm"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(item)}
                className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-400 text-sm"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}