import { useEffect, useState } from "react";
import { EditorialImage } from "../EditorialImage";
import {
  listEditorialMedia,
  privateMediaPrefix,
  removeEditorialMedia,
  type EditorialObject,
} from "@/lib/supabase";

export function MediaLibrary({
  token,
  revision,
  useCover,
  insertInline,
}: {
  token: string;
  revision: number;
  useCover: (url: string) => void;
  insertInline: (url: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [items, setItems] = useState<EditorialObject[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [requested, setRequested] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (!open) return;
    let current = true;
    setBusy(true);
    setProblem("");
    void listEditorialMedia(token, page)
      .then((result) => {
        if (!current) return;
        setItems(result.items);
        setMore(result.more);
      })
      .catch(() => {
        if (!current) return;
        setItems([]);
        setMore(false);
        setProblem("The image library could not be loaded.");
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [open, page, token, revision, refresh]);

  async function remove() {
    setBusy(true);
    setProblem("");
    try {
      await removeEditorialMedia(requested, token);
      setRequested("");
      if (items.length === 1 && page > 0) setPage(page - 1);
      setRefresh((value) => value + 1);
    } catch (error) {
      setProblem(
        (error as Error).message === "media-in-use"
          ? "Remove the image from any publication or collection before deleting it."
          : "The image could not be removed.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)} className="studio-library" open={open}>
      <summary>Image library</summary>
      {open && (
        <div className="mt-3 space-y-3">
          {busy && <p role="status">Loading editorial images…</p>}
          {problem && <p role="alert">{problem}</p>}
          {!busy && !problem && !items.length && <p>No images on this page.</p>}
          {requested && (
            <div className="studio-media-confirm" role="group" aria-label="Confirm image deletion">
              <p>Delete this image from the library?</p>
              <button type="button" disabled={busy} onClick={() => void remove()}>
                Delete image
              </button>
              <button type="button" onClick={() => setRequested("")}>
                Cancel
              </button>
            </div>
          )}
          <ul className="studio-library-grid">
            {items.map((item, index) => {
              const url = privateMediaPrefix + item.name;
              const label = "Image " + (page * 24 + index + 1);
              return (
                <li key={item.name}>
                  <EditorialImage src={url} alt={label} className="studio-library-thumb" />
                  <div>
                    <button type="button" onClick={() => useCover(url)} aria-label={label + " as cover"}>
                      Use as cover
                    </button>
                    <button type="button" onClick={() => insertInline(url)} aria-label={"Insert " + label}>
                      Insert
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProblem("");
                        setRequested(item.name);
                      }}
                      aria-label={"Delete " + label}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="studio-library-page">
            {page > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setRequested("");
                  setPage(page - 1);
                }}
              >
                Previous images
              </button>
            )}
            {more && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setRequested("");
                  setPage(page + 1);
                }}
              >
                Next images
              </button>
            )}
          </div>
        </div>
      )}
    </details>
  );
}
