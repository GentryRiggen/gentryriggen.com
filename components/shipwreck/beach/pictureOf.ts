import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  Scene,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

const PICTURE_PX = 224;

/** Draws one thing alone, on nothing, and reads it back as a picture. */
export function pictureOf(
  gl: WebGLRenderer,
  mesh: Mesh,
  tilt: readonly [number, number] = [0.5, 0.65]
): string | null {
  const g = mesh.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  const ball = g.boundingSphere!;
  const one = new Mesh(g, mesh.material);
  const turn = new Group();
  one.position.copy(ball.center).negate();
  turn.add(one);
  for (const child of mesh.children)
    if (child instanceof Mesh)
      one.add(new Mesh(child.geometry, child.material));
  turn.rotation.set(tilt[0], tilt[1], 0);
  const alone = new Scene();
  const key = new DirectionalLight(0xffffff, 1.7);
  key.position.set(2, 4, 5);
  alone.add(turn, key, new HemisphereLight(0xffffff, 0xc9b89a, 1.3));
  const r = ball.radius * 1.04;
  const cam = new OrthographicCamera(-r, r, r, -r, 0.1, r * 8);
  cam.position.set(0, 0, r * 4);
  const target = new WebGLRenderTarget(PICTURE_PX, PICTURE_PX, { samples: 4 });
  const before = gl.getRenderTarget();
  const alpha = gl.getClearAlpha();
  const px = new Uint8Array(PICTURE_PX * PICTURE_PX * 4);
  gl.setClearAlpha(0);
  gl.setRenderTarget(target);
  gl.clear();
  gl.render(alone, cam);
  gl.readRenderTargetPixels(target, 0, 0, PICTURE_PX, PICTURE_PX, px);
  gl.setRenderTarget(before);
  gl.setClearAlpha(alpha);
  target.dispose();
  const c = document.createElement("canvas");
  c.width = c.height = PICTURE_PX;
  const g2 = c.getContext("2d");
  if (!g2) return null;
  const image = g2.createImageData(PICTURE_PX, PICTURE_PX);
  // (Linear light in a render target, bottom row first.)
  for (let y = 0; y < PICTURE_PX; y += 1)
    for (let x = 0; x < PICTURE_PX; x += 1) {
      const from = ((PICTURE_PX - 1 - y) * PICTURE_PX + x) * 4;
      const to = (y * PICTURE_PX + x) * 4;
      for (let k = 0; k < 3; k += 1) {
        const v = px[from + k] / 255;
        image.data[to + k] =
          255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
      }
      image.data[to + 3] = px[from + 3];
    }
  g2.putImageData(image, 0, 0);
  return c.toDataURL();
}
