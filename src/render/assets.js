// Loading external assets (GLTF models, image textures) from src/assets/.
// Import the file URL with Vite's ?url suffix so the single-file build inlines it:
//   import oakUrl from '../assets/models/oak.glb?url';
//   const oak = await loadGLTF(oakUrl);
// Nothing uses this yet; GLTFLoader is only bundled once something imports it.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let gltf = null;
export function loadGLTF(url){ gltf ||= new GLTFLoader(); return gltf.loadAsync(url); }

const texLoader = new THREE.TextureLoader();
export async function loadTexture(url, {repeat = false, pixelated = true} = {}){
  const t = await texLoader.loadAsync(url); t.colorSpace = THREE.SRGBColorSpace;
  if (pixelated) t.magFilter = t.minFilter = THREE.NearestFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
