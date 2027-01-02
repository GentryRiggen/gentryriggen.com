import {
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import type { Gaze } from "@/lib/tattletale/inside/types";
import { aim, fovFor } from "./dark";
import { shoot, type Look } from "./look";
import { asScreen } from "./portraits";

/** A small window on what she sees, drawn on twos. */

const W = 432;
const H = 324;
const TWOS = 1 / 12;

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class Glimpse {
  /** Where it goes on the screen, from the top left, or null: not now. */
  frame: Frame | null = null;
  private readonly target = asScreen(
    new WebGLRenderTarget(W, H, { samples: 4 })
  );
  private readonly camera = new PerspectiveCamera(
    fovFor(W / H),
    W / H,
    0.06,
    20
  );
  private readonly pane = new Scene();
  private readonly flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private late = TWOS;

  constructor() {
    const quad = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { uMap: { value: this.target.texture } },
        vertexShader: `varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader: `varying vec2 vUv; uniform sampler2D uMap;
void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb, 1.0); }`,
        depthTest: false,
        depthWrite: false,
      })
    );
    quad.frustumCulled = false;
    this.pane.add(quad);
  }

  update(dt: number): boolean {
    if (!this.frame) return false;
    this.late += dt;
    return this.late >= TWOS;
  }

  see(gl: WebGLRenderer, scene: Scene, look: Look, eye: Gaze): void {
    this.late %= TWOS;
    aim(this.camera, eye);
    shoot(look, gl, scene, this.camera, this.target, {
      as: "window",
      focus: 2.5,
    });
    gl.setRenderTarget(null);
  }

  draw(gl: WebGLRenderer, w: number, h: number): void {
    const { frame } = this;
    if (!frame) return;
    const was = gl.autoClear;
    const y = h - frame.y - frame.h;
    gl.autoClear = false;
    gl.setViewport(frame.x, y, frame.w, frame.h);
    gl.render(this.pane, this.flat);
    gl.setViewport(0, 0, w, h);
    gl.autoClear = was;
  }

  dispose(): void {
    this.target.dispose();
    this.pane.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }
}
