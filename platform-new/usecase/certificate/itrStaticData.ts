/**
 * ITR Certificate Static Data
 * Constants and configuration for ITR (Internal Test Report) certificates
 */

export const ITR_STATIC_DATA = {
  // Company Information
  company: {
    name: "HKRP Innovations LTD",
    factory_address: [
      "Shed No. 6, Mahalaxmi Compound,",
      "Kothari Industrial Estate, Santej,",
      "Ta: Kalol, Dist: Gandhinagar",
    ],
    corporate_office: [
      "1314 & 1315 Elite Magnum,",
      "Opposite Utsav Elegance Bhuyangdev Cross Road,",
      "Ghatlodia, Ahmedabad - 380063",
    ],
    contact: {
      phone: "+91 63589 58475",
      website: "www.intellisolar.in",
      email: "bd@intellisolar.in",
    },
  },

  // Default Signatures
  signatures: {
    inspected_by: "Uttam Suthar",
    checked_by: "Roshan Sharma",
    approved_by: "Jaydip Bhadiyadra",
  },

  // Test Criteria and Standards
  test_criteria: {
    dimension: "Reference Drawing",
    general_appearance: "Good / No Surface Defect / No Misalignment",
    mounting_plate: "Good/No Defect",
    door_movement: "Smooth",
    components_provided: "Provided",
    bom_verification: "Reference Drawing",
    wiring_connection: "As Per Control Scheme",
    continuity_test: "As Per Control Scheme",
    power_supply_check: "As Per Control Scheme",
    loop_checking: "As Per Control Scheme",
    functional_check: "As Per Control Scheme",
  },

  // Standard Test Observations
  test_observations: {
    ok: "OK",
    passed: "PASSED",
    failed: "FAILED",
    na: "N/A",
  },

  // Equipment List (Standard Components)
  standard_equipment: {
    edge_rtu: {
      name: "Edge RTU (IoT DCU)",
      criteria: "Reference Drawing",
      default_quantity: "02 Nos.",
    },
    digital_opto: {
      name: "Digital Opto Isolation Module",
      criteria: "Reference Drawing",
      default_quantity: "02 Nos.",
    },
    power_spd: {
      name: "POWER SPD",
      criteria: "Reference Drawing",
      default_quantity: "01 No.",
    },
    comm_spd: {
      name: "COMM. SPD",
      criteria: "Reference Drawing",
      default_quantity: "06 No.",
    },
    smps: {
      name: "1PH SMPS",
      criteria: "Reference Drawing",
      default_quantity: "00 No.",
    },
    ethernet_switch: {
      name: "Ethernet Switch",
      criteria: "Reference Drawing",
      default_quantity: "00 Nos.",
    },
    wifi_router: {
      name: "Wi-Fi Router (Din rail Based)",
      criteria: "Reference Drawing",
      default_quantity: "01 Nos.",
    },
    indicating_lamp: {
      name: "Indicating Lamp",
      criteria: "Reference Drawing",
      default_quantity: "01 Nos.",
    },
    cooling_fan: {
      name: "Cooling Fan",
      criteria: "Reference Drawing",
      default_quantity: "01 No.",
    },
    air_vent: {
      name: "Air Vent Filter",
      criteria: "Reference Drawing",
      default_quantity: "02 Nos.",
    },
    panel_led: {
      name: "Panel LED Light",
      criteria: "Reference Drawing",
      default_quantity: "01 No.",
    },
    power_supply_board: {
      name: "Power Supply Board",
      criteria: "Reference Drawing",
      default_quantity: "01 No.",
    },
    terminal_block: {
      name: "Terminal Block",
      criteria: "Reference Drawing",
      default_quantity: "",
    },
    wires: {
      name: "Wires",
      criteria: "Reference Drawing",
      default_quantity: "",
    },
  },

  // Test Table Structure
  test_sections: [
    {
      section: "I",
      title: "VISUAL INSPECTION",
      subsections: [
        {
          number: "1.0",
          title: "Enclosure",
          tests: [
            { sn: "1.1", desc: "Dimension", criteria: "Reference Drawing", obs: "OK" },
            { sn: "1.2", desc: "General Appearance", criteria: "Good / No Surface Defect / No Misalignment", obs: "OK" },
            { sn: "1.3", desc: "Mounting Plate", criteria: "Good/No Defect", obs: "OK" },
            { sn: "1.4", desc: "Door Movement", criteria: "Smooth", obs: "OK" },
            { sn: "1.5", desc: "Lock, File Pocket, Lifting Hook, Earthing Strip", criteria: "Provided", obs: "OK" },
            { sn: "1.5", desc: "Name Plate", criteria: "Provided", obs: "OK" },
            { sn: "1.6", desc: "Enclosure Mounting Provision", criteria: "Provided", obs: "OK", remarks: "Base Frame" },
          ],
        },
        {
          number: "2.0",
          title: "COMPONENTS",
          tests: [
            { sn: "2.1", desc: "BOM Verification", criteria: "Reference Drawing", obs: "OK" },
            { sn: "2.2", desc: "Edge RTU (IoT DCU)", criteria: "Reference Drawing", obs: "OK", remarks: "SN:\n25-07-03-95-1032\n25-07-03-95-1025" },
            { sn: "2.3", desc: "Digital Opto Isolation Module", criteria: "Reference Drawing", obs: "OK", remarks: "02 Nos." },
            { sn: "2.4", desc: "POWER SPD", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
            { sn: "2.5", desc: "COMM. SPD", criteria: "Reference Drawing", obs: "OK", remarks: "06 No." },
            { sn: "2.6", desc: "1PH SMPS", criteria: "Reference Drawing", obs: "OK", remarks: "00 No." },
            { sn: "2.7", desc: "Ethernet Switch", criteria: "Reference Drawing", obs: "OK", remarks: "00 Nos." },
            { sn: "2.8", desc: "Wi-Fi Router (Din rail Based)", criteria: "Reference Drawing", obs: "OK", remarks: "01 Nos." },
            { sn: "2.9", desc: "Indicating Lamp", criteria: "Reference Drawing", obs: "OK", remarks: "01 Nos." },
            { sn: "2.10", desc: "Cooling Fan", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
            { sn: "2.11", desc: "Air Vent Filter", criteria: "Reference Drawing", obs: "OK", remarks: "02 Nos." },
            { sn: "2.12", desc: "Panel LED Light", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
            { sn: "2.13", desc: "Power Supply Board", criteria: "Reference Drawing", obs: "OK", remarks: "01 No." },
            { sn: "2.14", desc: "Terminal Block", criteria: "Reference Drawing", obs: "OK" },
            { sn: "2.15", desc: "Wires", criteria: "Reference Drawing", obs: "OK" },
            { sn: "2.16", desc: "Arrangement / Layouts of Component, its Mounting, Labels", criteria: "Reference Drawing", obs: "OK" },
            { sn: "2.17", desc: "Wiring Tightness, Ferruling", criteria: "As Per Control Scheme", obs: "OK" },
          ],
        },
      ],
    },
    {
      section: "II",
      title: "ELECTRICAL INSPECTION",
      subsections: [
        {
          number: "",
          title: "",
          tests: [
            { sn: "1.1", desc: "Wiring & Connection", criteria: "As Per Control Scheme", obs: "OK" },
            { sn: "1.2", desc: "Continuity Test", criteria: "As Per Control Scheme", obs: "OK" },
            { sn: "1.3", desc: "Power ON Test", criteria: "", obs: "" },
            { sn: "1.4", desc: "AC & DC Power Supply Check", criteria: "As Per Control Scheme", obs: "OK" },
            { sn: "1.5", desc: "IO Simulation Test", criteria: "", obs: "" },
            { sn: "1.5.1", desc: "Loop Checking", criteria: "As Per Control Scheme", obs: "OK", remarks: "Checked for\nDI/DO/AI" },
            { sn: "1.5.2", desc: "Test by Removal & Insertion of Connector", criteria: "", obs: "OK" },
            { sn: "1.6", desc: "Functional/Operational Check", criteria: "As Per Control Scheme", obs: "OK" },
            { sn: "1.7", desc: "Communication & Healthiness Check", criteria: "", obs: "OK" },
          ],
        },
      ],
    },
  ],

  // PDF Configuration
  pdf_config: {
    page_size: "A4",
    margin: 30,
    header_height: 196,
    footer_height: 22,
    table_row_height: 17,
    font: {
      regular: "Helvetica",
      bold: "Helvetica-Bold",
    },
    colors: {
      text: "#000000",
      border: "#000000",
      background: "#ffffff",
    },
    font_sizes: {
      title: 16,
      company: 8.5,
      address: 7.5,
      table_header: 8,
      table_cell: 8,
      info_label: 8,
      info_value: 8,
      signature: 8,
      page_number: 8,
      picture_title: 12,
    },
  },

  // Validation Rules
  validation: {
    required_fields: ["project_id", "customer_name", "project_name"],
    optional_fields: [
      "report_number",
      "test_date",
      "tested_by",
      "test_result",
      "remarks",
      "panel_make",
      "panel_model",
      "panel_wattage",
      "panel_quantity",
      "inverter_make",
      "inverter_model",
      "inverter_capacity",
      "structure_type",
      "cable_size",
      "system_voltage",
      "insulation_resistance",
      "earth_resistance",
      "string_voc",
      "string_isc",
      "inverter_output_voltage",
      "inverter_output_current",
      "inverter_output_power",
      "grid_frequency",
      "total_units_generated",
      "net_metering_done",
      "subsidy_applied",
    ],
    max_images: 10,
    min_images: 0,
  },

  // Footer Layout
  footer: {
    office_title: '"CORPORATE OFFICE"',
    office_lines: [
      "1314 & 1315 Elite Magnum,",
      "Opposite Utsav Elegance Bhuyangdev,",
      "Cross Road Ghatlodia, Ahmedabad - 380063",
    ],
    factory_title: "Factory :",
    factory_lines: [
      "Shed No.6, Mahalaxmi Compound,",
      "Kothari Industrial Estate, Raikanpur,",
      "Opp., Khodal Hotel, Satej",
    ],
    contact_lines: [
      "+91 63589 58475",
      "www.intellisolar.in",
      "bd@intellisolar.in",
    ],
  },
};

// Export individual sections for easier access
export const ITR_COMPANY_INFO = ITR_STATIC_DATA.company;
export const ITR_SIGNATURES = ITR_STATIC_DATA.signatures;
export const ITR_TEST_CRITERIA = ITR_STATIC_DATA.test_criteria;
export const ITR_TEST_SECTIONS = ITR_STATIC_DATA.test_sections;
export const ITR_PDF_CONFIG = ITR_STATIC_DATA.pdf_config;
export const ITR_VALIDATION = ITR_STATIC_DATA.validation;
export const ITR_FOOTER = ITR_STATIC_DATA.footer;
