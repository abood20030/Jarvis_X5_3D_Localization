import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { COMPONENT_MODELS } from "../../data/componentModels.js";
import { VEHICLE_HOTSPOTS } from "../../data/vehicleLocalizationMap.js";

const MODEL_BASE_PATH = "assets/models/engine/";
const VEHICLE_MODEL_PATH = "assets/models/BMW_X5_F15.glb";
const HIGHLIGHT_COLOR = 0xff2d5f;
const NORMAL_MARKER_COLOR = 0x31c8ff;

const canvas = document.querySelector("#viewerCanvas");
const loadingBanner = document.querySelector("#loadingBanner");
const activeViewLabel = document.querySelector("#activeViewLabel");
const vehicleViewBtn = document.querySelector("#fullViewBtn");
const componentViewBtn = document.querySelector("#engineViewBtn");
const bothViewBtn = document.querySelector("#bothViewBtn");
const resetViewBtn = document.querySelector("#resetViewBtn");
const diagnosticForm = document.querySelector("#diagnosticForm");
const codeInput = document.querySelector("#codeInput");
const componentList = document.querySelector("#componentList");
const componentCount = document.querySelector("#componentCount");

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

const diagnosticTargets = {
  P0301: {
    cylinderIndex: 1,
    locatorIds: ["cylinder_1", "injector_1", "cylinder_1_bore"],
    componentIds: ["cylinder_head", "fuel_rail_injectors", "engine_block", "pistons_crankshaft"],
    labels: ["Cylinder 1", "Injector 1", "Cylinder 1 Bore"],
    lowerBlockTarget: true,
  },
  P0302: {
    cylinderIndex: 2,
    locatorIds: ["cylinder_2", "injector_2", "cylinder_2_bore"],
    componentIds: ["cylinder_head", "fuel_rail_injectors", "engine_block", "pistons_crankshaft"],
    labels: ["Cylinder 2", "Injector 2", "Cylinder 2 Bore"],
    lowerBlockTarget: true,
  },
  P0303: {
    cylinderIndex: 3,
    locatorIds: ["cylinder_3", "injector_3", "cylinder_3_bore"],
    componentIds: ["cylinder_head", "fuel_rail_injectors", "engine_block", "pistons_crankshaft"],
    labels: ["Cylinder 3", "Injector 3", "Cylinder 3 Bore"],
    lowerBlockTarget: true,
  },
  P0304: {
    cylinderIndex: 4,
    locatorIds: ["cylinder_4", "injector_4", "cylinder_4_bore"],
    componentIds: ["cylinder_head", "fuel_rail_injectors", "engine_block", "pistons_crankshaft"],
    labels: ["Cylinder 4", "Injector 4", "Cylinder 4 Bore"],
    lowerBlockTarget: true,
  },
  P0299: {
    locatorIds: ["turbocharger"],
    componentIds: ["turbo"],
    labels: ["Turbocharger"],
  },
  P0401: {
    locatorIds: ["egr_valve"],
    componentIds: ["intake_manifold"],
    labels: ["EGR / Intake Flow"],
  },
  DPF: {
    locatorIds: ["dpf"],
    componentIds: ["dpf_locator", "turbo"],
    vehicleLocationIds: ["underbody_dpf_exhaust_filter"],
    labels: ["DPF / Exhaust Filter"],
  },
  BATTERY: {
    locatorIds: ["battery"],
    componentIds: ["battery", "alternator"],
    vehicleLocationIds: ["battery_approx"],
    labels: ["Battery"],
  },
  "FUSE BOX": {
    locatorIds: ["fuse_box"],
    componentIds: ["fuse_box"],
    vehicleLocationIds: [
      "fuse_relay_13",
      "fuse_relay_12",
      "fuse_relay_7",
      "fuse_relay_4",
      "fuse_relay_3",
      "fuse_relay_2",
      "fuse_relay_5",
      "fuse_relay_6",
      "fuse_relay_8",
      "fuse_relay_9",
      "fuse_relay_10",
      "fuse_relay_1",
      "fuse_relay_11",
    ],
    labels: ["Fuse Box"],
  },
  DDE: {
    locatorIds: ["dde_module"],
    componentIds: ["dde_module"],
    vehicleLocationIds: ["control_unit_e1"],
    labels: ["DDE / Engine ECU"],
  },
};

const engineLocators = {
  cylinder_1: new THREE.Vector3(-0.92, 0.58, 0.22),
  cylinder_2: new THREE.Vector3(-0.32, 0.58, 0.22),
  cylinder_3: new THREE.Vector3(0.32, 0.58, 0.22),
  cylinder_4: new THREE.Vector3(0.92, 0.58, 0.22),
  cylinder_1_bore: new THREE.Vector3(-0.92, -1.48, 0.22),
  cylinder_2_bore: new THREE.Vector3(-0.32, -1.48, 0.22),
  cylinder_3_bore: new THREE.Vector3(0.32, -1.48, 0.22),
  cylinder_4_bore: new THREE.Vector3(0.92, -1.48, 0.22),
  injector_1: new THREE.Vector3(-0.92, 1.45, 0.35),
  injector_2: new THREE.Vector3(-0.32, 1.45, 0.35),
  injector_3: new THREE.Vector3(0.32, 1.45, 0.35),
  injector_4: new THREE.Vector3(0.92, 1.45, 0.35),
  turbocharger: new THREE.Vector3(-3.85, 0.42, 0.08),
  egr_valve: new THREE.Vector3(-1.62, 2.12, 0.58),
  dpf: new THREE.Vector3(-4.75, -0.42, -1.56),
  battery: new THREE.Vector3(-5.05, -0.86, 1.72),
  fuse_box: new THREE.Vector3(-5.0, -0.02, 2.14),
  dde_module: new THREE.Vector3(5.12, -0.18, 1.46),
  fuel_pump: new THREE.Vector3(1.45, 2.05, -0.52),
  ac_compressor: new THREE.Vector3(4.65, -2.38, -0.28),
  cam_shafts: new THREE.Vector3(2.05, 1.34, 0.42),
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
renderer.toneMappingExposure = 1.16;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxDistance = 38;
controls.minDistance = 2.2;
controls.target.set(0, 1, 0);

const loader = new GLTFLoader();
const diagnosticMap = {};
const enginePartRegistry = new Map();
const vehicleHotspotRegistry = new Map();
const enginePartLoadPromises = new Map();
const floatingParts = [];
const highlightedMeshes = [];
const activeVehicleHotspotIds = new Set();

let diagnosticMarker = null;
let scanRing = null;
let cameraTween = null;
let activeView = "vehicle";
let engineLoaded = false;
let vehicleLoaded = false;
let engineLoadPromise = null;
let vehicleLoadPromise = null;
let baseEngineScale = 1;
let activeComponentId = null;

const fullX5Group = new THREE.Group();
fullX5Group.name = "vehicle_localization_group";
scene.add(fullX5Group);

const vehicleHotspotGroup = new THREE.Group();
vehicleHotspotGroup.name = "vehicle_hotspot_group";
fullX5Group.add(vehicleHotspotGroup);

const realisticEngineGroup = new THREE.Group();
realisticEngineGroup.name = "realisticEngineGroup";
realisticEngineGroup.visible = false;
scene.add(realisticEngineGroup);
window.__JARVIS_ENGINE_GROUP_NAME = realisticEngineGroup.name;

initLights();
createFloorGrid();
loadDiagnosticMap();
renderComponentList();
createVehicleHotspots();
loadVehicleModel();
setView("vehicle");
resizeRenderer();
animate();

vehicleViewBtn?.addEventListener("click", () => setView("vehicle"));
componentViewBtn?.addEventListener("click", () => setView("component"));
bothViewBtn?.addEventListener("click", () => setView("both"));
resetViewBtn?.addEventListener("click", resetActiveView);
window.addEventListener("resize", resizeRenderer);

diagnosticForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = codeInput.value.trim();
  if (!query) return;
  locateQuery(query);
});

function initLights() {
  scene.add(new THREE.HemisphereLight(0x9bdcff, 0x090611, 1.9));

  const key = new THREE.DirectionalLight(0xffffff, 2.75);
  key.position.set(6, 9, 5);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x8fdfff, 1.45);
  fill.position.set(-7, 4, -5);
  scene.add(fill);

  const rimBlue = new THREE.PointLight(0x2fd2ff, 4.4, 24);
  rimBlue.position.set(-5, 4, -4);
  scene.add(rimBlue);

  const rimViolet = new THREE.PointLight(0x8e65ff, 2.5, 22);
  rimViolet.position.set(6, 3, -2);
  scene.add(rimViolet);
}

function createFloorGrid() {
  const grid = new THREE.GridHelper(32, 32, 0x31c8ff, 0x182b5a);
  grid.position.y = -0.05;
  grid.material.transparent = true;
  grid.material.opacity = 0.24;
  scene.add(grid);
}

async function loadDiagnosticMap() {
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

function renderComponentList() {
  if (!componentList) return;
  componentCount.textContent = String(COMPONENT_MODELS.length);
  componentList.replaceChildren();

  COMPONENT_MODELS.forEach((component) => {
    const card = document.createElement("article");
    card.className = "component-card";
    card.dataset.componentId = component.id;

    const header = document.createElement("div");
    header.className = "component-card-header";

    const title = document.createElement("h4");
    title.textContent = component.label;

    const category = document.createElement("span");
    category.className = "component-category";
    category.textContent = component.category;

    const use = document.createElement("p");
    use.className = "component-use";
    use.textContent = component.diagnosticUse;

    const actions = document.createElement("div");
    actions.className = "component-actions";

    const focusButton = document.createElement("button");
    focusButton.type = "button";
    focusButton.textContent = "Focus Part";
    focusButton.addEventListener("click", () => locateComponent(component.id, { mode: "component" }));

    const vehicleButton = document.createElement("button");
    vehicleButton.type = "button";
    vehicleButton.textContent = "Locate on Vehicle";
    vehicleButton.addEventListener("click", () => locateComponent(component.id, { mode: "vehicle" }));

    header.append(title, category);
    actions.append(focusButton, vehicleButton);
    card.append(header, use, actions);
    componentList.append(card);
  });
}

function updateComponentListSelection(componentId) {
  window.__JARVIS_ACTIVE_COMPONENT_ID = componentId;
  document.querySelectorAll(".component-card").forEach((card) => {
    card.classList.toggle("is-active", card.dataset.componentId === componentId);
  });
}

function loadVehicleModel() {
  if (vehicleLoadPromise) return vehicleLoadPromise;

  vehicleLoadPromise = new Promise((resolve) => {
    loader.load(
      VEHICLE_MODEL_PATH,
      (gltf) => {
        const vehicle = gltf.scene;
        vehicle.name = "BMW_X5_F15";
        fullX5Group.add(vehicle);
        normalizeModelToView(vehicle, 7.4);
        vehicleLoaded = true;
        window.__JARVIS_VEHICLE_READY = true;
        if (activeView === "vehicle" || activeView === "both") {
          loadingBanner.classList.add("hidden");
        }
        resolve(vehicle);
      },
      undefined,
      (error) => {
        console.error(`GLB load failed: ${VEHICLE_MODEL_PATH}`, error);
        loadingBanner.textContent = "BMW X5 model failed to load.";
        resolve(null);
      },
    );
  });

  return vehicleLoadPromise;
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

async function ensureRealisticEnginePartsLoaded() {
  if (engineLoaded) return;
  if (!engineLoadPromise) {
    engineLoadPromise = loadRealisticEngineParts();
  }
  await engineLoadPromise;
}

async function loadRealisticEngineParts() {
  window.__JARVIS_PRIMITIVE_REMOVED = true;
  loadingBanner.classList.remove("hidden");
  loadingBanner.textContent = "Loading realistic B47 engine parts...";

  createHologramRings();

  await Promise.all(COMPONENT_MODELS.map((component) => ensureEnginePartLoaded(component.id)));
  scaleRealisticEngineGroupToFit();
  engineLoaded = true;
  window.__JARVIS_ENGINE_READY = true;
  window.__JARVIS_ENGINE_PART_COUNT = enginePartRegistry.size;
  applyGroupLayout();
  console.log(`Realistic GLB engine parts loaded: ${enginePartRegistry.size}/${COMPONENT_MODELS.length}`);
  if (activeView === "component" || activeView === "both") loadingBanner.classList.add("hidden");
}

function ensureEnginePartLoaded(componentId) {
  const existing = enginePartRegistry.get(componentId);
  if (existing) return Promise.resolve(existing);

  const config = COMPONENT_MODELS.find((component) => component.id === componentId);
  if (!config) return Promise.resolve(null);

  if (!enginePartLoadPromises.has(componentId)) {
    enginePartLoadPromises.set(
      componentId,
      loadEnginePartSafely(config).then((part) => {
        if (part && !part.parent) realisticEngineGroup.add(part);
        return part;
      }),
    );
  }

  return enginePartLoadPromises.get(componentId);
}

function loadEnginePartSafely(config) {
  return new Promise((resolve) => {
    const filePath = `${MODEL_BASE_PATH}${config.file}`;
    loader.load(
      filePath,
      (gltf) => {
        const partGroup = new THREE.Group();
        partGroup.name = config.id;
        partGroup.position.set(...config.position);
        partGroup.rotation.set(...config.rotation);

        const model = gltf.scene;
        model.name = `${config.id}_model`;
        normalizeLoadedPart(model, config.fitSize);
        prepareMaterialsForHighlight(model);
        partGroup.add(model);

        partGroup.userData.basePosition = partGroup.position.clone();
        partGroup.userData.floatAmplitude = 0.035;
        partGroup.userData.floatPhase = config.floatPhase ?? 0;
        partGroup.userData.partLabel = config.label;
        partGroup.userData.componentId = config.id;
        partGroup.userData.vehicleLocationIds = config.vehicleLocationIds ?? [];
        floatingParts.push(partGroup);
        enginePartRegistry.set(config.id, partGroup);

        addEngineLabel(config);
        resolve(partGroup);
      },
      undefined,
      (error) => {
        console.error(`GLB load failed: ${config.file}`, error);
        resolve(null);
      },
    );
  });
}

function normalizeLoadedPart(model, targetSize) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxSize = Math.max(size.x, size.y, size.z);
  const scale = maxSize > 0 ? targetSize / maxSize : 1;

  model.position.sub(center);
  model.scale.multiplyScalar(scale);

  model.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
  });
}

function prepareMaterialsForHighlight(model) {
  model.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    const clonedMaterials = materials.map((material) => {
      const cloned = material.clone();
      cloned.userData.originalEmissive = cloned.emissive?.clone();
      cloned.userData.originalEmissiveIntensity = cloned.emissiveIntensity ?? 0;
      cloned.userData.originalColor = cloned.color?.clone();
      return cloned;
    });
    child.material = Array.isArray(child.material) ? clonedMaterials : clonedMaterials[0];
  });
}

function scaleRealisticEngineGroupToFit() {
  realisticEngineGroup.position.set(0, 0, 0);
  realisticEngineGroup.scale.setScalar(1);

  const box = new THREE.Box3().setFromObject(realisticEngineGroup);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxSize = Math.max(size.x, size.y, size.z);
  baseEngineScale = maxSize > 0 ? 6.9 / maxSize : 1;

  realisticEngineGroup.position.sub(center.multiplyScalar(baseEngineScale));
  realisticEngineGroup.scale.setScalar(baseEngineScale);
}

function createHologramRings() {
  if (scanRing) return;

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
    ring.position.y = -3.85 + index * 0.04;
    realisticEngineGroup.add(ring);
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
  realisticEngineGroup.add(scanRing);
}

function addEngineLabel(config) {
  const offset = config.labelOffset ?? [0, 0.82, 0];
  const label = createTextSprite(config.label, {
    fill: "rgba(6, 18, 34, 0.7)",
    stroke: "rgba(49, 200, 255, 0.95)",
    text: "#dff8ff",
    fontSize: 34,
  });
  label.name = `label_${config.id}`;
  label.position.set(
    config.position[0] + offset[0],
    config.position[1] + offset[1],
    config.position[2] + offset[2],
  );
  label.scale.set(0.86, 0.2, 1);
  realisticEngineGroup.add(label);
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

function createVehicleHotspots() {
  VEHICLE_HOTSPOTS.forEach((hotspot) => {
    const marker = createVehicleHotspotMarker(hotspot);
    marker.position.set(...hotspot.position);
    marker.visible = true;
    vehicleHotspotGroup.add(marker);
    vehicleHotspotRegistry.set(hotspot.id, marker);
  });
  window.__JARVIS_VEHICLE_HOTSPOT_COUNT = VEHICLE_HOTSPOTS.length;
}

function createVehicleHotspotMarker(hotspot) {
  const group = new THREE.Group();
  group.name = `hotspot_${hotspot.id}`;
  group.userData.hotspot = hotspot;

  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 24, 24),
    new THREE.MeshBasicMaterial({ color: NORMAL_MARKER_COLOR, transparent: true, opacity: 0.92 }),
  );
  dot.name = "hotspot_dot";

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.012, 8, 48),
    new THREE.MeshBasicMaterial({ color: NORMAL_MARKER_COLOR, transparent: true, opacity: 0.72, depthWrite: false }),
  );
  halo.name = "hotspot_halo";
  halo.rotation.x = Math.PI / 2;

  const pin = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.44, 0), new THREE.Vector3(0, 0, 0)]),
    new THREE.LineBasicMaterial({ color: NORMAL_MARKER_COLOR, transparent: true, opacity: 0.58 }),
  );
  pin.name = "hotspot_pin";

  const label = createTextSprite(hotspot.shortLabel ?? hotspot.label, {
    fill: "rgba(4, 13, 28, 0.76)",
    stroke: "rgba(49, 200, 255, 0.85)",
    text: "#dff8ff",
    fontSize: 30,
  });
  label.name = "hotspot_label";
  label.position.set(0, 0.36, 0);
  label.scale.set(0.78, 0.18, 1);

  const light = new THREE.PointLight(NORMAL_MARKER_COLOR, 0.55, 1.6);
  light.name = "hotspot_light";

  group.add(pin, dot, halo, light, label);
  return group;
}

function locateQuery(rawQuery) {
  const normalized = normalizeQuery(rawQuery);
  const code = normalizeCode(rawQuery);

  if (diagnosticMap[code] || diagnosticTargets[code]) {
    locateDiagnosticCode(code);
    return;
  }

  const componentMatches = findComponentMatches(normalized);
  const hotspotMatches = findVehicleHotspotMatches(normalized);

  if (!componentMatches.length && !hotspotMatches.length) {
    clearSelection();
    setPanelMessage(`No localization target found for "${rawQuery}". Try fuse box, DDE, ECU, DPF, fuel pump, battery, A/C compressor, or cam shaft.`, true);
    return;
  }

  const component = componentMatches[0] ?? findComponentByHotspot(hotspotMatches[0]);
  const hotspots = component
    ? filterVehicleHotspotsForQuery(component, normalized)
    : hotspotMatches;

  if (component) {
    locateComponent(component.id, {
      mode: hotspots.length ? "both" : "component",
      hotspotIds: hotspots.map((hotspot) => hotspot.id),
      sourceQuery: rawQuery,
    });
    return;
  }

  setView("vehicle");
  clearSelection();
  selectVehicleHotspots(hotspotMatches.map((hotspot) => hotspot.id));
  focusCameraOnVehicleHotspots(hotspotMatches);
  renderVehiclePanel(hotspotMatches[0], hotspotMatches, rawQuery);
}

async function locateDiagnosticCode(code) {
  const data = diagnosticMap[code] ?? createDiagnosticFallbackData(code);
  const target = diagnosticTargets[code] ?? {
    locatorIds: [data.targetObject],
    componentIds: [],
    labels: [data.title ?? code],
  };

  setView(target.vehicleLocationIds?.length ? "both" : "component", { deferEngineLoad: true });
  renderDiagnosticPanel(data);
  await Promise.all((target.componentIds ?? []).map(ensureEnginePartLoaded));

  const locatorPoints = (target.locatorIds ?? []).map((name) => engineLocators[name]).filter(Boolean);
  const relatedParts = getRelatedParts(target.componentIds, target.locatorIds);

  if (!locatorPoints.length && !relatedParts.length) {
    setPanelMessage(`Diagnostic target "${data.targetObject ?? code}" is not in the 3D locator map.`, true);
    return;
  }

  clearSelection({ keepPanel: true });
  relatedParts.forEach((part) => highlightObject(part, HIGHLIGHT_COLOR));
  placeDiagnosticMarkers(locatorPoints, target.labels ?? [data.title ?? code], code);

  if (target.vehicleLocationIds?.length) {
    selectVehicleHotspots(target.vehicleLocationIds);
  }

  focusCameraOnEngine(locatorPoints, relatedParts);
  setPanelMessage(`Localized target objects: ${(target.labels ?? target.locatorIds).join(", ")}`, false);
}

async function locateComponent(componentId, options = {}) {
  const component = COMPONENT_MODELS.find((item) => item.id === componentId);
  if (!component) {
    setPanelMessage(`Unknown component "${componentId}".`, true);
    return;
  }

  const mode = options.mode ?? "both";
  const hotspotIds = options.hotspotIds ?? component.vehicleLocationIds ?? [];
  setView(mode, { deferEngineLoad: true });
  await ensureEnginePartLoaded(component.id);

  clearSelection({ keepPanel: false });
  activeComponentId = component.id;
  updateComponentListSelection(component.id);

  const part = enginePartRegistry.get(component.id);
  if (part) {
    highlightObject(part, HIGHLIGHT_COLOR);
  } else {
    console.warn(`Component GLB not loaded: ${component.file}`);
    setPanelMessage(`Component model "${component.file}" did not load, but vehicle localization is still available.`, true);
  }

  const hotspots = hotspotIds
    .map((id) => VEHICLE_HOTSPOTS.find((hotspot) => hotspot.id === id))
    .filter(Boolean);
  selectVehicleHotspots(hotspots.map((hotspot) => hotspot.id));

  if (mode === "vehicle") {
    focusCameraOnVehicleHotspots(hotspots);
  } else if (mode === "both" && hotspots.length) {
    focusCameraOnBoth(part, hotspots);
  } else if (part) {
    focusCameraOnEngine([], [part]);
  }

  renderComponentPanel(component, hotspots, options.sourceQuery);
}

function findComponentMatches(normalizedQuery) {
  return COMPONENT_MODELS.map((component) => ({
    component,
    score: scoreMatch(normalizedQuery, [component.label, component.id, ...(component.aliases ?? [])]),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.component);
}

function findVehicleHotspotMatches(normalizedQuery) {
  return VEHICLE_HOTSPOTS.map((hotspot) => ({
    hotspot,
    score: scoreMatch(normalizedQuery, [hotspot.label, hotspot.shortLabel, hotspot.id, ...(hotspot.aliases ?? [])]),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.hotspot);
}

function scoreMatch(query, aliases) {
  let best = 0;
  aliases.filter(Boolean).forEach((alias) => {
    const normalizedAlias = normalizeQuery(alias);
    if (query === normalizedAlias) best = Math.max(best, 100 + normalizedAlias.length);
    if (query.includes(normalizedAlias)) best = Math.max(best, 70 + normalizedAlias.length);
    if (normalizedAlias.includes(query) && query.length >= 3) best = Math.max(best, 40 + query.length);
  });
  return best;
}

function filterVehicleHotspotsForQuery(component, normalizedQuery) {
  const all = VEHICLE_HOTSPOTS.filter((hotspot) => hotspot.componentIds?.includes(component.id));

  if (component.id !== "fuse_box") return all;
  if (normalizedQuery.includes("front fuse") || normalizedQuery.includes("front relay")) {
    return all.filter((hotspot) => ["fuse_relay_13", "fuse_relay_12"].includes(hotspot.id));
  }
  if (normalizedQuery.includes("engine fuse") || normalizedQuery.includes("engine relay")) {
    return all.filter((hotspot) => hotspot.tags?.includes("engine"));
  }
  if (normalizedQuery.includes("rear") || normalizedQuery.includes("luggage")) {
    return all.filter((hotspot) => hotspot.tags?.includes("rear") || hotspot.tags?.includes("luggage"));
  }
  return all;
}

function findComponentByHotspot(hotspot) {
  if (!hotspot?.componentIds?.length) return null;
  return COMPONENT_MODELS.find((component) => hotspot.componentIds.includes(component.id)) ?? null;
}

function getRelatedParts(componentIds = [], locatorIds = []) {
  const ids = new Set(componentIds);
  locatorIds.forEach((locatorId) => {
    if (locatorId.includes("cylinder") && !locatorId.includes("bore")) ids.add("cylinder_head");
    if (locatorId.includes("bore")) {
      ids.add("engine_block");
      ids.add("pistons_crankshaft");
    }
    if (locatorId.includes("injector")) ids.add("fuel_rail_injectors");
    if (locatorId === "turbocharger") ids.add("turbo");
    if (locatorId === "egr_valve") ids.add("intake_manifold");
  });
  return [...ids].map((id) => enginePartRegistry.get(id)).filter(Boolean);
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

function renderComponentPanel(component, hotspots, sourceQuery) {
  panel.title.textContent = component.label;
  panel.system.textContent = component.category;
  panel.component.textContent = component.label;
  panel.zone.textContent = hotspots.length ? summarizeHotspotAreas(hotspots) : "Engine exploded component view";
  panel.severity.textContent = "Info";
  panel.severity.className = "severity";
  renderList(panel.causes, [component.diagnosticUse]);
  renderList(
    panel.checks,
    hotspots.length
      ? hotspots.slice(0, 8).map((hotspot) => `${hotspot.shortLabel ?? hotspot.label}: ${hotspot.sourceRef}`)
      : ["No vehicle marker is linked yet; adjust componentModels.js later."],
  );
  const prefix = sourceQuery ? `Search "${sourceQuery}" matched ${component.label}. ` : "";
  setPanelMessage(`${prefix}${hotspots.length} vehicle hotspot(s) linked.`, false);
}

function renderVehiclePanel(primaryHotspot, hotspots, sourceQuery) {
  panel.title.textContent = primaryHotspot.label;
  panel.system.textContent = primaryHotspot.category;
  panel.component.textContent = primaryHotspot.componentIds?.join(", ") || "Vehicle location";
  panel.zone.textContent = summarizeHotspotAreas(hotspots);
  panel.severity.textContent = "Info";
  panel.severity.className = "severity";
  renderList(panel.causes, [`Matched vehicle localization query: ${sourceQuery}`]);
  renderList(panel.checks, hotspots.slice(0, 8).map((hotspot) => `${hotspot.shortLabel ?? hotspot.label}: ${hotspot.sourceRef}`));
  setPanelMessage(`${hotspots.length} vehicle hotspot(s) highlighted.`, false);
}

function createDiagnosticFallbackData(code) {
  return {
    title: code,
    system: "Diagnostic",
    component: code,
    zone: "3D locator",
    severity: "Info",
    causes: ["Diagnostic code is mapped in the local 3D target table."],
    safeChecks: ["Inspect highlighted parts and related connectors."],
  };
}

function summarizeHotspotAreas(hotspots) {
  const areas = [...new Set(hotspots.map((hotspot) => hotspot.vehicleArea.replaceAll("_", " ")))];
  if (!areas.length) return "-";
  if (areas.length <= 2) return areas.join(", ");
  return `${areas.slice(0, 2).join(", ")} +${areas.length - 2} more`;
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

function highlightObject(object, color) {
  object.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      const originalEmissive = material.userData.originalEmissive?.clone() ?? material.emissive?.clone();
      const originalEmissiveIntensity = material.userData.originalEmissiveIntensity ?? material.emissiveIntensity ?? 0;
      const originalColor = material.userData.originalColor?.clone() ?? material.color?.clone();
      if (material.color && color) {
        material.color.lerp(new THREE.Color(color), 0.18);
      }
      if (material.emissive) {
        material.emissive.set(color);
        material.emissiveIntensity = 0.32;
      }
      material.userData.selectedPulse = true;
      highlightedMeshes.push({ material, originalEmissive, originalEmissiveIntensity, originalColor });
    });
  });
}

function clearSelection(options = {}) {
  highlightedMeshes.splice(0).forEach((entry) => {
    if (entry.material.color && entry.originalColor) {
      entry.material.color.copy(entry.originalColor);
    }
    if (entry.material.emissive && entry.originalEmissive) {
      entry.material.emissive.copy(entry.originalEmissive);
    }
    entry.material.emissiveIntensity = entry.originalEmissiveIntensity;
    entry.material.userData.selectedPulse = false;
  });

  if (diagnosticMarker) {
    diagnosticMarker.traverse((child) => {
      if (child.material?.map) child.material.map.dispose();
      if (child.material) child.material.dispose();
      if (child.geometry) child.geometry.dispose();
    });
    diagnosticMarker.removeFromParent();
    diagnosticMarker = null;
  }

  activeVehicleHotspotIds.clear();
  updateVehicleHotspotStyles();
  activeComponentId = null;
  updateComponentListSelection(null);

  if (!options.keepPanel) {
    setPanelMessage("", false);
  }
}

function placeDiagnosticMarkers(locatorPoints, labels, code) {
  if (!locatorPoints.length) return;

  diagnosticMarker = new THREE.Group();
  diagnosticMarker.name = "diagnostic_marker_group";

  locatorPoints.forEach((point, index) => {
    const marker = new THREE.Group();
    marker.position.copy(point);
    marker.position.y += 0.32;

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 32, 32),
      new THREE.MeshBasicMaterial({ color: HIGHLIGHT_COLOR, transparent: true, opacity: 0.94 }),
    );
    glow.material.userData.markerPulse = true;

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.022, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0xff7b9a, transparent: true, opacity: 0.86 }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.material.userData.markerRing = true;

    const label = createTextSprite(`${code} ${labels[index] ?? "Target"}`, {
      fill: "rgba(52, 5, 18, 0.78)",
      stroke: "rgba(255, 51, 95, 0.96)",
      text: "#fff3f6",
      fontSize: 30,
    });
    label.position.set(0, 0.52, 0);
    label.scale.set(1.35, 0.3, 1);

    const markerLight = new THREE.PointLight(HIGHLIGHT_COLOR, 1.5, 2.4);
    marker.add(glow, halo, markerLight, label);
    diagnosticMarker.add(marker);
  });

  realisticEngineGroup.add(diagnosticMarker);
  window.__JARVIS_MARKER_COUNT = locatorPoints.length;
  window.__JARVIS_P0301_LOWER_BLOCK_TARGET = Boolean(diagnosticTargets.P0301.lowerBlockTarget);
}

function selectVehicleHotspots(ids) {
  ids.forEach((id) => activeVehicleHotspotIds.add(id));
  updateVehicleHotspotStyles();
}

function updateVehicleHotspotStyles() {
  window.__JARVIS_ACTIVE_VEHICLE_HOTSPOTS = activeVehicleHotspotIds.size;
  vehicleHotspotRegistry.forEach((marker, id) => {
    const selected = activeVehicleHotspotIds.has(id);
    const color = selected ? HIGHLIGHT_COLOR : NORMAL_MARKER_COLOR;

    marker.traverse((child) => {
      if (child.material?.color) child.material.color.set(color);
      if (child.isPointLight) child.color.set(color);
      if (child.name === "hotspot_dot" || child.name === "hotspot_halo") {
        child.material.opacity = selected ? 0.98 : 0.64;
        child.material.userData.vehiclePulse = selected;
      }
      if (child.name === "hotspot_label") {
        child.visible = selected || activeView === "vehicle";
        child.scale.set(selected ? 1.0 : 0.78, selected ? 0.23 : 0.18, 1);
      }
    });
  });
}

function focusCameraOnEngine(locatorPoints, relatedParts = []) {
  const points = locatorPoints.length ? locatorPoints : getLocalCentersForObjects(relatedParts, realisticEngineGroup);
  const center = getCenterForPoints(points);
  const box = new THREE.Box3();
  relatedParts.forEach((object) => box.expandByObject(object));
  const size = box.isEmpty() ? new THREE.Vector3(1, 1, 1) : box.getSize(new THREE.Vector3());
  const worldCenter = realisticEngineGroup.localToWorld(center.clone());
  const distance = Math.max(4.8, Math.max(size.x, size.y, size.z) * 3.4);
  const offset = new THREE.Vector3(distance * 0.78, distance * 0.46, distance * 0.76);

  moveCameraTo(worldCenter.clone().add(offset), worldCenter.clone().add(new THREE.Vector3(0, 0.18, 0)));
}

function focusCameraOnVehicleHotspots(hotspots) {
  const points = hotspots.map((hotspot) => new THREE.Vector3(...hotspot.position));
  if (!points.length) {
    moveCameraTo(new THREE.Vector3(5.6, 5.2, 6.6), fullX5Group.position.clone());
    return;
  }
  const localCenter = getCenterForPoints(points);
  const worldCenter = fullX5Group.localToWorld(localCenter.clone());
  const distance = points.length > 4 ? 7.2 : 4.4;
  moveCameraTo(
    worldCenter.clone().add(new THREE.Vector3(0.65, distance, distance * 0.18)),
    worldCenter.clone().add(new THREE.Vector3(0, 0.12, 0)),
  );
}

function focusCameraOnBoth(part, hotspots) {
  const centers = [];
  if (part) {
    centers.push(getObjectWorldCenter(part));
  }
  hotspots.forEach((hotspot) => {
    centers.push(fullX5Group.localToWorld(new THREE.Vector3(...hotspot.position)));
  });
  const worldCenter = getCenterForPoints(centers);
  moveCameraTo(worldCenter.clone().add(new THREE.Vector3(5.8, 4.2, 6.8)), worldCenter);
}

function getLocalCentersForObjects(objects, localGroup) {
  return objects.map((object) => {
    const worldCenter = getObjectWorldCenter(object);
    return localGroup.worldToLocal(worldCenter);
  });
}

function getObjectWorldCenter(object) {
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) return object.getWorldPosition(new THREE.Vector3());
  return box.getCenter(new THREE.Vector3());
}

function getCenterForPoints(points) {
  const center = new THREE.Vector3();
  points.forEach((point) => center.add(point));
  return center.multiplyScalar(1 / Math.max(points.length, 1));
}

function setView(view, options = {}) {
  activeView = view;
  const showVehicle = view === "vehicle" || view === "both";
  const showEngine = view === "component" || view === "both";

  fullX5Group.visible = showVehicle;
  realisticEngineGroup.visible = showEngine;
  vehicleViewBtn?.classList.toggle("active", view === "vehicle");
  componentViewBtn?.classList.toggle("active", view === "component");
  bothViewBtn?.classList.toggle("active", view === "both");

  activeViewLabel.textContent =
    view === "vehicle" ? "Vehicle Localization" : view === "component" ? "Component View" : "Component + Vehicle";

  applyGroupLayout();

  if (showVehicle && !vehicleLoaded) {
    loadingBanner.classList.remove("hidden");
    loadingBanner.textContent = "Loading BMW X5 vehicle model...";
    loadVehicleModel();
  } else if (showEngine && !engineLoaded && !options.deferEngineLoad) {
    loadingBanner.classList.remove("hidden");
    loadingBanner.textContent = "Loading realistic B47 engine parts...";
    ensureRealisticEnginePartsLoaded();
  } else {
    loadingBanner.classList.add("hidden");
  }

  if (view === "vehicle") {
    moveCameraTo(new THREE.Vector3(5.6, 5.2, 6.6), new THREE.Vector3(0, 0.75, 0));
  } else if (view === "component") {
    moveCameraTo(new THREE.Vector3(6.8, 3.8, 8.2), new THREE.Vector3(0, -0.35, 0));
  } else {
    moveCameraTo(new THREE.Vector3(7.8, 4.8, 9.0), new THREE.Vector3(0, 0.25, 0));
  }

  updateVehicleHotspotStyles();
}

function applyGroupLayout() {
  if (activeView === "both") {
    fullX5Group.position.set(-4.2, 0, 0);
    fullX5Group.scale.setScalar(0.78);
    realisticEngineGroup.position.x = 4.2;
    realisticEngineGroup.scale.setScalar(baseEngineScale * 0.78);
  } else {
    fullX5Group.position.set(0, 0, 0);
    fullX5Group.scale.setScalar(1);
    realisticEngineGroup.position.x = 0;
    realisticEngineGroup.scale.setScalar(baseEngineScale);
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
  if (activeView === "component") {
    realisticEngineGroup.rotation.y = 0;
  }
  clearSelection();
  setView(activeView);
}

function normalizeQuery(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCode(value) {
  const normalized = value.trim().replace(/\s+/g, " ").toUpperCase();
  if (normalized === "ECU" || normalized === "ENGINE ECU" || normalized === "DIESEL ECU") return "DDE";
  return normalized;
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

function updateAnimation(time) {
  if (activeView === "component" || activeView === "both") {
    realisticEngineGroup.rotation.y += activeView === "component" ? 0.00065 : 0.00032;

    floatingParts.forEach((part) => {
      const base = part.userData.basePosition;
      const amplitude = part.userData.floatAmplitude ?? 0.03;
      const phase = part.userData.floatPhase ?? 0;
      part.position.y = base.y + Math.sin(time * 0.0012 + phase) * amplitude;
    });

    if (scanRing) {
      const cycle = (time * 0.00018) % 1;
      scanRing.position.y = -3.8 + cycle * 7.1;
      scanRing.material.opacity = 0.24 + Math.sin(time * 0.004) * 0.14;
    }
  }

  highlightedMeshes.forEach((entry) => {
    if (entry.material.userData.selectedPulse) {
      entry.material.emissiveIntensity = 0.22 + Math.sin(time * 0.007) * 0.12;
    }
  });

  if (diagnosticMarker) {
    diagnosticMarker.traverse((child) => {
      if (child.material?.userData.markerPulse) {
        child.material.opacity = 0.72 + Math.sin(time * 0.0075) * 0.23;
        child.scale.setScalar(0.9 + Math.sin(time * 0.0075) * 0.16);
      }
      if (child.material?.userData.markerRing) {
        child.scale.setScalar(1 + Math.sin(time * 0.006) * 0.12);
      }
    });
  }

  vehicleHotspotRegistry.forEach((marker, id) => {
    const selected = activeVehicleHotspotIds.has(id);
    marker.traverse((child) => {
      if (child.material?.userData.vehiclePulse) {
        const pulse = Math.sin(time * 0.007);
        child.material.opacity = selected ? 0.78 + pulse * 0.2 : 0.62;
        child.scale.setScalar(selected ? 1.12 + pulse * 0.16 : 1);
      }
    });
  });
}

function animate() {
  requestAnimationFrame(animate);
  const time = performance.now();

  updateCameraTween();
  updateAnimation(time);
  controls.update();
  renderer.render(scene, camera);
}
