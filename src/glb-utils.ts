import { WebIO } from "@gltf-transform/core";

/**
 * Apply a translation and uniform scale to a GLB using glTF-Transform.
 * Creates a wrapper node so the transform applies to the whole scene.
 * Note: glTF uses Y-up, Forma Site Design uses Z-up, so we swap Y and Z.
 */
export async function transformGlb(
  glbBuffer: ArrayBuffer,
  x: number,
  y: number,
  z: number,
  scale: number = 1,
): Promise<ArrayBuffer> {
  const io = new WebIO();
  const doc = await io.readBinary(new Uint8Array(glbBuffer));

  for (const scene of doc.getRoot().listScenes()) {
    const children = scene.listChildren();
    if (children.length === 0) continue;

    const wrapper = doc.createNode("transform_wrapper");
    wrapper.setTranslation([x, z, -y]);
    wrapper.setScale([scale, scale, scale]);

    for (const child of children) {
      scene.removeChild(child);
      wrapper.addChild(child);
    }

    scene.addChild(wrapper);
  }

  const result = await io.writeBinary(doc);
  return result.buffer as ArrayBuffer;
}
