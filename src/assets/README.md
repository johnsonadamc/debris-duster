Game assets. Import with Vite's `?url` suffix so the single-file build inlines them:

    import url from './models/rider.glb?url';
    const gltf = await loadGLTF(url);   // from src/render/assets.js

- models/: glb (binary glTF) preferred, compressed, low poly. Units are meters, +y up, facing -z.
- textures/: png/jpg/webp, small (512 px or less), power-of-two when they tile.
- Note the source and license of anything not made here in a line below.

Sources:
