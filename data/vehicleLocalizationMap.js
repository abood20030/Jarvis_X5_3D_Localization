const FUSE_ALIASES = ["fuse box", "fuses", "relay box", "relays", "where is the fuse box", "show fuse box"];
const ENGINE_FUSE_ALIASES = ["engine fuse box", "front fuse box", "engine relay box", "front relay box"];
const REAR_FUSE_ALIASES = ["rear fuse box", "rear relay box", "luggage fuse box", "rear fuses"];

// Vehicle model orientation:
// In the rendered BMW X5 model, front/hood/engine bay is toward positive z.
// Rear/luggage area is toward negative z. x maps left/right, y maps marker height.
// JPG reference maps are used only for fuse/relay and control-unit locations.
const FUSE_RELAY_AREAS = {
  ENGINE_COMPARTMENT_FRONT_LEFT: [-1.15, 0.64, 2.48],
  ENGINE_COMPARTMENT_FRONT_RIGHT: [1.15, 0.64, 2.48],
  ENGINE_COMPARTMENT_REAR_LEFT: [-0.95, 0.67, 2.02],
  ENGINE_COMPARTMENT_REAR_RIGHT: [0.95, 0.67, 2.02],
  DASHBOARD_PANEL: [0.0, 0.68, 1.25],
  LEFT_LOWER_A_PILLAR: [-1.05, 0.68, 1.18],
  CENTRE_TUNNEL_FRONT: [0, 0.58, 0.65],
  CENTRE_TUNNEL_REAR: [0, 0.56, -0.05],
  REAR_SEAT_RIGHT: [0.55, 0.65, -1.1],
  REAR_SEAT_LEFT: [-0.55, 0.65, -1.1],
  LUGGAGE_RIGHT: [0.55, 0.65, -2.35],
  LUGGAGE_LEFT: [-0.55, 0.65, -2.35],
  LUGGAGE_CENTER: [0.0, 0.65, -2.5]
};

const CONTROL_UNIT_AREAS = {
  ENGINE_CONTROL_UNIT_E1: [0.82, 0.7, 1.95],
  AC_CONTROL_UNIT_E4: [0.5, 0.7, 1.1]
};

// Engine mechanical components are placed by rendered-model under-hood logic,
// not by the fuse/relay or control-unit JPG reference maps.
const MECHANICAL_ENGINE_AREAS = {
  INTAKE_AIRBOX: [-0.62, 0.72, 2.25],
  TURBO_FIREWALL_SIDE: [-0.84, 0.62, 1.95],
  HPFP_FUEL_RAIL: [-0.35, 0.78, 2.28],
  TOP_ENGINE: [0.03, 0.78, 2.12],
  LOWER_BLOCK: [0.12, 0.52, 1.98],
  TIMING_FRONT_RIGHT: [0.48, 0.7, 2.3],
  ACCESSORY_BELT_SIDE: [0.78, 0.56, 2.08]
};

const APPROXIMATE_VEHICLE_AREAS = {
  BATTERY_REAR_POWER_AREA: [0.75, 0.68, -2.2]
};

const UNDERBODY_AREAS = {
  DPF_UNDERBODY: [0, 0.06, -0.15]
};

export const VEHICLE_HOTSPOTS = [
  // Fuse/relay hotspots from images/bmw_x5_b47_top_view_component_locations_fuses_relays_page-0001.jpg.
  {
    id: "fuse_relay_13",
    label: "Fuse/Relay 13 - Engine Compartment Front Left",
    shortLabel: "F13 Front Left",
    sourceRef: "Fuses and Relays location 13",
    vehicleArea: "engine_compartment_front_left",
    position: FUSE_RELAY_AREAS.ENGINE_COMPARTMENT_FRONT_LEFT,
    aliases: [...FUSE_ALIASES, ...ENGINE_FUSE_ALIASES],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "engine", "front"]
  },
  {
    id: "fuse_relay_12",
    label: "Fuse/Relay 12 - Engine Compartment Front Right",
    shortLabel: "F12 Front Right",
    sourceRef: "Fuses and Relays location 12",
    vehicleArea: "engine_compartment_front_right",
    position: FUSE_RELAY_AREAS.ENGINE_COMPARTMENT_FRONT_RIGHT,
    aliases: [...FUSE_ALIASES, ...ENGINE_FUSE_ALIASES],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "engine", "front"]
  },
  {
    id: "fuse_relay_7",
    label: "Fuse/Relay 7 - Engine Compartment Rear Left",
    shortLabel: "F7 Rear Left",
    sourceRef: "Fuses and Relays location 7",
    vehicleArea: "engine_compartment_rear_left",
    position: FUSE_RELAY_AREAS.ENGINE_COMPARTMENT_REAR_LEFT,
    aliases: [...FUSE_ALIASES, "engine fuse box", "engine relay box"],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "engine"]
  },
  {
    id: "fuse_relay_4",
    label: "Fuse/Relay 4 - Engine Compartment Rear Right",
    shortLabel: "F4 Rear Right",
    sourceRef: "Fuses and Relays location 4",
    vehicleArea: "engine_compartment_rear_right",
    position: FUSE_RELAY_AREAS.ENGINE_COMPARTMENT_REAR_RIGHT,
    aliases: [...FUSE_ALIASES, "engine fuse box", "engine relay box"],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "engine"]
  },
  {
    id: "fuse_relay_3",
    label: "Fuse/Relay 3 - Under Dashboard Panel",
    shortLabel: "F3 Dashboard",
    sourceRef: "Fuses and Relays location 3",
    vehicleArea: "dashboard_panel",
    position: FUSE_RELAY_AREAS.DASHBOARD_PANEL,
    aliases: FUSE_ALIASES,
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "cabin", "front"]
  },
  {
    id: "fuse_relay_2",
    label: "Fuse/Relay 2 - Left Lower A-Pillar",
    shortLabel: "F2 A-Pillar",
    sourceRef: "Fuses and Relays location 2",
    vehicleArea: "left_lower_a_pillar",
    position: FUSE_RELAY_AREAS.LEFT_LOWER_A_PILLAR,
    aliases: FUSE_ALIASES,
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "cabin", "front"]
  },
  {
    id: "fuse_relay_5",
    label: "Fuse/Relay 5 - Under Rear Seat Right",
    shortLabel: "F5 Rear Seat R",
    sourceRef: "Fuses and Relays location 5",
    vehicleArea: "under_rear_seat_right",
    position: FUSE_RELAY_AREAS.REAR_SEAT_RIGHT,
    aliases: [...FUSE_ALIASES, ...REAR_FUSE_ALIASES],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "rear"]
  },
  {
    id: "fuse_relay_6",
    label: "Fuse/Relay 6 - Under Rear Seat Left",
    shortLabel: "F6 Rear Seat L",
    sourceRef: "Fuses and Relays location 6",
    vehicleArea: "under_rear_seat_left",
    position: FUSE_RELAY_AREAS.REAR_SEAT_LEFT,
    aliases: [...FUSE_ALIASES, ...REAR_FUSE_ALIASES],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "rear"]
  },
  {
    id: "fuse_relay_8",
    label: "Fuse/Relay 8 - Luggage Compartment Right",
    shortLabel: "F8 Luggage R",
    sourceRef: "Fuses and Relays location 8",
    vehicleArea: "luggage_compartment_right",
    position: FUSE_RELAY_AREAS.LUGGAGE_RIGHT,
    aliases: [...FUSE_ALIASES, ...REAR_FUSE_ALIASES],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "rear", "luggage"]
  },
  {
    id: "fuse_relay_9",
    label: "Fuse/Relay 9 - Luggage Compartment",
    shortLabel: "F9 Luggage",
    sourceRef: "Fuses and Relays location 9",
    vehicleArea: "luggage_compartment",
    position: FUSE_RELAY_AREAS.LUGGAGE_LEFT,
    aliases: [...FUSE_ALIASES, ...REAR_FUSE_ALIASES],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "rear", "luggage"]
  },
  {
    id: "fuse_relay_10",
    label: "Fuse/Relay 10 - Luggage Compartment",
    shortLabel: "F10 Luggage",
    sourceRef: "Fuses and Relays location 10",
    vehicleArea: "luggage_compartment",
    position: FUSE_RELAY_AREAS.LUGGAGE_CENTER,
    aliases: [...FUSE_ALIASES, ...REAR_FUSE_ALIASES],
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "rear", "luggage"]
  },
  {
    id: "fuse_relay_1",
    label: "Fuse/Relay 1 - Under Centre Tunnel",
    shortLabel: "F1 Tunnel",
    sourceRef: "Fuses and Relays location 1",
    vehicleArea: "centre_tunnel",
    position: FUSE_RELAY_AREAS.CENTRE_TUNNEL_FRONT,
    aliases: FUSE_ALIASES,
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "cabin", "tunnel"]
  },
  {
    id: "fuse_relay_11",
    label: "Fuse/Relay 11 - Under Centre Tunnel",
    shortLabel: "F11 Tunnel",
    sourceRef: "Fuses and Relays location 11",
    vehicleArea: "centre_tunnel",
    position: FUSE_RELAY_AREAS.CENTRE_TUNNEL_REAR,
    aliases: FUSE_ALIASES,
    category: "Electrical",
    componentIds: ["fuse_box"],
    tags: ["fuse", "relay", "cabin", "tunnel"]
  },
  // Control-unit hotspots from images/bmw_x5_b47_top_view_control_unit_locations_fuses_relays_page-0001.jpg.
  {
    id: "control_unit_e1",
    label: "E1 Engine Control Unit / DDE",
    shortLabel: "E1 DDE",
    sourceRef: "Control unit E1",
    vehicleArea: "engine_control_unit",
    position: CONTROL_UNIT_AREAS.ENGINE_CONTROL_UNIT_E1,
    aliases: ["dde", "dde module", "ecu", "engine ecu", "engine control unit", "diesel ecu", "locate dde module", "show ecu"],
    category: "Engine Electronics",
    componentIds: ["dde_module"],
    tags: ["control_unit", "engine", "ecu"]
  },
  {
    id: "control_unit_e4",
    label: "E4 Air-Conditioning Control Unit",
    shortLabel: "E4 A/C ECU",
    sourceRef: "Control unit E4",
    vehicleArea: "hvac_control_unit",
    position: CONTROL_UNIT_AREAS.AC_CONTROL_UNIT_E4,
    aliases: ["a/c control unit", "ac control unit", "air-conditioning control unit", "air conditioning control unit", "hvac control unit"],
    category: "HVAC",
    componentIds: [],
    tags: ["control_unit", "hvac", "cabin"]
  },
  // Rear/luggage hotspots. Keep engine components out of this area.
  {
    id: "battery_approx",
    label: "Battery Location - Approximate",
    shortLabel: "Battery",
    sourceRef: "Approximate configurable marker",
    vehicleArea: "vehicle_power_supply_area",
    position: APPROXIMATE_VEHICLE_AREAS.BATTERY_REAR_POWER_AREA,
    aliases: ["battery", "car battery", "12v battery", "low voltage", "weak battery", "where is the battery", "show battery"],
    category: "Electrical",
    componentIds: ["battery"],
    tags: ["battery", "power", "rear"]
  },
  // Underbody/exhaust hotspots. Low y keeps the DPF marker under the vehicle, not on the hood/cabin.
  {
    id: "underbody_dpf_exhaust_filter",
    label: "DPF / Exhaust Path",
    shortLabel: "DPF Path",
    sourceRef: "Approximate underbody exhaust path marker",
    vehicleArea: "underbody_exhaust_path",
    position: UNDERBODY_AREAS.DPF_UNDERBODY,
    aliases: ["dpf", "dpf locator", "diesel particulate filter", "exhaust filter", "regeneration", "dpf filter", "where is dpf", "locate dpf"],
    category: "Exhaust / Emissions",
    componentIds: ["dpf_locator"],
    tags: ["underbody", "exhaust", "emissions"]
  },
  // Engine mechanical hotspots: rendered-model under-hood logic, not JPG reference maps.
  {
    id: "engine_bay_high_pressure_fuel_pump",
    label: "High-Pressure Fuel Pump Area",
    shortLabel: "HPFP",
    sourceRef: "Rendered-model under-hood logical placement",
    vehicleArea: "engine_bay_high_pressure_fuel_pump",
    position: MECHANICAL_ENGINE_AREAS.HPFP_FUEL_RAIL,
    aliases: ["fuel pump", "high pressure fuel pump", "diesel fuel pump", "fuel pressure pump", "hpfp", "low fuel pressure", "where is fuel pump"],
    category: "Fuel System",
    componentIds: ["fuel_pump", "fuel_rail_injectors"],
    tags: ["engine", "fuel"]
  },
  {
    id: "engine_bay_accessory_belt_side",
    label: "A/C Compressor - Accessory Belt Side",
    shortLabel: "A/C Comp",
    sourceRef: "Rendered-model engine accessory-side placement",
    vehicleArea: "engine_bay_accessory_belt_side",
    position: MECHANICAL_ENGINE_AREAS.ACCESSORY_BELT_SIDE,
    aliases: ["ac compressor", "a/c compressor", "air conditioning compressor", "compressor", "hvac compressor", "where is ac compressor"],
    category: "HVAC",
    componentIds: ["ac_compressor", "alternator"],
    tags: ["engine", "accessory", "hvac"]
  },
  {
    id: "engine_bay_top_engine",
    label: "Cam Shafts / Top Engine Area",
    shortLabel: "Top Engine",
    sourceRef: "Rendered-model top-engine logical placement",
    vehicleArea: "engine_bay_top_engine",
    position: MECHANICAL_ENGINE_AREAS.TOP_ENGINE,
    aliases: ["camshaft", "cam shaft", "cam shafts", "camshafts", "valve timing", "cam timing", "camshaft position", "locate cam shaft", "show camshaft"],
    category: "Engine Mechanical",
    componentIds: ["cam_shafts", "cylinder_head", "head_gasket", "intake_manifold"],
    tags: ["engine", "mechanical", "top"]
  },
  {
    id: "engine_bay_intake_area",
    label: "Airbox / Intake Area",
    shortLabel: "Intake",
    sourceRef: "Rendered-model intake-side logical placement",
    vehicleArea: "engine_bay_intake_area",
    position: MECHANICAL_ENGINE_AREAS.INTAKE_AIRBOX,
    aliases: ["airbox", "air box", "air filter box", "intake airbox"],
    category: "Intake",
    componentIds: ["airbox"],
    tags: ["engine", "intake"]
  },
  {
    id: "engine_bay_turbo_exhaust_side",
    label: "Turbo / Exhaust Side",
    shortLabel: "Turbo",
    sourceRef: "Rendered-model turbo/firewall-side logical placement",
    vehicleArea: "engine_bay_turbo_exhaust_side",
    position: MECHANICAL_ENGINE_AREAS.TURBO_FIREWALL_SIDE,
    aliases: ["turbo", "turbocharger", "boost", "underboost", "p0299"],
    category: "Boost / Exhaust",
    componentIds: ["turbo"],
    tags: ["engine", "boost", "exhaust"]
  },
  {
    id: "engine_bay_timing_side",
    label: "Timing Chain Side",
    shortLabel: "Timing",
    sourceRef: "Rendered-model timing/front-right logical placement",
    vehicleArea: "engine_bay_timing_side",
    position: MECHANICAL_ENGINE_AREAS.TIMING_FRONT_RIGHT,
    aliases: ["timing chain", "timing", "chain", "mechanical timing"],
    category: "Engine Mechanical",
    componentIds: ["timing_chain"],
    tags: ["engine", "mechanical"]
  },
  {
    id: "engine_bay_lower_engine",
    label: "Lower Engine / Cylinder Block Area",
    shortLabel: "Block",
    sourceRef: "Rendered-model lower-engine logical placement",
    vehicleArea: "engine_bay_lower_engine",
    position: MECHANICAL_ENGINE_AREAS.LOWER_BLOCK,
    aliases: ["engine block", "block", "cylinder block", "lower engine", "cylinder bore"],
    category: "Engine Mechanical",
    componentIds: ["engine_block", "pistons_crankshaft"],
    tags: ["engine", "mechanical"]
  }
];

export const CONTROL_UNIT_REFERENCE = [
  ["E1", "Engine control unit"],
  ["E2", "ABS control unit"],
  ["E4", "Air-conditioning control unit"],
  ["E5", "Climate control unit"],
  ["E6", "Power supply control unit"],
  ["E8", "Glow plug control unit"],
  ["E11", "ESP control unit"],
  ["E15", "Navigation control unit"],
  ["E17", "Airbag control unit"],
  ["E18", "Instrument cluster control unit"],
  ["E34", "Body control unit"],
  ["E35", "Parking control unit"],
  ["E38", "Tyre pressure control unit"],
  ["E54", "Sunroof control unit"],
  ["E94", "Reductant control unit"],
  ["E97", "Night vision camera control unit"],
  ["E108", "Engine sound generator control unit"],
  ["E166", "Boot lid control unit"],
  ["E197", "Camera control unit"],
  ["E240", "Front left seat control unit"],
  ["E241", "Front right seat control unit"]
];
