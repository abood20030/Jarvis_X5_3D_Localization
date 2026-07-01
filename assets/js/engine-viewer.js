import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const canvas = document.querySelector("#viewerCanvas");
const loadingBanner = document.querySelector("#loadingBanner");
const activeViewLabel = document.querySelector("#activeViewLabel");
const fullViewBtn = document.querySelector("#fullViewBtn");
const engineViewBtn = document.querySelector("#engineViewBtn");
const resetViewBtn = document.querySelector("#resetViewBtn");
const diagnosticForm = document.querySelector("#diagnosticForm");
const codeInput = document.querySelector("#codeInput");

const panel = {
  title: document.querySelector("#panelTitle"),
  system: document.querySelector("#panelSystem"),
  component: document.querySelector("#panelComponent"),
  zone: document.querySelector("#panelZone"),
  severity: document.querySelector("#panelSeverity"),
  causes: document.querySelector("#panelCauses"),
  checks: document.querySelector("#panelChecks"),
  message: document.querySelector("#panelMessage"),
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050814);
scene.fog = new THREE.Fog(0x050814, 11, 34);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 140);
camera.position.set(6, 4, 8);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxDistance = 36;
controls.minDistance = 2.2;
controls.target.set(0, 1, 0);

const targetRegistry = new Map();
const highlightedMeshes = [];
const floatingParts = [];
const diagnosticMap = {};
let marker = null;
let markerLabel = null;
let scanRing = null;
let cameraTween = null;
let activeView = "full";

const fullX5Group = new THREE.Group();
fullX5Group.name = "full_x5_view";
scene.add(fullX5Group);

const b47ExplodedEngine = new THREE.Group();
b47ExplodedEngine.name = "b47ExplodedEngine";
b47ExplodedEngine.visible = false;
scene.add(b47ExplodedEngine);

const diagnosticTargetsByCode = {
  P0301: ["cylinder_1", "injector_1"],
  P0302: ["cylinder_2", "injector_2"],
  P0303: ["cylinder_3", "injector_3"],
  P0304: ["cylinder_4", "injector_4"],
  P0299: ["turbocharger"],
  P0401: ["egr_valve"],
  DPF: ["dpf"],
  BATTERY: ["battery"],
  "FUSE BOX": ["fuse_box"],
  DDE: ["dde_module"],
};

initLights();
createB47ExplodedEngine();
createFloorGrid();
loadDiagnosticMap();
loadVehicleModel();
setView("full");
resizeRenderer();
animate();

fullViewBtn.addEventListener("click", () => setView("full"));
engineViewBtn.addEventListener("click", () => setView("engine"));
resetViewBtn?.addEventListener("click", resetActiveView);
window.addEventListener("resize", resizeRenderer);

diagnosticForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const code = normalizeCode(codeInput.value);
  if (!code) return;
  locateDiagnosticCode(code);
});

function initLights() {
  scene.add(new THREE.HemisphereLight(0x9bdcff, 0x090611, 1.7));

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(6, 8, 5);
  scene.add(key);

  const rimBlue = new THREE.PointLight(0x2fd2ff, 3.8, 22);
  rimBlue.position.set(-5, 4, -4);
  scene.add(rimBlue);

  const rimViolet = new THREE.PointLight(0x8e65ff, 3, 22);
  rimViolet.position.set(6, 3, -2);
  scene.add(rimViolet);
}

function createFloorGrid() {
  const grid = new THREE.GridHelper(30, 30, 0x31c8ff, 0x182b5a);
  grid.position.y = -0.05;
  grid.material.transparent = true;
  grid.material.opacity = 0.24;
  scene.add(grid);
}

async function loadDiagnosticMap() {
  // Primary path matches the requested prototype structure; the fallback supports
  // the current project layout if the data file is not yet mirrored into assets.
  const paths = ["assets/data/diagnostic-map.json", "data/diagnostic-map.json"];

  for (const path of paths) {
    try {
      const response = await fetch(path);
      if (!response.ok) continue;
      Object.assign(diagnosticMap, await response.json());
      setPanelMessage("Diagnostic map loaded.", false);
      return;
    } catch (error) {
      console.warn(`Unable to load ${path}`, error);
    }
  }

  setPanelMessage("Diagnostic map could not be loaded.", true);
}

function loadVehicleModel() {
  const loader = new GLTFLoader();

  loader.load(
    "assets/models/BMW_X5_F15.glb",
    (gltf) => {
      const vehicle = gltf.scene;
      vehicle.name = "BMW_X5_F15";
      fullX5Group.add(vehicle);
      normalizeModelToView(vehicle, 7.4);
      loadingBanner.classList.add("hidden");
    },
    undefined,
    (error) => {
      console.error("BMW X5 GLB load failed", error);
      loadingBanner.textContent = "BMW X5 model failed to load.";
    },
  );
}

function normalizeModelToView(model, targetSize) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = targetSize / Math.max(size.x, size.y, size.z);

  model.position.sub(center);
  model.scale.multiplyScalar(scale);

  const scaledBox = new THREE.Box3().setFromObject(model);
  model.position.y -= scaledBox.min.y;
}

function createB47ExplodedEngine() {
  targetRegistry.clear();
  floatingParts.length = 0;

  const materials = {
    block: makeDiagnosticMaterial(0x242a31, 0x07344a, 0.86, 0.34),
    head: makeDiagnosticMaterial(0x414a55, 0x0b4058, 0.78, 0.32),
    dark: makeDiagnosticMaterial(0x151a21, 0x062635, 0.72, 0.4),
    bronze: makeDiagnosticMaterial(0xb98538, 0x382408, 0.82, 0.3),
    silver: makeDiagnosticMaterial(0xb5c1cc, 0x153c52, 0.86, 0.26),
    exhaust: makeDiagnosticMaterial(0x6f7881, 0x102f40, 0.8, 0.34),
    electric: makeDiagnosticMaterial(0x203d63, 0x064c73, 0.64, 0.38),
    radiator: makeDiagnosticMaterial(0x1c2733, 0x07536c, 0.68, 0.45),
    rubber: makeDiagnosticMaterial(0x090c11, 0x02131f, 0.55, 0.5),
    blackVoid: makeDiagnosticMaterial(0x03070c, 0x000000, 0.2, 0.72),
    cyanGlass: new THREE.MeshBasicMaterial({
      color: 0x35dcff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  };

  // Position adjustment guide:
  // - X spreads components left/right across the exploded presentation.
  // - Y controls vertical separation between block, head, injectors, and labels.
  // - Z separates intake/front diagnostic boxes from exhaust/rear components.
  const positions = {
    engine_block: new THREE.Vector3(0, 1.05, 0),
    cylinder_head: new THREE.Vector3(0, 2.18, 0),
    fuel_rail: new THREE.Vector3(0, 3.28, 0.2),
    intake_manifold: new THREE.Vector3(-3.2, 2.0, 1.15),
    exhaust_manifold: new THREE.Vector3(3.05, 1.75, -1.15),
    turbocharger: new THREE.Vector3(4.35, 2.15, -1.3),
    egr_valve: new THREE.Vector3(-3.95, 2.42, 0.2),
    dpf: new THREE.Vector3(5.45, 1.05, -2.35),
    scr_catalyst: new THREE.Vector3(7.2, 1.05, -2.35),
    battery: new THREE.Vector3(-4.55, 0.78, 2.3),
    fuse_box: new THREE.Vector3(-3.05, 0.9, 2.75),
    dde_module: new THREE.Vector3(3.3, 0.86, 2.55),
    radiator: new THREE.Vector3(0, 1.52, 3.25),
    fan: new THREE.Vector3(0, 1.55, 2.72),
  };

  const block = new THREE.Group();
  block.name = "engine_block";
  addBeveledBox(block, [4.6, 1.1, 1.72], 0.12, materials.block, "beveled_block_case");
  addBox(block, [4.05, 0.08, 1.28], materials.dark, "crankcase_shadow", [0, -0.59, 0]);
  addBox(block, [4.34, 0.1, 0.12], materials.silver, "upper_gasket_front", [0, 0.58, 0.78]);
  addBox(block, [4.34, 0.1, 0.12], materials.silver, "upper_gasket_rear", [0, 0.58, -0.78]);
  for (let rib = -1.85; rib <= 1.86; rib += 0.62) {
    addBox(block, [0.06, 0.82, 0.08], materials.silver, "block_side_rib", [rib, -0.05, 0.92]);
    addBox(block, [0.06, 0.82, 0.08], materials.silver, "block_side_rib", [rib, -0.05, -0.92]);
  }
  block.position.copy(positions.engine_block);
  addComponent(block, true, 0.025, 0.2);

  const head = new THREE.Group();
  head.name = "cylinder_head";
  addBeveledBox(head, [4.8, 0.5, 1.42], 0.08, materials.head, "beveled_head_body");
  addBox(head, [4.25, 0.08, 1.1], materials.dark, "cam_cover_gap", [0, 0.31, 0]);
  addBox(head, [4.45, 0.07, 0.18], materials.silver, "cam_cover_rail_front", [0, 0.36, 0.48]);
  addBox(head, [4.45, 0.07, 0.18], materials.silver, "cam_cover_rail_rear", [0, 0.36, -0.48]);
  head.position.copy(positions.cylinder_head);
  addComponent(head, true, 0.045, 0.9);
  addConnection(positions.engine_block, positions.cylinder_head);

  const cylinderXs = [-1.65, -0.55, 0.55, 1.65];
  cylinderXs.forEach((x) => {
    const bore = addCylinder(block, 0.34, 0.34, 0.055, 56, materials.blackVoid, "cylinder_bore", [x, 0.61, 0]);
    const boreLip = addTorus(block, 0.36, 0.018, materials.silver, "machined_bore_lip", [x, 0.645, 0]);
    boreLip.rotation.x = Math.PI / 2;
    addBoltCircle(block, [x, 0.66, 0], 0.52, 6, materials.silver);
  });

  cylinderXs.forEach((x, index) => {
    const number = index + 1;
    const cylinder = new THREE.Group();
    cylinder.name = `cylinder_${number}`;
    const sleeve = addCylinder(cylinder, 0.36, 0.36, 0.84, 56, materials.dark, "cylinder_sleeve");
    sleeve.rotation.x = Math.PI / 2;
    const linerGlow = addTorus(cylinder, 0.37, 0.014, materials.cyanGlass, "cylinder_hologram_lip");
    linerGlow.rotation.x = Math.PI / 2;
    const piston = addCylinder(cylinder, 0.27, 0.27, 0.22, 48, materials.silver, "piston_crown", [0, 0.03, 0]);
    piston.rotation.x = Math.PI / 2;
    addCylinder(cylinder, 0.18, 0.18, 0.12, 32, materials.blackVoid, "piston_bowl", [0, 0.16, 0]);
    cylinder.position.set(x, 1.76, 0);
    addComponent(cylinder, true, 0.06, 1.4 + index);
    addLabel(`Cylinder ${number}`, [x, 2.18, -0.82], 0.72);
    addConnection(new THREE.Vector3(x, 1.12, 0), cylinder.position);

    const injector = new THREE.Group();
    injector.name = `injector_${number}`;
    addCylinder(injector, 0.09, 0.11, 0.24, 24, materials.bronze, "injector_solenoid", [0, 0.28, 0]);
    addCylinder(injector, 0.055, 0.07, 0.58, 24, materials.bronze, "injector_body", [0, -0.12, 0]);
    addCylinder(injector, 0.018, 0.032, 0.42, 18, materials.silver, "thin_nozzle", [0, -0.62, 0]);
    injector.position.set(x, 2.88, 0.03);
    addComponent(injector, true, 0.055, 2.1 + index);
    addConnection(cylinder.position, injector.position);
  });

  const fuelRail = new THREE.Group();
  fuelRail.name = "fuel_rail";
  const railTube = addCylinder(fuelRail, 0.105, 0.105, 4.45, 40, materials.bronze, "polished_rail_tube");
  railTube.rotation.z = Math.PI / 2;
  cylinderXs.forEach((x) => {
    addCylinder(fuelRail, 0.04, 0.04, 0.48, 18, materials.bronze, "rail_drop_line", [x, -0.28, 0]);
    addCylinder(fuelRail, 0.055, 0.055, 0.14, 18, materials.silver, "rail_coupler", [x, -0.52, 0]);
  });
  fuelRail.position.copy(positions.fuel_rail);
  addComponent(fuelRail, true, 0.04, 0.1);
  addLabel("Injectors", [0, 3.35, -0.9], 0.86);
  addLabel("Fuel Rail", [0, 3.72, 0.28], 0.78);

  const intake = new THREE.Group();
  intake.name = "intake_manifold";
  addBeveledBox(intake, [1.55, 0.5, 0.5], 0.08, materials.dark, "intake_plenum");
  const throttle = addCylinder(intake, 0.22, 0.22, 0.32, 32, materials.silver, "throttle_body", [-0.98, 0.02, 0.02]);
  throttle.rotation.z = Math.PI / 2;
  cylinderXs.forEach((x, index) => {
    const runner = addCylinder(intake, 0.075, 0.11, 1.04, 22, materials.dark, "intake_runner", [index * 0.31 - 0.46, -0.24, -0.46]);
    runner.rotation.x = Math.PI / 2;
  });
  intake.position.copy(positions.intake_manifold);
  addComponent(intake, true, 0.055, 2.6);
  addLabel("Intake Manifold", [-3.2, 2.78, 1.16], 0.84);
  addLabel("EGR Valve", [-4.1, 3.05, 0.28], 0.72);

  const exhaust = new THREE.Group();
  exhaust.name = "exhaust_manifold";
  const collector = addCylinder(exhaust, 0.16, 0.2, 1.22, 28, materials.exhaust, "exhaust_collector");
  collector.rotation.z = Math.PI / 2;
  cylinderXs.forEach((x, index) => {
    const runner = addCylinder(exhaust, 0.06, 0.085, 0.84, 22, materials.exhaust, "exhaust_runner", [index * 0.26 - 0.39, -0.1, 0.38]);
    runner.rotation.x = Math.PI / 2;
  });
  exhaust.position.copy(positions.exhaust_manifold);
  addComponent(exhaust, true, 0.045, 3.4);
  addLabel("Exhaust Manifold", [3.05, 2.3, -1.16], 0.92);

  const turbo = new THREE.Group();
  turbo.name = "turbocharger";
  const compressor = addTorus(turbo, 0.4, 0.14, materials.silver, "compressor_housing");
  compressor.rotation.y = Math.PI / 2;
  const turbine = addTorus(turbo, 0.31, 0.11, materials.exhaust, "turbine_housing", [0.52, 0, 0]);
  turbine.rotation.y = Math.PI / 2;
  const core = addCylinder(turbo, 0.12, 0.12, 0.6, 32, materials.silver, "turbo_core", [0.26, 0, 0]);
  core.rotation.z = Math.PI / 2;
  addTurboWheel(turbo, [-0.02, 0, 0], materials.dark);
  addTurboWheel(turbo, [0.54, 0, 0], materials.dark);
  const outlet = addCylinder(turbo, 0.11, 0.14, 0.52, 28, materials.silver, "compressor_outlet", [-0.35, 0.32, 0]);
  outlet.rotation.x = Math.PI / 2;
  turbo.position.copy(positions.turbocharger);
  addComponent(turbo, true, 0.08, 4.1);
  addLabel("Turbocharger", [4.4, 2.92, -1.28], 0.82);
  addConnection(positions.exhaust_manifold, positions.turbocharger);

  const egr = new THREE.Group();
  egr.name = "egr_valve";
  addBeveledBox(egr, [0.56, 0.44, 0.48], 0.07, materials.silver, "egr_body");
  addCylinder(egr, 0.2, 0.2, 0.2, 32, materials.electric, "egr_actuator", [0, 0.35, 0]);
  const egrPipe = addCylinder(egr, 0.07, 0.07, 0.72, 20, materials.exhaust, "egr_pipe", [0.43, 0.02, 0]);
  egrPipe.rotation.z = Math.PI / 2;
  egr.position.copy(positions.egr_valve);
  addComponent(egr, true, 0.07, 4.7);
  addConnection(positions.intake_manifold, positions.egr_valve);

  const dpf = createExhaustCan("dpf", materials.silver, 1.55, 0.3);
  dpf.position.copy(positions.dpf);
  addComponent(dpf, true, 0.04, 1.8);
  addLabel("DPF", [5.45, 1.72, -2.35], 0.62);
  addConnection(positions.turbocharger, positions.dpf);

  const scr = createExhaustCan("scr_catalyst", materials.silver, 1.75, 0.32);
  scr.position.copy(positions.scr_catalyst);
  addComponent(scr, true, 0.04, 2.3);
  addLabel("SCR Catalyst", [7.2, 1.76, -2.35], 0.78);
  addConnection(positions.dpf, positions.scr_catalyst);

  const battery = new THREE.Group();
  battery.name = "battery";
  addBeveledBox(battery, [0.95, 0.52, 0.66], 0.06, materials.dark, "battery_case");
  addBox(battery, [0.7, 0.03, 0.44], materials.electric, "battery_top_plate", [0, 0.29, 0]);
  addBox(battery, [0.14, 0.08, 0.14], materials.bronze, "positive_terminal", [-0.28, 0.31, 0.18]);
  addBox(battery, [0.14, 0.08, 0.14], materials.silver, "negative_terminal", [0.28, 0.31, 0.18]);
  battery.position.copy(positions.battery);
  addComponent(battery, true, 0.04, 5.1);
  addLabel("Battery", [-4.55, 1.48, 2.3], 0.66);

  const fuseBox = new THREE.Group();
  fuseBox.name = "fuse_box";
  addBeveledBox(fuseBox, [0.92, 0.36, 0.72], 0.05, materials.electric, "fuse_base");
  addBox(fuseBox, [0.72, 0.07, 0.52], materials.silver, "fuse_lid", [0, 0.24, 0]);
  for (let slot = -0.24; slot <= 0.25; slot += 0.16) {
    addBox(fuseBox, [0.06, 0.03, 0.34], materials.bronze, "fuse_slot", [slot, 0.31, 0]);
  }
  fuseBox.position.copy(positions.fuse_box);
  addComponent(fuseBox, true, 0.045, 5.8);
  addLabel("Fuse Box", [-3.05, 1.48, 2.75], 0.68);

  const dde = new THREE.Group();
  dde.name = "dde_module";
  addBeveledBox(dde, [1.08, 0.26, 0.76], 0.05, materials.electric, "dde_case");
  addBox(dde, [0.18, 0.16, 0.64], materials.bronze, "dde_connector", [0.65, 0, 0]);
  addBox(dde, [0.7, 0.035, 0.5], materials.silver, "dde_heat_sink", [-0.08, 0.17, 0]);
  dde.position.copy(positions.dde_module);
  addComponent(dde, true, 0.045, 6.3);
  addLabel("DDE Module", [3.3, 1.42, 2.55], 0.72);

  const radiator = new THREE.Group();
  radiator.name = "radiator";
  addBeveledBox(radiator, [2.9, 1.45, 0.18], 0.06, materials.radiator, "radiator_core");
  for (let i = -5; i <= 5; i += 1) {
    addBox(radiator, [0.03, 1.32, 0.03], materials.silver, "radiator_fin", [i * 0.22, 0, -0.12]);
  }
  radiator.position.copy(positions.radiator);
  addComponent(radiator, true, 0.025, 1.1);
  addLabel("Radiator", [0, 2.45, 3.25], 0.72);

  const fan = new THREE.Group();
  fan.name = "fan";
  const hub = addCylinder(fan, 0.18, 0.18, 0.14, 32, materials.silver, "fan_hub");
  hub.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const blade = addBox(fan, [0.16, 0.46, 0.035], materials.rubber, "fan_blade", [
      Math.sin(angle) * 0.33,
      Math.cos(angle) * 0.33,
      0,
    ]);
    blade.rotation.z = -angle;
  }
  fan.position.copy(positions.fan);
  addComponent(fan, true, 0.04, 3.1);
  addLabel("Fan", [0, 2.25, 2.72], 0.52);

  createHologramRings();
  console.log("Engine hologram improved");
}

function createExhaustCan(name, material, length, radius) {
  const group = new THREE.Group();
  group.name = name;

  const body = addCylinder(group, radius, radius, length, 48, material, `${name}_body`);
  body.rotation.z = Math.PI / 2;

  const inlet = addCylinder(group, radius * 0.42, radius * 0.42, 0.52, 24, material, `${name}_inlet`, [-length / 2 - 0.34, 0, 0]);
  inlet.rotation.z = Math.PI / 2;

  const outlet = addCylinder(group, radius * 0.42, radius * 0.42, 0.52, 24, material, `${name}_outlet`, [length / 2 + 0.34, 0, 0]);
  outlet.rotation.z = Math.PI / 2;

  return group;
}

function addComponent(object, register, floatAmplitude, floatPhase) {
  b47ExplodedEngine.add(object);
  if (register) registerDiagnosticObject(object.name, object);
  object.userData.basePosition = object.position.clone();
  object.userData.floatAmplitude = floatAmplitude;
  object.userData.floatPhase = floatPhase;
  floatingParts.push(object);
}

function addBeveledBox(parent, size, radius, material, name, position = [0, 0, 0]) {
  const [width, height, depth] = size;
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const safeRadius = Math.min(radius, halfWidth - 0.01, halfHeight - 0.01);
  const shape = new THREE.Shape();

  shape.moveTo(-halfWidth + safeRadius, -halfHeight);
  shape.lineTo(halfWidth - safeRadius, -halfHeight);
  shape.quadraticCurveTo(halfWidth, -halfHeight, halfWidth, -halfHeight + safeRadius);
  shape.lineTo(halfWidth, halfHeight - safeRadius);
  shape.quadraticCurveTo(halfWidth, halfHeight, halfWidth - safeRadius, halfHeight);
  shape.lineTo(-halfWidth + safeRadius, halfHeight);
  shape.quadraticCurveTo(-halfWidth, halfHeight, -halfWidth, halfHeight - safeRadius);
  shape.lineTo(-halfWidth, -halfHeight + safeRadius);
  shape.quadraticCurveTo(-halfWidth, -halfHeight, -halfWidth + safeRadius, -halfHeight);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: Math.min(safeRadius * 0.38, 0.045),
    bevelThickness: Math.min(safeRadius * 0.5, 0.055),
    bevelSegments: 3,
    steps: 1,
  });
  geometry.center();

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  parent.add(mesh);
  addCyanEdges(mesh);
  return mesh;
}

function addBoltCircle(parent, center, radius, count, material) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const bolt = addCylinder(
      parent,
      0.035,
      0.035,
      0.055,
      14,
      material,
      "machined_bolt",
      [center[0] + Math.cos(angle) * radius, center[1], center[2] + Math.sin(angle) * radius],
    );
    bolt.rotation.y = angle;
  }
}

function addTurboWheel(parent, position, material) {
  const wheel = new THREE.Group();
  wheel.name = "turbo_impeller";
  wheel.position.set(...position);

  const hub = addCylinder(wheel, 0.08, 0.08, 0.08, 24, material, "impeller_hub");
  hub.rotation.z = Math.PI / 2;

  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const blade = addBox(wheel, [0.028, 0.2, 0.04], material, "impeller_blade", [
      0,
      Math.sin(angle) * 0.14,
      Math.cos(angle) * 0.14,
    ]);
    blade.rotation.x = angle;
    blade.rotation.z = Math.PI / 7;
  }

  parent.add(wheel);
  return wheel;
}

function addBox(parent, size, material, name, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name;
  mesh.position.set(...position);
  parent.add(mesh);
  addCyanEdges(mesh);
  return mesh;
}

function addCylinder(parent, radiusTop, radiusBottom, height, segments, material, name, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
  );
  mesh.name = name;
  mesh.position.set(...position);
  parent.add(mesh);
  addCyanEdges(mesh);
  return mesh;
}

function addTorus(parent, radius, tube, material, name, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 18, 54), material);
  mesh.name = name;
  mesh.position.set(...position);
  parent.add(mesh);
  addCyanEdges(mesh);
  return mesh;
}

function addCyanEdges(mesh) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({
      color: 0x35dcff,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  edges.name = `${mesh.name}_cyan_edges`;
  mesh.add(edges);
}

function addConnection(from, to) {
  const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({
      color: 0x31c8ff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  line.name = "exploded_connection_line";
  b47ExplodedEngine.add(line);
}

function createHologramRings() {
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x31c8ff,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  [2.8, 4.1, 5.5].forEach((radius, index) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.01, 8, 120), ringMaterial.clone());
    ring.name = `hologram_static_ring_${index + 1}`;
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.18 + index * 0.04;
    b47ExplodedEngine.add(ring);
  });

  scanRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.75, 0.018, 8, 140),
    new THREE.MeshBasicMaterial({
      color: 0x73e7ff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  scanRing.name = "hologram_vertical_scan_ring";
  scanRing.rotation.x = Math.PI / 2;
  b47ExplodedEngine.add(scanRing);

  for (let y = 0.7; y <= 3.8; y += 0.42) {
    const line = new THREE.Mesh(
      new THREE.TorusGeometry(4.9, 0.004, 6, 96),
      new THREE.MeshBasicMaterial({
        color: 0x1bb8ff,
        transparent: true,
        opacity: 0.075,
        depthWrite: false,
      }),
    );
    line.name = "hologram_scan_line";
    line.rotation.x = Math.PI / 2;
    line.position.y = y;
    b47ExplodedEngine.add(line);
  }
}

function addLabel(text, position, width = 0.7) {
  const label = createTextSprite(text, {
    fill: "rgba(6, 18, 34, 0.7)",
    stroke: "rgba(49, 200, 255, 0.95)",
    text: "#dff8ff",
    fontSize: 34,
  });
  label.name = `label_${text.toLowerCase().replace(/\s+/g, "_")}`;
  label.position.set(...position);
  label.scale.set(width, width * 0.22, 1);
  b47ExplodedEngine.add(label);
  return label;
}

function createTextSprite(text, theme) {
  const canvasElement = document.createElement("canvas");
  canvasElement.width = 512;
  canvasElement.height = 128;

  const context = canvasElement.getContext("2d");
  context.clearRect(0, 0, canvasElement.width, canvasElement.height);
  context.fillStyle = theme.fill;
  context.strokeStyle = theme.stroke;
  context.lineWidth = 3;
  context.fillRect(8, 26, 496, 74);
  context.strokeRect(8, 26, 496, 74);
  context.font = `700 ${theme.fontSize}px Inter, Arial, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = theme.text;
  context.fillText(text, 256, 64, 468);

  const texture = new THREE.CanvasTexture(canvasElement);
  texture.colorSpace = THREE.SRGBColorSpace;

  return new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
}

function makeDiagnosticMaterial(color, emissive, metalness, roughness) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 0.12,
    metalness,
    roughness,
  });
}

function registerDiagnosticObject(name, object) {
  // Keep direct handles for fast localization without relying on scene searches.
  targetRegistry.set(name, object);
  object.userData.diagnosticTarget = true;
}

function normalizeCode(value) {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

function locateDiagnosticCode(code) {
  const data = diagnosticMap[code];

  if (!data) {
    clearHighlight();
    setPanelMessage(`No diagnostic target found for "${code}".`, true);
    return;
  }

  const targetNames = diagnosticTargetsByCode[code] ?? [data.targetObject];
  const targets = targetNames.map((name) => targetRegistry.get(name)).filter(Boolean);
  console.log("Diagnostic target selected", { code, targetNames });
  setView("engine");
  renderDiagnosticPanel(data);

  if (!targets.length) {
    setPanelMessage(`Diagnostic target "${data.targetObject}" is not in the 3D model.`, true);
    return;
  }

  clearHighlight();
  targets.forEach((target) => highlightObject(target));
  placeMarker(targets, data, code);
  focusCameraOn(targets);
  setPanelMessage(`Localized target objects: ${targetNames.join(", ")}`, false);
}

function renderDiagnosticPanel(data) {
  panel.title.textContent = data.title ?? "Diagnostic Item";
  panel.system.textContent = data.system ?? "-";
  panel.component.textContent = data.component ?? "-";
  panel.zone.textContent = data.zone ?? "-";
  panel.severity.textContent = data.severity ?? "-";
  panel.severity.className = `severity ${(data.severity ?? "").toLowerCase()}`;
  renderList(panel.causes, data.causes);
  renderList(panel.checks, data.safeChecks);
}

function renderList(element, items = []) {
  element.replaceChildren();
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    element.appendChild(li);
  });
}

function setPanelMessage(message, isError) {
  panel.message.textContent = message;
  panel.message.classList.toggle("error", isError);
}

function highlightObject(object) {
  object.traverse((child) => {
    if (!child.isMesh || !child.material) return;

    const originalMaterial = child.material;
    const clonedMaterial = Array.isArray(originalMaterial)
      ? originalMaterial.map((material) => material.clone())
      : originalMaterial.clone();

    child.material = clonedMaterial;

    const materials = Array.isArray(clonedMaterial) ? clonedMaterial : [clonedMaterial];
    materials.forEach((material) => {
      material.color.set(0xff174d);
      if (material.emissive) material.emissive.set(0xff174d);
      material.emissiveIntensity = 1.05;
      material.userData.selectedPulse = true;
    });

    highlightedMeshes.push({ mesh: child, originalMaterial, clonedMaterial });
  });
  console.log("Highlight applied", object.name);
}

function clearHighlight() {
  highlightedMeshes.splice(0).forEach((entry) => {
    const clonedMaterials = Array.isArray(entry.clonedMaterial)
      ? entry.clonedMaterial
      : [entry.clonedMaterial];

    clonedMaterials.forEach((material) => material.dispose());
    entry.mesh.material = entry.originalMaterial;
  });

  if (marker) {
    marker.traverse((child) => {
      if (child.material?.map) child.material.map.dispose();
      if (child.material) child.material.dispose();
      if (child.geometry) child.geometry.dispose();
    });
    marker.removeFromParent();
    marker = null;
    markerLabel = null;
  }
}

function placeMarker(objects, data, code) {
  const box = getBoxForObjects(objects);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  center.y = box.max.y + Math.max(0.48, size.y * 0.5);

  marker = new THREE.Group();
  marker.name = "diagnostic_marker";

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0xff285d, transparent: true, opacity: 0.95 }),
  );
  glow.material.userData.markerPulse = true;
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.02, 12, 56),
    new THREE.MeshBasicMaterial({ color: 0xff7b9a, transparent: true, opacity: 0.9 }),
  );
  halo.rotation.x = Math.PI / 2;

  markerLabel = createTextSprite(`${code} — ${data.title}`, {
    fill: "rgba(52, 5, 18, 0.78)",
    stroke: "rgba(255, 51, 95, 0.96)",
    text: "#fff3f6",
    fontSize: 31,
  });
  markerLabel.name = "diagnostic_marker_label";
  markerLabel.position.set(0, 0.52, 0);
  markerLabel.scale.set(1.8, 0.4, 1);

  const markerLight = new THREE.PointLight(0xff335f, 2.1, 3.2);
  marker.add(glow, halo, markerLight, markerLabel);
  b47ExplodedEngine.add(marker);
  marker.position.copy(b47ExplodedEngine.worldToLocal(center));
}

function focusCameraOn(objects) {
  const box = getBoxForObjects(objects);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const distance = Math.max(5.2, Math.max(size.x, size.y, size.z) * 5.1);
  const offset = new THREE.Vector3(distance * 0.9, distance * 0.58, distance * 0.86);
  const target = center.clone().add(new THREE.Vector3(0, 0.22, 0));

  cameraTween = {
    startCamera: camera.position.clone(),
    endCamera: center.clone().add(offset),
    startTarget: controls.target.clone(),
    endTarget: target,
    progress: 0,
  };
  console.log("Camera focused", objects.map((object) => object.name));
}

function getBoxForObjects(objects) {
  const box = new THREE.Box3();
  objects.forEach((object) => box.expandByObject(object));
  return box;
}

function setView(view) {
  activeView = view;
  fullX5Group.visible = view === "full";
  b47ExplodedEngine.visible = view === "engine";
  fullViewBtn.classList.toggle("active", view === "full");
  engineViewBtn.classList.toggle("active", view === "engine");
  activeViewLabel.textContent = view === "full" ? "Full X5 View" : "Engine Diagnostic View";

  if (view === "full") {
    moveCameraTo(new THREE.Vector3(6.2, 3.8, 7.2), new THREE.Vector3(0, 1.1, 0));
  } else {
    moveCameraTo(new THREE.Vector3(7.4, 4.45, 8.1), new THREE.Vector3(0.9, 1.75, 0.15));
  }
}

function moveCameraTo(position, target) {
  cameraTween = {
    startCamera: camera.position.clone(),
    endCamera: position,
    startTarget: controls.target.clone(),
    endTarget: target,
    progress: 0,
  };
}

function resetActiveView() {
  if (activeView === "engine") {
    b47ExplodedEngine.rotation.y = 0;
  }
  setView(activeView);
}

function updateCameraTween() {
  if (!cameraTween) return;

  cameraTween.progress = Math.min(cameraTween.progress + 0.035, 1);
  const t = smoothStep(cameraTween.progress);
  camera.position.lerpVectors(cameraTween.startCamera, cameraTween.endCamera, t);
  controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, t);

  if (cameraTween.progress >= 1) {
    cameraTween = null;
  }
}

function smoothStep(value) {
  return value * value * (3 - 2 * value);
}

function resizeRenderer() {
  const rect = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / Math.max(rect.height, 1);
  camera.updateProjectionMatrix();
}

function updateHologramAnimation(time) {
  if (activeView !== "engine") return;

  b47ExplodedEngine.rotation.y += 0.00075;

  floatingParts.forEach((part) => {
    const base = part.userData.basePosition;
    const amplitude = part.userData.floatAmplitude ?? 0.03;
    const phase = part.userData.floatPhase ?? 0;
    part.position.y = base.y + Math.sin(time * 0.0012 + phase) * amplitude;
  });

  if (scanRing) {
    const cycle = (time * 0.00018) % 1;
    scanRing.position.y = 0.22 + cycle * 4.15;
    scanRing.material.opacity = 0.24 + Math.sin(time * 0.004) * 0.14;
  }

  highlightedMeshes.forEach((entry) => {
    const materials = Array.isArray(entry.clonedMaterial)
      ? entry.clonedMaterial
      : [entry.clonedMaterial];
    materials.forEach((material) => {
      if (material.userData.selectedPulse) {
        material.emissiveIntensity = 0.78 + Math.sin(time * 0.007) * 0.32;
      }
    });
  });

  if (marker) {
    marker.rotation.y += 0.035;
    marker.position.y += Math.sin(time * 0.006) * 0.0018;
    marker.traverse((child) => {
      if (child.material?.userData.markerPulse) {
        child.material.opacity = 0.72 + Math.sin(time * 0.0075) * 0.23;
        child.scale.setScalar(0.9 + Math.sin(time * 0.0075) * 0.16);
      }
    });
  }
}

function animate() {
  requestAnimationFrame(animate);
  const time = performance.now();

  updateCameraTween();
  updateHologramAnimation(time);
  controls.update();
  renderer.render(scene, camera);
}
