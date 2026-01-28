export type SystemCode =
  | "POWER"
  | "LAN"
  | "WIFI"
  | "CCTV"
  | "ALARM"
  | "IPVD"
  | "AV"
  | "GEN";

export interface System {
  code: SystemCode;
}

export interface StatusFlow {
  code: string;
  steps: string[];
}

export interface ElementType {
  code: string;
  system: SystemCode;
  nameKey: string;
  statusFlow: string;
  iconName: string;
  rules: {
    completeRequires?: string[];
    statusRequiresPhoto?: Record<string, boolean>;
    requiredFields?: Record<string, string[]>;
  };
}

export interface PlanSheet {
  id: string;
  projectId?: string;
  name: string;
  floorName: string;
  revision: number;
  pageCount: number;
  pdfUri?: string;
  imageUri?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Marker {
  id: string;
  planSheetId: string;
  elementTypeCode: string;
  x: number;
  y: number;
  plannedX?: number;
  plannedY?: number;
  pageIndex: number;
  statusCode: string;
  codeHuman: string;
  assignedToUserId?: string;
  deviationFlag: boolean;
  deviationNote?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  address?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "OWNER_ADMIN" | "FOREMAN" | "WORKER" | "VIEWER";
  avatarUrl?: string;
}

export interface Problem {
  id: string;
  markerId: string;
  elementTypeCode: string;
  floorName: string;
  reason: "missing_photo" | "missing_test" | "deviation" | "not_completed" | "issue";
  createdAt: string;
}

export const SYSTEMS: System[] = [
  { code: "POWER" },
  { code: "LAN" },
  { code: "WIFI" },
  { code: "CCTV" },
  { code: "ALARM" },
  { code: "IPVD" },
  { code: "AV" },
  { code: "GEN" },
];

export const STATUS_FLOWS: StatusFlow[] = [
  {
    code: "POWER_SOCKET_FLOW",
    steps: [
      "planned",
      "cable_done",
      "installed",
      "connected",
      "tested",
      "completed",
      "issue",
    ],
  },
  {
    code: "LAN_RJ45_FLOW",
    steps: [
      "planned",
      "cable_done",
      "terminated",
      "tested",
      "labeled",
      "completed",
      "issue",
    ],
  },
  {
    code: "WIFI_AP_FLOW",
    steps: [
      "planned",
      "mounted",
      "powered",
      "configured",
      "signal_tested",
      "completed",
      "issue",
    ],
  },
  {
    code: "CCTV_CAM_FLOW",
    steps: [
      "planned",
      "mounted",
      "powered",
      "image_ok",
      "recording",
      "completed",
      "issue",
    ],
  },
  {
    code: "ALARM_SENSOR_FLOW",
    steps: [
      "planned",
      "mounted",
      "wired",
      "zone_assigned",
      "tested",
      "completed",
      "issue",
    ],
  },
  {
    code: "IPVD_FLOW",
    steps: [
      "planned",
      "mounted",
      "connected",
      "configured",
      "tested",
      "completed",
      "issue",
    ],
  },
  {
    code: "AV_FLOW",
    steps: [
      "planned",
      "mounted",
      "connected",
      "configured",
      "tested",
      "completed",
      "issue",
    ],
  },
  {
    code: "GEN_SIMPLE_FLOW",
    steps: ["planned", "completed", "issue"],
  },
];

export const ELEMENT_TYPES: ElementType[] = [
  {
    code: "PWR_SKT_1",
    system: "POWER",
    nameKey: "element.PWR_SKT_1",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "zap",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_SKT_2",
    system: "POWER",
    nameKey: "element.PWR_SKT_2",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "zap",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_400V",
    system: "POWER",
    nameKey: "element.PWR_400V",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "zap",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_LGT_CLG",
    system: "POWER",
    nameKey: "element.PWR_LGT_CLG",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "sun",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_LGT_WALL",
    system: "POWER",
    nameKey: "element.PWR_LGT_WALL",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "sun",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_SW_1",
    system: "POWER",
    nameKey: "element.PWR_SW_1",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "toggle-left",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_SW_2",
    system: "POWER",
    nameKey: "element.PWR_SW_2",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "toggle-right",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_EML",
    system: "POWER",
    nameKey: "element.PWR_EML",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "alert-circle",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_EXIT",
    system: "POWER",
    nameKey: "element.PWR_EXIT",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "log-out",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "PWR_JB",
    system: "POWER",
    nameKey: "element.PWR_JB",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "box",
    rules: { completeRequires: ["installed"] },
  },
  {
    code: "PWR_DB",
    system: "POWER",
    nameKey: "element.PWR_DB",
    statusFlow: "POWER_SOCKET_FLOW",
    iconName: "grid",
    rules: { completeRequires: ["installed"] },
  },
  {
    code: "LAN_RJ45_1",
    system: "LAN",
    nameKey: "element.LAN_RJ45_1",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "wifi",
    rules: { completeRequires: ["tested", "labeled"] },
  },
  {
    code: "LAN_RJ45_2",
    system: "LAN",
    nameKey: "element.LAN_RJ45_2",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "wifi",
    rules: { completeRequires: ["tested", "labeled"] },
  },
  {
    code: "LAN_FBOX",
    system: "LAN",
    nameKey: "element.LAN_FBOX",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "hard-drive",
    rules: { completeRequires: ["tested", "labeled"] },
  },
  {
    code: "LAN_DROP",
    system: "LAN",
    nameKey: "element.LAN_DROP",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "download",
    rules: { completeRequires: ["cable_done"] },
  },
  {
    code: "LAN_RACK",
    system: "LAN",
    nameKey: "element.LAN_RACK",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "server",
    rules: { completeRequires: ["installed"] },
  },
  {
    code: "LAN_PP",
    system: "LAN",
    nameKey: "element.LAN_PP",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "layers",
    rules: { completeRequires: ["terminated"] },
  },
  {
    code: "LAN_SW",
    system: "LAN",
    nameKey: "element.LAN_SW",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "git-branch",
    rules: { completeRequires: ["powered", "configured"] },
  },
  {
    code: "LAN_TEST",
    system: "LAN",
    nameKey: "element.LAN_TEST",
    statusFlow: "LAN_RJ45_FLOW",
    iconName: "check-circle",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "WIFI_AP_CLG",
    system: "WIFI",
    nameKey: "element.WIFI_AP_CLG",
    statusFlow: "WIFI_AP_FLOW",
    iconName: "wifi",
    rules: { completeRequires: ["signal_tested"] },
  },
  {
    code: "WIFI_AP_WALL",
    system: "WIFI",
    nameKey: "element.WIFI_AP_WALL",
    statusFlow: "WIFI_AP_FLOW",
    iconName: "wifi",
    rules: { completeRequires: ["signal_tested"] },
  },
  {
    code: "WIFI_CTRL",
    system: "WIFI",
    nameKey: "element.WIFI_CTRL",
    statusFlow: "WIFI_AP_FLOW",
    iconName: "cpu",
    rules: { completeRequires: ["configured"] },
  },
  {
    code: "CCTV_DOME",
    system: "CCTV",
    nameKey: "element.CCTV_DOME",
    statusFlow: "CCTV_CAM_FLOW",
    iconName: "video",
    rules: { completeRequires: ["recording"] },
  },
  {
    code: "CCTV_BULLET",
    system: "CCTV",
    nameKey: "element.CCTV_BULLET",
    statusFlow: "CCTV_CAM_FLOW",
    iconName: "video",
    rules: { completeRequires: ["recording"] },
  },
  {
    code: "CCTV_NVR",
    system: "CCTV",
    nameKey: "element.CCTV_NVR",
    statusFlow: "CCTV_CAM_FLOW",
    iconName: "hard-drive",
    rules: { completeRequires: ["configured"] },
  },
  {
    code: "CCTV_MON",
    system: "CCTV",
    nameKey: "element.CCTV_MON",
    statusFlow: "CCTV_CAM_FLOW",
    iconName: "monitor",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "CCTV_JB",
    system: "CCTV",
    nameKey: "element.CCTV_JB",
    statusFlow: "CCTV_CAM_FLOW",
    iconName: "box",
    rules: { completeRequires: ["mounted"] },
  },
  {
    code: "ALM_PIR",
    system: "ALARM",
    nameKey: "element.ALM_PIR",
    statusFlow: "ALARM_SENSOR_FLOW",
    iconName: "activity",
    rules: { completeRequires: ["tested", "zone_assigned"] },
  },
  {
    code: "ALM_DC",
    system: "ALARM",
    nameKey: "element.ALM_DC",
    statusFlow: "ALARM_SENSOR_FLOW",
    iconName: "lock",
    rules: { completeRequires: ["tested", "zone_assigned"] },
  },
  {
    code: "ALM_GB",
    system: "ALARM",
    nameKey: "element.ALM_GB",
    statusFlow: "ALARM_SENSOR_FLOW",
    iconName: "square",
    rules: { completeRequires: ["tested", "zone_assigned"] },
  },
  {
    code: "ALM_KP",
    system: "ALARM",
    nameKey: "element.ALM_KP",
    statusFlow: "ALARM_SENSOR_FLOW",
    iconName: "hash",
    rules: { completeRequires: ["configured"] },
  },
  {
    code: "ALM_SIR_IN",
    system: "ALARM",
    nameKey: "element.ALM_SIR_IN",
    statusFlow: "ALARM_SENSOR_FLOW",
    iconName: "bell",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "ALM_SIR_OUT",
    system: "ALARM",
    nameKey: "element.ALM_SIR_OUT",
    statusFlow: "ALARM_SENSOR_FLOW",
    iconName: "bell",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "ALM_PNL",
    system: "ALARM",
    nameKey: "element.ALM_PNL",
    statusFlow: "ALARM_SENSOR_FLOW",
    iconName: "shield",
    rules: { completeRequires: ["configured"] },
  },
  {
    code: "IPVD_DOOR",
    system: "IPVD",
    nameKey: "element.IPVD_DOOR",
    statusFlow: "IPVD_FLOW",
    iconName: "phone",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "IPVD_INDOOR",
    system: "IPVD",
    nameKey: "element.IPVD_INDOOR",
    statusFlow: "IPVD_FLOW",
    iconName: "smartphone",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "IPVD_RELAY",
    system: "IPVD",
    nameKey: "element.IPVD_RELAY",
    statusFlow: "IPVD_FLOW",
    iconName: "repeat",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "IPVD_POE",
    system: "IPVD",
    nameKey: "element.IPVD_POE",
    statusFlow: "IPVD_FLOW",
    iconName: "power",
    rules: { completeRequires: ["powered"] },
  },
  {
    code: "AV_TV",
    system: "AV",
    nameKey: "element.AV_TV",
    statusFlow: "AV_FLOW",
    iconName: "tv",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "AV_SPK",
    system: "AV",
    nameKey: "element.AV_SPK",
    statusFlow: "AV_FLOW",
    iconName: "volume-2",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "AV_PROJ",
    system: "AV",
    nameKey: "element.AV_PROJ",
    statusFlow: "AV_FLOW",
    iconName: "airplay",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "AV_OUT",
    system: "AV",
    nameKey: "element.AV_OUT",
    statusFlow: "AV_FLOW",
    iconName: "speaker",
    rules: { completeRequires: ["tested"] },
  },
  {
    code: "GEN_NOTE",
    system: "GEN",
    nameKey: "element.GEN_NOTE",
    statusFlow: "GEN_SIMPLE_FLOW",
    iconName: "file-text",
    rules: {},
  },
  {
    code: "GEN_ISSUE",
    system: "GEN",
    nameKey: "element.GEN_ISSUE",
    statusFlow: "GEN_SIMPLE_FLOW",
    iconName: "alert-triangle",
    rules: {},
  },
  {
    code: "GEN_CHANGE",
    system: "GEN",
    nameKey: "element.GEN_CHANGE",
    statusFlow: "GEN_SIMPLE_FLOW",
    iconName: "cloud",
    rules: {},
  },
  {
    code: "GEN_TODO",
    system: "GEN",
    nameKey: "element.GEN_TODO",
    statusFlow: "GEN_SIMPLE_FLOW",
    iconName: "check-square",
    rules: {},
  },
];

export const getElementTypesBySystem = (systemCode: SystemCode) => {
  return ELEMENT_TYPES.filter((el) => el.system === systemCode);
};

export const getElementType = (code: string) => {
  return ELEMENT_TYPES.find((el) => el.code === code);
};

export const getStatusFlow = (code: string) => {
  return STATUS_FLOWS.find((sf) => sf.code === code);
};
