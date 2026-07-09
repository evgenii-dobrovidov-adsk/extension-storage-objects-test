# Extension Storage Explorer — Forma Site Design extension

![Screenshot](./screenshot.png)

A Proof-of-Concept extension for Autodesk Forma Site Design that showcases the
[`ExtensionsStorageApi`](https://app.autodeskforma.com/forma-embedded-view-sdk/docs/interfaces/extensions.ExtensionsStorageApi.html)
(`Forma.extensions.storage`).

Extension storage lets an extension persist data per-authcontext (the current
project, or the project's hub) without running its own backend. Data is stored
in S3 and accessed through presigned URLs; the SDK just proxies the links.

The bundled **`Duck.glb`** is the payload that is stored, listed, fetched back
into the 3D scene, and deleted — so you can watch a full storage round-trip end
to end.

## What it demonstrates

Every method of `ExtensionsStorageApi` is wired to a button:

| UI action | API call | Notes |
| --- | --- | --- |
| **Store Duck.glb (binary)** | `setObject({ key, data: ArrayBuffer, metadata })` | Stores the GLB bytes with a JSON metadata string (note, scale, timestamp, size). Metadata is capped at 1 kB. |
| **Save note (text)** | `setObject({ key, data: string })` | Stores a plain-text object at `notes/scratchpad.txt`. |
| **Load note** | `getTextObject({ key })` | Utility that decodes the object as UTF-8 for you. |
| **Refresh / apply filter** | `listObjects({ prefix? })` | Lists all objects in the authcontext, optionally filtered by key prefix. |
| **Place in scene** | `getBinaryObject({ key })` | Fetches the GLB `ArrayBuffer` back, transforms it to the clicked point, and renders it with `Forma.render.glb.add`. |
| **Inspect** | `getBinaryObject({ key })` | Shows byte length and the decoded metadata. |
| **Delete** | `deleteObject({ key })` | Removes the object from storage. |

Writing (`setObject`) and deleting (`deleteObject`) require **edit access** on
the project; reading requires view access. See
[`getCanEdit`](https://app.autodeskforma.com/forma-embedded-view-sdk/docs/) for
details.

## How it works

1. `Duck.glb` is bundled as an asset (`import ... from "./assets/Duck.glb?url"`).
2. **Store**: the GLB is fetched as an `ArrayBuffer` and written with
   `setObject`, along with a serialised `DuckMetadata` object as the metadata
   string.
3. **List**: `listObjects` returns key, size, last-modified, and a temporary
   presigned URL for each object.
4. **Place**: `getBinaryObject` returns the bytes, the stored `scale` is read
   from metadata, the GLB is translated to the point picked with
   `Forma.designTool.getPoint()` (Y-up → Z-up), and rendered temporarily via
   `Forma.render.glb.add`. Use **Clear scene** (`render.glb.cleanup`) to remove
   rendered ducks.
5. **Delete**: `deleteObject` removes the key.

## Running

```bash
npm install
npm run dev
```

Then register the dev server URL (e.g. `http://localhost:5173`) as an extension
in Forma's developer settings and open it in a project embedded view.

```bash
npm run build   # type-check + production build into dist/
```

## Project structure

```
src/
├── app.tsx              # Layout, shared status + refresh state
├── StoreDuck.tsx        # setObject (binary + metadata), setObject (text), getTextObject
├── StoredObjects.tsx    # listObjects, getBinaryObject, deleteObject, render round-trip
├── glb-utils.ts         # glTF-Transform helper to translate/scale the GLB
├── types.ts             # Shared types, storage keys, formatters
└── assets/Duck.glb      # Sample payload
```

## Resources

- [ExtensionsStorageApi](https://app.autodeskforma.com/forma-embedded-view-sdk/docs/interfaces/extensions.ExtensionsStorageApi.html)
- [Forma Embedded View SDK docs](https://app.autodeskforma.com/forma-embedded-view-sdk/docs/)
- [glTF-Transform](https://gltf-transform.dev/)
