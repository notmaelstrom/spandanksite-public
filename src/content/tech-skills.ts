import { ENTRY_SKILLS, type SkillId } from './skills';

// The skill each detail page Technologies Used pill links to (/work?skill=<id>#skills). A pill only
// links when its page is in that skill, so the filtered view always includes the page it came
// from; pills missing here (e.g. Team Leadership) stay plain.
// Apart from skills.ts so the table stays out of the browser's JavaScript: only DetailPage (a server
// component) uses it.
const TECHNOLOGIES: Record<SkillId, string[]> = {
  'digital-design': [
    'Verilog', 'SystemVerilog', 'RTL Design', 'Digital Design', 'Hardware Design', 'RISC-V', 'RV32I', 'Wishbone', 'VGA', 'Wokwi',
  ],
  verification: [
    'UVM', 'SVA', 'Design Verification', 'Functional Coverage', 'Verification Engineering', 'Hardware Validation', 'Silicon Validation', 'Mixed-Signal Oscilloscope',
  ],
  fpga: [
    'FPGA Development', 'FPGA Design', 'Vivado', 'Timing Closure',
  ],
  asic: [
    'ASIC Design', 'Sky130', 'Tapeout', 'TinyTapeout',
  ],
  embedded: [
    'Embedded Systems', 'Firmware Development', 'ESP32', 'XIAO ESP32-S3', 'ESP-IDF', 'Arduino C', 'C', 'C++', 'FreeRTOS', 'TinyML', 'Edge AI',
    'Digital Signal Processing', 'PDM Microphone', 'USB Serial', 'Bluetooth', 'I2S', 'I2C', 'SPI', 'GPIO',
    'Raspberry Pi', 'Jetson Orin NX', 'PoE', 'Sensor Integration',
    'TensorFlow Lite Micro', 'Quantization',
  ],
  hardware: [
    'PCB Design', 'KiCad', 'Soldering', 'Breadboarding', 'Component Selection', 'Hardware Testing', 'Analog Circuit Design',
    'Audio Amplifiers', 'LM386', 'Oscilloscope', 'Function Generator', 'Circuit Analysis', 'Power Analysis', '3D Printing',
    'Autodesk Fusion', 'Formula SAE', 'Power Systems', 'Fabrication',
    'Power Electronics', 'Power Supply Design', 'Power Tree Design', 'BOM Optimization', 'DC-DC Converters', 'Buck Converter', 'Circuit Simulation', 'PSpice for TI',
    'TI WEBENCH', 'Transient Analysis',
  ],
  robotics: [
    'Robotics', 'ROS 2', 'LiDAR', 'Depth Cameras', 'GNSS/INS', 'IMU', 'GPS/IMU', 'Magnetometry (OPM)', 'Autonomous Navigation', 'Motor Control', 'Foxglove', 'Systems Architecture',
  ],
  software: [
    'React', 'TypeScript', 'Vite', 'Web Audio API', 'Google Drive API', 'OAuth 2.0', 'Google Picker API', 'Progressive Web App', 'Puppeteer',
    'Python', 'JavaScript', 'Bash', 'Keras', 'TensorFlow', 'Machine Learning', 'Windows Core Audio', 'Java', 'Android Development', 'Android SDK', 'Android Studio', 'Retrofit 2', 'Gson', 'Picasso', 'RecyclerView', 'Material Components', 'REST APIs',
    'News API', 'UI/UX Design', 'Figma', 'OCR', 'Tesseract', 'Google Cloud Vision', 'Process Automation',
    'Computer Vision', 'MobileNetV2', 'Transfer Learning',
    'OpenCV', 'NumPy', 'Computational Photography', 'Image Processing', 'OpenVINO', 'Intel NPU', 'PySide6', 'Multithreading', 'Virtual Camera', 'pyvirtualcam',
  ],
};

const TECH_SKILLS = new Map(
  Object.entries(TECHNOLOGIES).flatMap(([skill, techs]) => techs.map(tech => [tech, skill as SkillId] as const)),
);

// Where a Technologies Used pill on the detail page at `path` links, or null if it shouldn't.
export function techSkill(path: string, tech: string): SkillId | null {
  const skill = TECH_SKILLS.get(tech);
  return skill && ENTRY_SKILLS[path]?.includes(skill) ? skill : null;
}
