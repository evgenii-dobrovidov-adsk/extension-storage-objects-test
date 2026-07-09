import { useCallback, useState } from "preact/hooks";
import type { Status } from "./types";
import { StoreDuck } from "./StoreDuck";
import { StoredObjects } from "./StoredObjects";
import "./app.css";

export function App() {
  const [status, setStatus] = useState<Status | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // Bumped whenever the store changes so the object list re-fetches.
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  return (
    <div class="app">
      <h1>Extension Storage Explorer</h1>
      <p class="subtitle">
        A showcase of <code>Forma.extensions.storage</code> (
        <a
          href="https://app.autodeskforma.com/forma-embedded-view-sdk/docs/interfaces/extensions.ExtensionsStorageApi.html"
          target="_blank"
          rel="noreferrer"
        >
          ExtensionsStorageApi
        </a>
        ). The bundled <strong>Duck.glb</strong> is the payload that gets stored,
        listed, fetched back into the scene, and deleted.
      </p>

      {status && <div class={`status ${status.type}`}>{status.message}</div>}

      <StoreDuck
        isBusy={isBusy}
        setIsBusy={setIsBusy}
        setStatus={setStatus}
        onChanged={refresh}
      />

      <StoredObjects
        isBusy={isBusy}
        setIsBusy={setIsBusy}
        setStatus={setStatus}
        refreshKey={refreshKey}
        onChanged={refresh}
      />

      <p class="footnote">
        Objects are scoped to the current project's authcontext. Writing/deleting
        requires edit access on the project.
      </p>
    </div>
  );
}
