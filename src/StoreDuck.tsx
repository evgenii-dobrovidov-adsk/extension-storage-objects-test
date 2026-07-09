import { useState } from "preact/hooks";
import { Forma } from "forma-embedded-view-sdk/auto";
import duckUrl from "./assets/Duck.glb?url";
import type { DuckMetadata, Status } from "./types";
import { DUCK_KEY, NOTE_KEY, formatBytes } from "./types";

type Props = {
  isBusy: boolean;
  setIsBusy: (busy: boolean) => void;
  setStatus: (status: Status | null) => void;
  onChanged: () => void;
};

export function StoreDuck({ isBusy, setIsBusy, setStatus, onChanged }: Props) {
  const [key, setKey] = useState(DUCK_KEY);
  const [note, setNote] = useState("The rubber duck, versioned in extension storage.");
  const [scale, setScale] = useState(10);
  const [loadedNote, setLoadedNote] = useState<string | null>(null);

  /** setObject with an ArrayBuffer payload + a JSON metadata string. */
  const handleStoreDuck = async () => {
    setIsBusy(true);
    setStatus({ type: "info", message: "Loading bundled Duck.glb..." });
    try {
      const buffer = await fetch(duckUrl).then((r) => r.arrayBuffer());

      const metadata: DuckMetadata = {
        note,
        scale,
        storedAt: new Date().toISOString(),
        sourceBytes: buffer.byteLength,
      };

      setStatus({ type: "info", message: `Storing "${key}" (${formatBytes(buffer.byteLength)})...` });
      await Forma.extensions.storage.setObject({
        key,
        data: buffer,
        metadata: JSON.stringify(metadata),
      });

      setStatus({
        type: "success",
        message: `Stored "${key}" (${formatBytes(buffer.byteLength)}) with metadata.`,
      });
      onChanged();
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  };

  /** setObject with a plain string payload. */
  const handleSaveNote = async () => {
    setIsBusy(true);
    setStatus({ type: "info", message: `Saving text object "${NOTE_KEY}"...` });
    try {
      await Forma.extensions.storage.setObject({ key: NOTE_KEY, data: note });
      setStatus({ type: "success", message: `Saved text object "${NOTE_KEY}".` });
      onChanged();
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  };

  /** getTextObject utility - decodes the object as UTF-8 for us. */
  const handleLoadNote = async () => {
    setIsBusy(true);
    setStatus({ type: "info", message: `Reading text object "${NOTE_KEY}"...` });
    try {
      const res = await Forma.extensions.storage.getTextObject({ key: NOTE_KEY });
      if (!res) {
        setLoadedNote(null);
        setStatus({ type: "info", message: `No text object stored at "${NOTE_KEY}" yet.` });
        return;
      }
      setLoadedNote(res.data);
      setStatus({ type: "success", message: `Loaded text object "${NOTE_KEY}".` });
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div class="section">
      <div class="section-head">
        <h2>1. Store the Duck</h2>
        <span class="api-tag">storage.setObject</span>
      </div>
      <p class="subtitle">
        Upload the bundled binary GLB with a serialised metadata blob, or save a
        free-text note as a separate object.
      </p>

      <div class="field">
        <label for="duck-key">Storage key</label>
        <input
          id="duck-key"
          value={key}
          onInput={(e) => setKey((e.currentTarget as HTMLInputElement).value)}
        />
      </div>

      <div class="row">
        <div class="field">
          <label for="duck-note">Note (stored as metadata + text object)</label>
          <input
            id="duck-note"
            value={note}
            onInput={(e) => setNote((e.currentTarget as HTMLInputElement).value)}
          />
        </div>
        <div class="field" style="flex:0 0 90px">
          <label for="duck-scale">Scale</label>
          <input
            id="duck-scale"
            type="number"
            min="1"
            value={scale}
            onInput={(e) =>
              setScale(Number((e.currentTarget as HTMLInputElement).value) || 1)
            }
          />
        </div>
      </div>

      <div class="row">
        <button class="primary" onClick={handleStoreDuck} disabled={isBusy || !key}>
          Store Duck.glb (binary)
        </button>
        <button class="secondary" onClick={handleSaveNote} disabled={isBusy}>
          Save note (text)
        </button>
        <button class="secondary" onClick={handleLoadNote} disabled={isBusy}>
          Load note
        </button>
      </div>

      {loadedNote !== null && (
        <pre class="inspect">
          getTextObject("{NOTE_KEY}") →{"\n"}
          {loadedNote || "(empty)"}
        </pre>
      )}
    </div>
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected storage error.";
}
