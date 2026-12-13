// Skills the home page can be filtered by (components/SkillFilter.tsx). These are broad on
// purpose: the tags shown on each card are specific and worded for ATS keyword matching, so they
// stay as written and aren't what the filter uses.

export const SKILLS = [
  { id: 'digital-design', label: 'Digital Design' },
  { id: 'verification', label: 'Verification' },
  { id: 'fpga', label: 'FPGA' },
  { id: 'asic', label: 'ASIC' },
  { id: 'embedded', label: 'Embedded Systems' },
  { id: 'hardware', label: 'PCB & Hardware' },
  { id: 'robotics', label: 'Robotics' },
  { id: 'software', label: 'Software' },
] as const;

export type SkillId = (typeof SKILLS)[number]['id'];

// The skills each home page card counts under, keyed by the card's detail page path. Every card
// in page.tsx needs an entry here, and its FilterItem uses the same path.
export const ENTRY_SKILLS: Record<string, SkillId[]> = {
  '/experience/general-atomics': ['robotics', 'embedded', 'hardware', 'software'],
  '/experience/ee-research': ['digital-design', 'fpga'],
  '/experience/project-engineering-success': ['digital-design', 'asic', 'verification'],
  '/experience/callhealth': ['software'],
  '/experience/spartan-racing': ['hardware'],
  '/projects/risc-v-soc': ['digital-design', 'verification', 'fpga'],
  '/projects/room-aware-music-controller': ['embedded', 'software'],
  '/projects/retromp3': ['embedded', 'hardware'],
  '/projects/airamp': ['embedded', 'hardware'],
  '/projects/buck-power-supply': ['hardware'],
  '/projects/togobot': ['robotics', 'embedded'],
  '/projects/newsnetwork': ['software'],
};

// The skill each detail page Technologies Used pill links to (/work?skill=<id>#skills). A pill only
// links when its page is in that skill, so the filtered view always includes the page it came
// from; pills missing here (e.g. Team Leadership) stay plain.
export const TECH_SKILLS: Record<string, SkillId> = {
  ...Object.fromEntries(
    ['Verilog', 'SystemVerilog', 'RTL Design', 'Digital Design', 'Hardware Design', 'RISC-V', 'RV32I', 'Wishbone', 'VGA', 'Wokwi']
      .map(tech => [tech, 'digital-design']),
  ),
  ...Object.fromEntries(
    ['UVM', 'SVA', 'Design Verification', 'Functional Coverage', 'Verification Engineering', 'Hardware Validation', 'Silicon Validation', 'Mixed-Signal Oscilloscope']
      .map(tech => [tech, 'verification']),
  ),
  ...Object.fromEntries(['FPGA Development', 'FPGA Design', 'Vivado', 'Timing Closure'].map(tech => [tech, 'fpga'])),
  ...Object.fromEntries(['ASIC Design', 'Sky130', 'Tapeout', 'TinyTapeout'].map(tech => [tech, 'asic'])),
  ...Object.fromEntries(
    ['Embedded Systems', 'Firmware Development', 'ESP32', 'XIAO ESP32-S3', 'ESP-IDF', 'Arduino C', 'C', 'C++', 'FreeRTOS', 'TinyML', 'Edge AI',
      'Digital Signal Processing', 'PDM Microphone', 'USB Serial', 'Bluetooth', 'I2S', 'I2C', 'SPI', 'GPIO',
      'Raspberry Pi', 'Jetson Orin NX', 'PoE', 'Sensor Integration']
      .map(tech => [tech, 'embedded']),
  ),
  ...Object.fromEntries(
    ['PCB Design', 'KiCad', 'Soldering', 'Breadboarding', 'Component Selection', 'Hardware Testing', 'Analog Circuit Design',
      'Audio Amplifiers', 'LM386', 'Oscilloscope', 'Function Generator', 'Circuit Analysis', 'Power Analysis', '3D Printing',
      'Autodesk Fusion', 'Formula SAE', 'Power Systems', 'Fabrication',
      'Power Electronics', 'Power Supply Design', 'Power Tree Design', 'BOM Optimization', 'DC-DC Converters', 'Buck Converter', 'Circuit Simulation', 'PSpice for TI',
      'TI WEBENCH', 'Transient Analysis']
      .map(tech => [tech, 'hardware']),
  ),
  ...Object.fromEntries(
    ['Robotics', 'ROS 2', 'LiDAR', 'Depth Cameras', 'GNSS/INS', 'IMU', 'GPS/IMU', 'Magnetometry (OPM)', 'Autonomous Navigation', 'Motor Control', 'Foxglove', 'Systems Architecture']
      .map(tech => [tech, 'robotics']),
  ),
  ...Object.fromEntries(
    ['Python', 'JavaScript', 'Bash', 'Keras', 'TensorFlow', 'Machine Learning', 'Windows Core Audio', 'Java', 'Android Development', 'Android SDK', 'Android Studio', 'Retrofit 2', 'Gson', 'Picasso', 'RecyclerView', 'Material Components', 'REST APIs',
      'News API', 'UI/UX Design', 'Figma', 'OCR', 'Tesseract', 'Google Cloud Vision', 'Process Automation']
      .map(tech => [tech, 'software']),
  ),
};

// Where a Technologies Used pill on the detail page at `path` links, or null if it shouldn't.
export function techSkill(path: string, tech: string): SkillId | null {
  const skill = TECH_SKILLS[tech];
  return skill && ENTRY_SKILLS[path]?.includes(skill) ? skill : null;
}
