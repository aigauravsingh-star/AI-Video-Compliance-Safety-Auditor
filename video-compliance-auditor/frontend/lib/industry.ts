export type IndustryKey =
  | "Warehouse"
  | "Factory"
  | "Construction"
  | "Chemical Plant"
  | "Food Processing"
  | "Cold Storage"
  | "Logistics Hub"
  | "Data Center"
  | "Retail"
  | "Hospital"
  | "Power"
  | "Oil & Gas";

export type InspectionTypeKey =
  | "Fire safety walkthrough"
  | "Electrical safety"
  | "Aisle / egress"
  | "Storage / stacking"
  | "General housekeeping"
  | "PPE & signage"
  | "Hazmat / chemicals"
  | "Machine guarding"
  | "Loading dock safety";

export type IndustryConfig = {
  label: string;
  facilitySubtypes: string[];
  inspectionTypes: InspectionTypeKey[];
};

export const INDUSTRIES: Record<IndustryKey, IndustryConfig> = {
  Warehouse: {
    label: "Warehouse",
    facilitySubtypes: ["General storage", "Fulfillment center", "Hazmat storage", "Port / dock warehouse", "3PL facility"],
    inspectionTypes: ["Fire safety walkthrough", "Aisle / egress", "Storage / stacking", "General housekeeping", "Loading dock safety"]
  },
  Factory: {
    label: "Factory",
    facilitySubtypes: ["Assembly", "Metal works", "Textile", "Electronics", "Packaging"],
    inspectionTypes: ["Fire safety walkthrough", "Electrical safety", "Machine guarding", "PPE & signage", "General housekeeping"]
  },
  Construction: {
    label: "Construction",
    facilitySubtypes: ["Indoor fit-out", "Civil works", "MEP", "Temporary site storage", "Scaffolding area"],
    inspectionTypes: ["Electrical safety", "PPE & signage", "Aisle / egress", "General housekeeping"]
  },
  "Chemical Plant": {
    label: "Chemical plant",
    facilitySubtypes: ["Batch process", "Continuous process", "Storage yard", "Drum handling", "Waste area"],
    inspectionTypes: ["Hazmat / chemicals", "Fire safety walkthrough", "Electrical safety", "PPE & signage"]
  },
  "Food Processing": {
    label: "Food processing",
    facilitySubtypes: ["Processing line", "Packaging", "Cold room", "Warehouse area", "Utilities"],
    inspectionTypes: ["Fire safety walkthrough", "Electrical safety", "General housekeeping", "Aisle / egress"]
  },
  "Cold Storage": {
    label: "Cold storage",
    facilitySubtypes: ["Freezer", "Chiller", "Loading bay", "Racking area", "Packaging"],
    inspectionTypes: ["Fire safety walkthrough", "Aisle / egress", "Storage / stacking", "Loading dock safety"]
  },
  "Logistics Hub": {
    label: "Logistics hub",
    facilitySubtypes: ["Cross-dock", "Sorting center", "Fleet yard", "Loading dock", "Packaging"],
    inspectionTypes: ["Fire safety walkthrough", "Loading dock safety", "Aisle / egress", "General housekeeping"]
  },
  "Data Center": {
    label: "Data center",
    facilitySubtypes: ["Server room", "UPS room", "Battery room", "Generator yard", "Control room"],
    inspectionTypes: ["Electrical safety", "Fire safety walkthrough", "Aisle / egress", "PPE & signage"]
  },
  Retail: {
    label: "Retail",
    facilitySubtypes: ["Backroom", "Stock room", "Receiving", "Shop floor", "Cold room"],
    inspectionTypes: ["Fire safety walkthrough", "Aisle / egress", "General housekeeping"]
  },
  Hospital: {
    label: "Hospital",
    facilitySubtypes: ["Basement storage", "Oxygen storage", "Kitchen", "Laundry", "Emergency exits"],
    inspectionTypes: ["Fire safety walkthrough", "Aisle / egress", "Electrical safety", "General housekeeping"]
  },
  Power: {
    label: "Power",
    facilitySubtypes: ["Substation area", "Control room", "Switchgear", "Turbine hall", "Workshop"],
    inspectionTypes: ["Electrical safety", "Fire safety walkthrough", "PPE & signage"]
  },
  "Oil & Gas": {
    label: "Oil & gas",
    facilitySubtypes: ["Tank farm", "Workshop", "Warehouse", "Loading area", "Control room"],
    inspectionTypes: ["Hazmat / chemicals", "Fire safety walkthrough", "PPE & signage", "Electrical safety"]
  }
};

export const DEFAULT_INDUSTRY: IndustryKey = "Warehouse";

