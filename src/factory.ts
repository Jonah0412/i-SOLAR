// Turns the site layout into Babylon.js meshes. Parts are merged by material,
// equipment slot and movement, which keeps draw calls low and picking per asset.
import {
  Color3,
  DirectionalLight,
  DynamicTexture,
  GlowLayer,
  Mesh,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  Texture,
  TransformNode,
  VertexBuffer,
} from "@babylonjs/core";
import { layout, materials, type Move, type Part, type Tex } from "./layout";
import { interior } from "./interior";
import { paintTexture, tileSize } from "./textures";
import { pose, type Scene as State } from "./motion";
import { models, type View } from "./models";

// Project UVs from each face's dominant axis, so textures keep a real-world
// size on any box, however long.
function worldUVs(mesh: Mesh, p: Part, tile: number) {
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!,
    normal = mesh.getVerticesData(VertexBuffer.NormalKind)!,
    uv: number[] = [];
  for (let k = 0; k < pos.length; k += 3) {
    const x = pos[k] + p.x,
      y = pos[k + 1] + p.y,
      z = pos[k + 2] + p.z,
      nx = Math.abs(normal[k]),
      ny = Math.abs(normal[k + 1]),
      nz = Math.abs(normal[k + 2]);
    if (ny >= nx && ny >= nz) uv.push(x / tile, z / tile);
    else if (nx >= nz) uv.push(z / tile, y / tile);
    else uv.push(x / tile, y / tile);
  }
  mesh.setVerticesData(VertexBuffer.UVKind, uv);
}

// Status lamp colours on the test handlers' light towers.
const beacon: Record<string, string> = {
  ledGreen: "Normal",
  ledAmber: "Warning",
  ledRed: "Critical",
};

export function factory(
  scene: Scene,
  i: number,
  sun: DirectionalLight,
  view: View,
) {
  const mats = materials(i),
    groups = new Map<string, { meshes: Mesh[]; part: Part }>(),
    textures = new Map<Tex, DynamicTexture>(),
    painted: { mesh: Mesh; mat: StandardMaterial; name: string; j: number }[] =
      [],
    movers: { node: TransformNode; mesh: Mesh; move: Move; j: number }[] = [];

  function texture(kind: Tex) {
    let t = textures.get(kind);
    if (!t) {
      t = new DynamicTexture(kind, 256, scene, true);
      paintTexture(t.getContext() as CanvasRenderingContext2D, kind);
      t.update();
      t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
      t.anisotropicFilteringLevel = 8;
      textures.set(kind, t);
    }
    return t;
  }

  for (const p of (view === "inside" ? interior(i) : layout(i)).parts) {
    const m =
      p.shape === "box"
        ? MeshBuilder.CreateBox("", { width: p.w, height: p.h, depth: p.d }, scene)
        : p.shape === "cyl"
          ? MeshBuilder.CreateCylinder(
              "",
              {
                diameterBottom: p.w,
                diameterTop: p.d,
                height: p.h,
                tessellation: p.sides ?? 12,
              },
              scene,
            )
          : MeshBuilder.CreateSphere(
              "",
              { diameterX: p.w, diameterY: p.h, diameterZ: p.d, segments: 6 },
              scene,
            );
    const tex = mats[p.mat].tex;
    if (tex) worldUVs(m, p, tileSize[tex]);
    m.position.set(p.x, p.y, p.z);
    m.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    const key = p.mat + ":" + p.j + ":" + (p.move?.id ?? "");
    if (!groups.has(key)) groups.set(key, { meshes: [], part: p });
    groups.get(key)!.meshes.push(m);
  }

  const shadows = new ShadowGenerator(2048, sun);
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  shadows.bias = 0.002;
  shadows.normalBias = 0.02;

  for (const [key, { meshes, part }] of groups) {
    const name = part.mat,
      spec = mats[name],
      mesh = Mesh.MergeMeshes(meshes, true, true)!,
      mat = new StandardMaterial(key, scene);
    mat.diffuseColor = Color3.FromHexString(spec.color);
    if (spec.tex) mat.diffuseTexture = texture(spec.tex);
    const shine = spec.shine ?? 0;
    mat.specularColor = new Color3(shine * 0.42, shine * 0.45, shine * 0.5);
    mat.specularPower = 24 + shine * 70;
    if (spec.alpha) mat.alpha = spec.alpha;
    mesh.material = mat;
    mesh.metadata = { sensor: models[i].assets[part.j]?.sensor, move: !!part.move };
    mesh.isPickable = part.j >= 0 && name !== "steam";
    mesh.receiveShadows = name !== "steam" && name !== "pool";
    if (name !== "base" && !spec.alpha) shadows.addShadowCaster(mesh);
    painted.push({ mesh, mat, name, j: part.j });
    const move = part.move;
    if (!move) mesh.freezeWorldMatrix();
    else {
      // Rotate and scale about the pivot, not the world origin.
      const node = new TransformNode("move " + move.id, scene);
      node.position.set(move.x, move.y, move.z);
      mesh.parent = node;
      mesh.position.set(-move.x, -move.y, -move.z);
      movers.push({ node, mesh, move, j: part.j });
    }
  }

  // Lamps bloom after dark.
  const glow = new GlowLayer("glow", scene, {
    mainTextureRatio: 0.5,
    blurKernelSize: 24,
  });

  const black = Color3.Black(),
    warm = new Color3(0.95, 0.74, 0.4),
    picked = new Color3(0.02, 0.3, 0.43);

  return {
    // Colours that depend on the hour, the status and the selection.
    paint(state: State, night: number, focus: number) {
      shadows.darkness = 0.28 + 0.4 * night;
      glow.intensity = 0.55 * night;
      glow.isEnabled = night > 0.05;
      for (const { mesh, mat, name, j } of painted) {
        const spec = mats[name],
          lit = spec.glow ? Color3.FromHexString(spec.glow) : black.clone();
        let colour = lit;
        if (name === "lamp") colour = lit.scale(1 + 1.1 * night);
        if (name === "glass" && j >= 0) colour = warm.scale(0.8 * night);
        if (name === "screen") colour = lit.scale(1 + 0.8 * night);
        // A handler's tower lights only the lamp that matches its status.
        if (name in beacon && j >= 8 && j !== 11) {
          const on = state.status[j] === beacon[name];
          colour = on ? lit.scale(1.5) : black;
          mat.diffuseColor = Color3.FromHexString(spec.color).scale(on ? 1 : 0.28);
        }
        if (name === "pool") mesh.visibility = night;
        const sensor = mesh.metadata.sensor;
        mat.emissiveColor =
          focus >= 0 && sensor === focus && name !== "steam" ? picked : colour;
      }
    },
    // Poses every moving part after `seconds` of motion. A stopped machine's
    // parts stay where they are.
    animate(seconds: number, state: State) {
      for (const { node, mesh, move, j } of movers) {
        const on = j < 0 || state.running[j] || move.kind === "level";
        if (move.kind === "puff") mesh.setEnabled(on);
        if (!on) continue;
        const p = pose(move, seconds, state.soc);
        node.position.set(move.x + p.dx, move.y + p.dy, move.z);
        const axis = move.axis ?? "y";
        if (move.kind === "level") node.scaling[axis] = p.level;
        else node.rotation[axis] = p.turn;
        if (move.kind === "puff") {
          node.scaling.setAll(p.scale);
          mesh.visibility = p.fade;
        }
      }
    },
  };
}
