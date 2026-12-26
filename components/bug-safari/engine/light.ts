/** The soft sky every shiny shell reflects, made in code (no image files). */
import * as THREE from "three";

export interface SkyLook {
  top: string;
  horizon: string;
  ground: string;
  sun: string;
  /** How bright the reflected sun is. */
  sunPower: number;
}

export function skyEnvironment(
  renderer: THREE.WebGLRenderer,
  look: SkyLook
): THREE.Texture {
  const scene = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        top: { value: new THREE.Color(look.top) },
        horizon: { value: new THREE.Color(look.horizon) },
        ground: { value: new THREE.Color(look.ground) },
      },
      vertexShader:
        "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader:
        "uniform vec3 top; uniform vec3 horizon; uniform vec3 ground; varying vec3 p; void main(){ float h = normalize(p).y; vec3 c = h > 0.0 ? mix(horizon, top, pow(h, 0.6)) : mix(horizon, ground, pow(-h, 0.35)); gl_FragColor = vec4(c, 1.0); }",
    })
  );
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 16, 12),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(look.sun).multiplyScalar(look.sunPower),
    })
  );
  sun.position.set(4, 7, 4.5);
  // A broad soft window of light from the other side.
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 3),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(look.horizon).multiplyScalar(1.8),
      side: THREE.DoubleSide,
    })
  );
  fill.position.set(-6, 4, 2);
  fill.lookAt(0, 0, 0);
  scene.add(dome, sun, fill);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.03);
  pmrem.dispose();
  for (const mesh of [dome, sun, fill]) {
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }
  return target.texture;
}
