import { useState, type FormEvent } from "react";
import type { CollectionRecord } from "@/content/types";
import { deleteCollection, saveCollection } from "@/lib/cms";

const empty = {
  title: "",
  slug: "",
  description: "",
  category: "",
  universe: "professional",
  featured: false,
} as const;
const slug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-");
export function StudioCollections({
  items,
  token,
  changed,
}: {
  items: CollectionRecord[];
  token: string;
  changed: () => Promise<void>;
}) {
  const [form, setForm] = useState<CollectionRecord>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const edit = (item?: CollectionRecord) => {
    setForm(item ?? { ...empty, id: "" });
    setError("");
    setMessage("");
  };
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || !form.title.trim() || !form.slug || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await saveCollection({ ...form, title: form.title.trim() }, token, form.id || undefined);
      setForm(undefined);
      await changed();
      setMessage("Collection saved.");
    } catch {
      setError("The collection could not be saved. Check that the slug is unique.");
    } finally {
      setBusy(false);
    }
  }
  async function remove(item: CollectionRecord) {
    if (!window.confirm(`Delete the collection “${item.title}”?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await deleteCollection(item.id, token);
      if (form?.id === item.id) setForm(undefined);
      await changed();
      setMessage("Collection removed.");
    } catch (failure) {
      setError(
        (failure as Error).message === "collection-in-use"
          ? "Remove the collection from all publications before deleting it."
          : "The collection could not be deleted.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="glass rounded-2xl p-4 studio-library">
      <summary>Collections</summary>
      <div className="mt-3 space-y-3">
        <button type="button" disabled={busy} onClick={() => edit()}>
          New collection
        </button>
        {items.length > 0 && (
          <ul>
            {items.map((item) => (
              <li key={item.id} className="studio-collection-row">
                <strong>{item.title}</strong>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => edit(item)}
                  aria-label={"Edit collection " + item.title}
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void remove(item)}
                  aria-label={"Delete collection " + item.title}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
        {form && (
          <form onSubmit={save}>
            <fieldset disabled={busy} className="studio-fields">
              <label>
                Collection title
                <input
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      title: e.target.value,
                      slug: form.id ? form.slug : slug(e.target.value),
                    })
                  }
                />
              </label>
              <label>
                Collection slug
                <input
                  required
                  pattern="[a-z0-9-]+"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slug(e.target.value) })}
                />
              </label>
              <label>
                Category
                <input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </label>
              <label>
                Section
                <select
                  value={form.universe}
                  onChange={(e) =>
                    setForm({ ...form, universe: e.target.value as CollectionRecord["universe"] })
                  }
                >
                  <option value="professional">Technology &amp; Innovation</option>
                  <option value="personal">Curiosities &amp; Philosophy</option>
                </select>
              </label>
              <label>
                Description
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={Boolean(form.featured)}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                Featured collection
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit">Save collection</button>
                <button type="button" onClick={() => setForm(undefined)}>
                  Cancel
                </button>
              </div>
            </fieldset>
          </form>
        )}
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </div>
    </details>
  );
}
