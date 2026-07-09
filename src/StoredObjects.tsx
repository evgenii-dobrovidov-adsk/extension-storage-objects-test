import { useEffect, useState } from "preact/hooks";
import { Forma } from "forma-embedded-view-sdk/auto";
import type { StorageListObject } from "forma-embedded-view-sdk/extensions";
import type { Status } from "./types";
import { formatBytes, formatDate } from "./types";
import { transformGlb } from "./glb-utils";

type Props = {
  isBusy: boolean;
  setIsBusy: (busy: boolean) => void;
  setStatus: (status: Status | null) => void;
  refreshKey: number;
  onChanged: () => void;
};

export function StoredObjects({ isBusy, setIsBusy, setStatus, refreshKey, onChanged }: Props) {
  const [objects, setObjects] = useState<StorageListObject[]>([]);
  const [prefix, setPrefix] = useState("");
  const [loading, setLoading] = useState(false);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const [inspectText, setInspectText] = useState<string | null>(null);

  /** listObjects, optionally filtered by key prefix. */
  const load = async () => {
    setLoading(true);
    try {
      const { results } = await Forma.extensions.storage.listObjects(
        prefix ? { prefix } : undefined,
      );
      setObjects(results);
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  /** getBinaryObject -> transform -> render the fetched GLB at a clicked point. */
  const handlePlace = async (obj: StorageListObject) => {
    setIsBusy(true);
    setStatus({ type: "info", message: "Click in the scene to place the fetched Duck..." });
    try {
      const point = await Forma.designTool.getPoint();
      if (!point) {
        setStatus({ type: "info", message: "Placement cancelled." });
        return;
      }

      setStatus({ type: "info", message: `Fetching "${obj.key}" from storage...` });
      const res = await Forma.extensions.storage.getBinaryObject({ key: obj.key });
      if (!res) {
        setStatus({ type: "error", message: `Object "${obj.key}" not found.` });
        return;
      }

      const meta = parseMetadata(res.metadata);
      const scale = typeof meta?.scale === "number" ? meta.scale : 10;

      const { x, y } = point;
      const z = await Forma.terrain.getElevationAt({ x, y });
      const transformed = await transformGlb(res.data, x, y, z, scale);
      await Forma.render.glb.add({ glb: transformed });

      setStatus({
        type: "success",
        message: `Placed "${obj.key}" at (${x.toFixed(1)}, ${y.toFixed(1)}) at scale ${scale}.`,
      });
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  };

  /** getBinaryObject -> show byte length + decoded metadata. */
  const handleInspect = async (obj: StorageListObject) => {
    if (inspecting === obj.key) {
      setInspecting(null);
      setInspectText(null);
      return;
    }
    setIsBusy(true);
    setStatus({ type: "info", message: `Reading "${obj.key}"...` });
    try {
      const res = await Forma.extensions.storage.getBinaryObject({ key: obj.key });
      if (!res) {
        setStatus({ type: "error", message: `Object "${obj.key}" not found.` });
        return;
      }
      const meta = parseMetadata(res.metadata);
      setInspecting(obj.key);
      setInspectText(
        [
          `bytes: ${res.data.byteLength}`,
          `metadata: ${meta ? JSON.stringify(meta, null, 2) : "(none)"}`,
        ].join("\n"),
      );
      setStatus({ type: "success", message: `Read "${obj.key}".` });
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  };

  /** deleteObject for the given key. */
  const handleDelete = async (obj: StorageListObject) => {
    setIsBusy(true);
    setStatus({ type: "info", message: `Deleting "${obj.key}"...` });
    try {
      await Forma.extensions.storage.deleteObject({ key: obj.key });
      if (inspecting === obj.key) {
        setInspecting(null);
        setInspectText(null);
      }
      setStatus({ type: "success", message: `Deleted "${obj.key}".` });
      onChanged();
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  };

  const handleClearScene = async () => {
    setIsBusy(true);
    try {
      await Forma.render.glb.cleanup();
      setStatus({ type: "success", message: "Cleared all rendered GLBs from the scene." });
    } catch (error) {
      setStatus({ type: "error", message: errorMessage(error) });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div class="section">
      <div class="section-head">
        <h2>2. Stored objects</h2>
        <span class="api-tag">storage.listObjects</span>
      </div>
      <p class="subtitle">
        Everything this extension has stored in the current authcontext. Fetch a
        GLB back into the scene, inspect its metadata, or delete it.
      </p>

      <div class="row">
        <div class="field">
          <label for="prefix">Filter by key prefix</label>
          <input
            id="prefix"
            placeholder="e.g. duck or notes/"
            value={prefix}
            onInput={(e) => setPrefix((e.currentTarget as HTMLInputElement).value)}
          />
        </div>
      </div>
      <div class="row">
        <button class="secondary" onClick={onChanged} disabled={loading || isBusy}>
          {loading ? "Loading..." : "Refresh / apply filter"}
        </button>
        <button class="secondary" onClick={handleClearScene} disabled={isBusy}>
          Clear scene
        </button>
      </div>

      <div class="obj-table">
        {objects.length === 0 && (
          <div class="empty">
            {loading ? "Loading objects..." : "No objects stored yet. Store the Duck above."}
          </div>
        )}
        {objects.map((obj) => (
          <div class="obj-row" key={obj.key}>
            <div class="obj-key">{obj.key}</div>
            <div class="obj-meta">
              {formatBytes(obj.size)} · modified {formatDate(obj.lastModified)}
            </div>
            <div class="obj-actions">
              {obj.key.toLowerCase().endsWith(".glb") && (
                <button
                  class="mini"
                  onClick={() => handlePlace(obj)}
                  disabled={isBusy}
                  title="getBinaryObject + render.glb.add"
                >
                  Place in scene
                </button>
              )}
              <button
                class="mini"
                onClick={() => handleInspect(obj)}
                disabled={isBusy}
                title="getBinaryObject"
              >
                {inspecting === obj.key ? "Hide" : "Inspect"}
              </button>
              <button
                class="mini danger"
                onClick={() => handleDelete(obj)}
                disabled={isBusy}
                title="deleteObject"
              >
                Delete
              </button>
            </div>
            {inspecting === obj.key && inspectText && (
              <pre class="inspect">{inspectText}</pre>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function parseMetadata(metadata: string | undefined): Record<string, unknown> | null {
  if (!metadata) return null;
  try {
    return JSON.parse(metadata) as Record<string, unknown>;
  } catch {
    return { raw: metadata };
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unexpected storage error.";
}
