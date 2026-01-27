export type FaultCategory = 
  | "power_loss"
  | "circuit_breaker"
  | "ground_fault"
  | "overload"
  | "voltage_issue"
  | "wiring"
  | "outlet_switch"
  | "lighting"
  | "low_voltage";

export type Symptom = {
  id: string;
  labelKey: string;
  category: FaultCategory;
};

export type DiagnosticStep = {
  id: string;
  instructionKey: string;
  warningKey?: string;
  checkKey: string;
  yesNextStep?: string;
  noNextStep?: string;
  isSolution?: boolean;
  solutionKey?: string;
};

export type TroubleshootingGuide = {
  id: string;
  titleKey: string;
  descriptionKey: string;
  category: FaultCategory;
  severity: "low" | "medium" | "high" | "critical";
  estimatedTime: number;
  steps: DiagnosticStep[];
  tools: string[];
  safetyNotes: string[];
};

export const FAULT_CATEGORIES: { id: FaultCategory; labelKey: string; icon: string }[] = [
  { id: "power_loss", labelKey: "diagnostic.category.powerLoss", icon: "zap-off" },
  { id: "circuit_breaker", labelKey: "diagnostic.category.circuitBreaker", icon: "toggle-left" },
  { id: "ground_fault", labelKey: "diagnostic.category.groundFault", icon: "alert-triangle" },
  { id: "overload", labelKey: "diagnostic.category.overload", icon: "thermometer" },
  { id: "voltage_issue", labelKey: "diagnostic.category.voltageIssue", icon: "activity" },
  { id: "wiring", labelKey: "diagnostic.category.wiring", icon: "git-branch" },
  { id: "outlet_switch", labelKey: "diagnostic.category.outletSwitch", icon: "power" },
  { id: "lighting", labelKey: "diagnostic.category.lighting", icon: "sun" },
  { id: "low_voltage", labelKey: "diagnostic.category.lowVoltage", icon: "wifi" },
];

export const SYMPTOMS: Symptom[] = [
  { id: "no_power_entire", labelKey: "diagnostic.symptom.noPowerEntire", category: "power_loss" },
  { id: "no_power_partial", labelKey: "diagnostic.symptom.noPowerPartial", category: "power_loss" },
  { id: "breaker_trips", labelKey: "diagnostic.symptom.breakerTrips", category: "circuit_breaker" },
  { id: "breaker_wont_reset", labelKey: "diagnostic.symptom.breakerWontReset", category: "circuit_breaker" },
  { id: "gfci_trips", labelKey: "diagnostic.symptom.gfciTrips", category: "ground_fault" },
  { id: "shock_felt", labelKey: "diagnostic.symptom.shockFelt", category: "ground_fault" },
  { id: "hot_outlet", labelKey: "diagnostic.symptom.hotOutlet", category: "overload" },
  { id: "burning_smell", labelKey: "diagnostic.symptom.burningSmell", category: "overload" },
  { id: "flickering", labelKey: "diagnostic.symptom.flickering", category: "voltage_issue" },
  { id: "dim_lights", labelKey: "diagnostic.symptom.dimLights", category: "voltage_issue" },
  { id: "buzzing", labelKey: "diagnostic.symptom.buzzing", category: "wiring" },
  { id: "outlet_dead", labelKey: "diagnostic.symptom.outletDead", category: "outlet_switch" },
  { id: "switch_not_working", labelKey: "diagnostic.symptom.switchNotWorking", category: "outlet_switch" },
  { id: "light_not_working", labelKey: "diagnostic.symptom.lightNotWorking", category: "lighting" },
  { id: "network_issue", labelKey: "diagnostic.symptom.networkIssue", category: "low_voltage" },
];

export const TROUBLESHOOTING_GUIDES: TroubleshootingGuide[] = [
  {
    id: "guide_breaker_trips",
    titleKey: "diagnostic.guide.breakerTrips.title",
    descriptionKey: "diagnostic.guide.breakerTrips.description",
    category: "circuit_breaker",
    severity: "medium",
    estimatedTime: 15,
    tools: ["multimeter", "screwdriver", "flashlight"],
    safetyNotes: ["diagnostic.safety.turnOffMain", "diagnostic.safety.useInsulatedTools"],
    steps: [
      {
        id: "step1",
        instructionKey: "diagnostic.guide.breakerTrips.step1.instruction",
        checkKey: "diagnostic.guide.breakerTrips.step1.check",
        yesNextStep: "step2",
        noNextStep: "solution_overload",
      },
      {
        id: "step2",
        instructionKey: "diagnostic.guide.breakerTrips.step2.instruction",
        checkKey: "diagnostic.guide.breakerTrips.step2.check",
        yesNextStep: "step3",
        noNextStep: "solution_appliance",
      },
      {
        id: "step3",
        instructionKey: "diagnostic.guide.breakerTrips.step3.instruction",
        warningKey: "diagnostic.guide.breakerTrips.step3.warning",
        checkKey: "diagnostic.guide.breakerTrips.step3.check",
        yesNextStep: "solution_wiring",
        noNextStep: "solution_breaker",
      },
      {
        id: "solution_overload",
        instructionKey: "diagnostic.guide.breakerTrips.solutionOverload",
        isSolution: true,
        solutionKey: "diagnostic.solution.reduceLoad",
        checkKey: "",
      },
      {
        id: "solution_appliance",
        instructionKey: "diagnostic.guide.breakerTrips.solutionAppliance",
        isSolution: true,
        solutionKey: "diagnostic.solution.replaceAppliance",
        checkKey: "",
      },
      {
        id: "solution_wiring",
        instructionKey: "diagnostic.guide.breakerTrips.solutionWiring",
        isSolution: true,
        solutionKey: "diagnostic.solution.repairWiring",
        checkKey: "",
      },
      {
        id: "solution_breaker",
        instructionKey: "diagnostic.guide.breakerTrips.solutionBreaker",
        isSolution: true,
        solutionKey: "diagnostic.solution.replaceBreaker",
        checkKey: "",
      },
    ],
  },
  {
    id: "guide_no_power",
    titleKey: "diagnostic.guide.noPower.title",
    descriptionKey: "diagnostic.guide.noPower.description",
    category: "power_loss",
    severity: "high",
    estimatedTime: 20,
    tools: ["multimeter", "voltage_tester", "flashlight"],
    safetyNotes: ["diagnostic.safety.checkNeighbors", "diagnostic.safety.callUtility"],
    steps: [
      {
        id: "step1",
        instructionKey: "diagnostic.guide.noPower.step1.instruction",
        checkKey: "diagnostic.guide.noPower.step1.check",
        yesNextStep: "solution_utility",
        noNextStep: "step2",
      },
      {
        id: "step2",
        instructionKey: "diagnostic.guide.noPower.step2.instruction",
        checkKey: "diagnostic.guide.noPower.step2.check",
        yesNextStep: "step3",
        noNextStep: "solution_main_breaker",
      },
      {
        id: "step3",
        instructionKey: "diagnostic.guide.noPower.step3.instruction",
        checkKey: "diagnostic.guide.noPower.step3.check",
        yesNextStep: "solution_panel",
        noNextStep: "solution_meter",
      },
      {
        id: "solution_utility",
        instructionKey: "diagnostic.guide.noPower.solutionUtility",
        isSolution: true,
        solutionKey: "diagnostic.solution.waitUtility",
        checkKey: "",
      },
      {
        id: "solution_main_breaker",
        instructionKey: "diagnostic.guide.noPower.solutionMainBreaker",
        isSolution: true,
        solutionKey: "diagnostic.solution.resetMainBreaker",
        checkKey: "",
      },
      {
        id: "solution_panel",
        instructionKey: "diagnostic.guide.noPower.solutionPanel",
        isSolution: true,
        solutionKey: "diagnostic.solution.inspectPanel",
        checkKey: "",
      },
      {
        id: "solution_meter",
        instructionKey: "diagnostic.guide.noPower.solutionMeter",
        isSolution: true,
        solutionKey: "diagnostic.solution.contactUtility",
        checkKey: "",
      },
    ],
  },
  {
    id: "guide_gfci",
    titleKey: "diagnostic.guide.gfci.title",
    descriptionKey: "diagnostic.guide.gfci.description",
    category: "ground_fault",
    severity: "high",
    estimatedTime: 25,
    tools: ["gfci_tester", "multimeter", "screwdriver"],
    safetyNotes: ["diagnostic.safety.turnOffPower", "diagnostic.safety.dryHands"],
    steps: [
      {
        id: "step1",
        instructionKey: "diagnostic.guide.gfci.step1.instruction",
        checkKey: "diagnostic.guide.gfci.step1.check",
        yesNextStep: "step2",
        noNextStep: "solution_replace_gfci",
      },
      {
        id: "step2",
        instructionKey: "diagnostic.guide.gfci.step2.instruction",
        checkKey: "diagnostic.guide.gfci.step2.check",
        yesNextStep: "solution_appliance_fault",
        noNextStep: "step3",
      },
      {
        id: "step3",
        instructionKey: "diagnostic.guide.gfci.step3.instruction",
        warningKey: "diagnostic.guide.gfci.step3.warning",
        checkKey: "diagnostic.guide.gfci.step3.check",
        yesNextStep: "solution_wiring_fault",
        noNextStep: "solution_moisture",
      },
      {
        id: "solution_replace_gfci",
        instructionKey: "diagnostic.guide.gfci.solutionReplaceGfci",
        isSolution: true,
        solutionKey: "diagnostic.solution.replaceGfci",
        checkKey: "",
      },
      {
        id: "solution_appliance_fault",
        instructionKey: "diagnostic.guide.gfci.solutionApplianceFault",
        isSolution: true,
        solutionKey: "diagnostic.solution.repairAppliance",
        checkKey: "",
      },
      {
        id: "solution_wiring_fault",
        instructionKey: "diagnostic.guide.gfci.solutionWiringFault",
        isSolution: true,
        solutionKey: "diagnostic.solution.repairWiring",
        checkKey: "",
      },
      {
        id: "solution_moisture",
        instructionKey: "diagnostic.guide.gfci.solutionMoisture",
        isSolution: true,
        solutionKey: "diagnostic.solution.dryArea",
        checkKey: "",
      },
    ],
  },
  {
    id: "guide_hot_outlet",
    titleKey: "diagnostic.guide.hotOutlet.title",
    descriptionKey: "diagnostic.guide.hotOutlet.description",
    category: "overload",
    severity: "critical",
    estimatedTime: 30,
    tools: ["infrared_thermometer", "multimeter", "screwdriver"],
    safetyNotes: ["diagnostic.safety.immediateAction", "diagnostic.safety.turnOffPower"],
    steps: [
      {
        id: "step1",
        instructionKey: "diagnostic.guide.hotOutlet.step1.instruction",
        warningKey: "diagnostic.guide.hotOutlet.step1.warning",
        checkKey: "diagnostic.guide.hotOutlet.step1.check",
        yesNextStep: "step2",
        noNextStep: "solution_reduce_load",
      },
      {
        id: "step2",
        instructionKey: "diagnostic.guide.hotOutlet.step2.instruction",
        checkKey: "diagnostic.guide.hotOutlet.step2.check",
        yesNextStep: "solution_loose_connection",
        noNextStep: "step3",
      },
      {
        id: "step3",
        instructionKey: "diagnostic.guide.hotOutlet.step3.instruction",
        checkKey: "diagnostic.guide.hotOutlet.step3.check",
        yesNextStep: "solution_undersized_wire",
        noNextStep: "solution_replace_outlet",
      },
      {
        id: "solution_reduce_load",
        instructionKey: "diagnostic.guide.hotOutlet.solutionReduceLoad",
        isSolution: true,
        solutionKey: "diagnostic.solution.reduceLoad",
        checkKey: "",
      },
      {
        id: "solution_loose_connection",
        instructionKey: "diagnostic.guide.hotOutlet.solutionLooseConnection",
        isSolution: true,
        solutionKey: "diagnostic.solution.tightenConnections",
        checkKey: "",
      },
      {
        id: "solution_undersized_wire",
        instructionKey: "diagnostic.guide.hotOutlet.solutionUndersizedWire",
        isSolution: true,
        solutionKey: "diagnostic.solution.upgradeWiring",
        checkKey: "",
      },
      {
        id: "solution_replace_outlet",
        instructionKey: "diagnostic.guide.hotOutlet.solutionReplaceOutlet",
        isSolution: true,
        solutionKey: "diagnostic.solution.replaceOutlet",
        checkKey: "",
      },
    ],
  },
  {
    id: "guide_flickering",
    titleKey: "diagnostic.guide.flickering.title",
    descriptionKey: "diagnostic.guide.flickering.description",
    category: "voltage_issue",
    severity: "medium",
    estimatedTime: 20,
    tools: ["multimeter", "voltage_tester"],
    safetyNotes: ["diagnostic.safety.checkVoltage"],
    steps: [
      {
        id: "step1",
        instructionKey: "diagnostic.guide.flickering.step1.instruction",
        checkKey: "diagnostic.guide.flickering.step1.check",
        yesNextStep: "solution_bulb",
        noNextStep: "step2",
      },
      {
        id: "step2",
        instructionKey: "diagnostic.guide.flickering.step2.instruction",
        checkKey: "diagnostic.guide.flickering.step2.check",
        yesNextStep: "solution_fixture",
        noNextStep: "step3",
      },
      {
        id: "step3",
        instructionKey: "diagnostic.guide.flickering.step3.instruction",
        checkKey: "diagnostic.guide.flickering.step3.check",
        yesNextStep: "solution_voltage",
        noNextStep: "solution_panel_connection",
      },
      {
        id: "solution_bulb",
        instructionKey: "diagnostic.guide.flickering.solutionBulb",
        isSolution: true,
        solutionKey: "diagnostic.solution.replaceBulb",
        checkKey: "",
      },
      {
        id: "solution_fixture",
        instructionKey: "diagnostic.guide.flickering.solutionFixture",
        isSolution: true,
        solutionKey: "diagnostic.solution.repairFixture",
        checkKey: "",
      },
      {
        id: "solution_voltage",
        instructionKey: "diagnostic.guide.flickering.solutionVoltage",
        isSolution: true,
        solutionKey: "diagnostic.solution.contactUtility",
        checkKey: "",
      },
      {
        id: "solution_panel_connection",
        instructionKey: "diagnostic.guide.flickering.solutionPanelConnection",
        isSolution: true,
        solutionKey: "diagnostic.solution.checkPanelConnections",
        checkKey: "",
      },
    ],
  },
];

export function getGuidesByCategory(category: FaultCategory): TroubleshootingGuide[] {
  return TROUBLESHOOTING_GUIDES.filter((guide) => guide.category === category);
}

export function getGuidesBySymptom(symptomId: string): TroubleshootingGuide[] {
  const symptom = SYMPTOMS.find((s) => s.id === symptomId);
  if (!symptom) return [];
  return getGuidesByCategory(symptom.category);
}

export function getSeverityColor(severity: TroubleshootingGuide["severity"]): string {
  switch (severity) {
    case "low":
      return "#4CAF50";
    case "medium":
      return "#FF9800";
    case "high":
      return "#F44336";
    case "critical":
      return "#B71C1C";
  }
}

export function getToolName(toolId: string): string {
  const toolNames: Record<string, string> = {
    multimeter: "diagnostic.tool.multimeter",
    screwdriver: "diagnostic.tool.screwdriver",
    flashlight: "diagnostic.tool.flashlight",
    voltage_tester: "diagnostic.tool.voltageTester",
    gfci_tester: "diagnostic.tool.gfciTester",
    infrared_thermometer: "diagnostic.tool.infraredThermometer",
  };
  return toolNames[toolId] || toolId;
}
