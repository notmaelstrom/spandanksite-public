import Link from 'next/link';
import type { ReactNode } from 'react';

/*
  The Experience and Projects cards, shared by the home page (which shows the pinned ones, see
  PINNED) and /work (all of them, with the skill filter). Entries are listed newest first. Each
  card's summary also appears in its detail page's props; keep the two in step. Adding an entry:
  add it here, list its skills in ENTRY_SKILLS (src/content/skills.ts), and copy a detail page.
*/

export const cardClass = 'group rounded-lg w-full block';
const cardHeader = 'flex flex-col gap-0.5 sm:gap-1 sm:flex-row sm:justify-between sm:items-start sm:gap-4 mb-2';
const cardTitle = 'text-lg leading-snug sm:text-xl sm:leading-normal group-hover:text-accent transition-colors';
const cardDate = 'text-sm sm:text-base text-muted group-hover:text-body transition-colors sm:shrink-0 sm:whitespace-nowrap';
const cardList = 'list-disc pl-4 sm:pl-5 space-y-2 sm:space-y-4 text-[15px] sm:text-base text-body group-hover:text-body-hover transition-colors';
const cardText = 'text-[15px] sm:text-base text-body group-hover:text-body-hover mb-2 transition-colors';
const tagRow = 'flex flex-wrap gap-y-1 text-muted group-hover:text-body transition-colors';
const tag = 'hover:text-accent transition-colors';

// Shown on the home page, in this order; the rest are on /work. The owner picked these.
export const PINNED = {
  experience: ['/experience/general-atomics', '/experience/project-engineering-success'],
  projects: ['/projects/retromp3', '/projects/risc-v-soc', '/projects/room-aware-music-controller'],
};

// On phones each card shows only its strongest two bullets and four tags, picked by hand (the owner
// found mobile too long): bullets marked desktopOnly and tags missing from `phoneTags` are hidden below
// `sm`. They stay in the HTML (tags are keyword-worded for ATS); the detail pages have everything.
const desktopOnly = 'max-sm:hidden';

// Every tag starts with its bullet and the row is shifted left by one bullet's width
// (ml-3 + w-2 + gap-3 = 2rem) inside a clipped box, so a bullet that wraps to the start of a
// line is hidden instead of dangling there.
function Tags({ items, phone, className }: { items: string[]; phone?: string[]; className: string }) {
  return (
    <div className={`overflow-hidden ${className}`}>
      <div className={`${tagRow} -ml-8`}>
        {items.map(item => (
          <span key={item} className={`ml-3 flex gap-3 ${phone && !phone.includes(item) ? desktopOnly : ''}`}>
            <span className="w-2 text-center" aria-hidden="true">•</span>
            <span className={tag}>{item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export type WorkEntry = {
  path: string;
  title: string;
  heading?: string; // The card's heading, where it says more than the title.
  date: string;
  body: ReactNode; // The bullets of an experience (<li>s), or a project's summary.
  tags: string[];
  phoneTags?: string[]; // The four shown on phones; omit when there are only four.
};

export const EXPERIENCE: WorkEntry[] = [
  {
    path: '/experience/general-atomics',
    title: 'Autonomous Magnetic Mapping Rover',
    heading: 'Engineering Team Lead - Sponsored Capstone, General Atomics',
    date: 'Sep 2026 - Present',
    body: (
      <>
        <li>
          Led a 3-person team that designed, built, and field-tested an <strong>autonomous rover</strong> mapping magnetic fields with a quantum <strong>OPM</strong>.
        </li>
        <li className={desktopOnly}>
          Integrated the <strong>ROS 2</strong> sensor stack on a <strong>Jetson Orin NX</strong> (<strong>3D LiDAR</strong>, depth cameras, <strong>GNSS/INS</strong>) and built the <strong>Python</strong> autonomous navigation stack.
        </li>
        <li>
          Field-tested a 29.7 m autonomous path with live obstacle stop and produced a georeferenced <strong>magnetic anomaly map</strong>.
        </li>
      </>
    ),
    tags: ['Robotics', 'ROS 2', 'Python', 'Jetson Orin NX', 'LiDAR', 'GNSS/INS'],
    phoneTags: ['Robotics', 'ROS 2', 'Python', 'LiDAR'],
  },
  {
    path: '/experience/ee-research',
    title: 'Lorenz Attractor VGA Display',
    heading: 'Undergraduate Researcher - Electrical Engineering Department, San Jose State University',
    date: 'Jan 2025 - June 2025',
    body: (
      <>
        <li>
          Designed <strong>Verilog</strong>-based RTL circuit to compute Lorenz Attractor equations and visualize output via <strong>VGA</strong>.
        </li>
        <li>
          Deployed the design on an Arty-S7 <strong>FPGA</strong> board for real-time testing and validation.
        </li>
        <li className={desktopOnly}>
          Collaborated with Dr. David Parent to integrate current integrator logic with stochastic multiplier
          logic developed in prior research project to create more efficient <strong>Quadratic Integrate-and-Fire (QIF)
          neuron</strong> model.
        </li>
      </>
    ),
    tags: ['Verilog', 'RTL Design', 'FPGA Development', 'ASIC Design', 'Digital Design'],
    phoneTags: ['Verilog', 'RTL Design', 'FPGA Development', 'Digital Design'],
  },
  {
    path: '/experience/project-engineering-success',
    title: '4-Bit Stochastic Multiplier ASIC',
    heading: 'Undergraduate Researcher - Project Engineering Success, San Jose State University',
    date: 'Sep 2023 - Dec 2024',
    body: (
      <>
        <li className={desktopOnly}>
          Helped Dr. Parent build a program that introduces <strong>ASIC</strong> design to students with minimal
          hardware experience.
        </li>
        <li>
          Designed a 4-bit stochastic multiplier in <strong>Verilog</strong> and <strong>Wokwi</strong> and taped it out through TinyTapeout.
        </li>
        <li className={desktopOnly}>
          Tested the fabricated chip on a <strong>mixed-signal oscilloscope</strong>: 2-bit multiplication worked on silicon, and I traced the 4-bit failures to a flaw in the conversion logic, which shaped how I approach verification before tapeout.
        </li>
        <li>
          Reduced gate count by <strong>3.25×</strong> compared with a conventional 4-bit multiplier.
        </li>
      </>
    ),
    tags: ['Verilog', 'ASIC Design', 'Tapeout', 'Silicon Validation', 'Digital Design'],
    phoneTags: ['Verilog', 'ASIC Design', 'Tapeout', 'Silicon Validation'],
  },
  {
    path: '/experience/callhealth',
    title: 'Programming Intern at CallHealth',
    heading: 'Programming Intern - CallHealth, Hyderabad, India',
    date: 'June 2022 - Aug 2022',
    body: (
      <>
        <li>
          Created an application with a team of 3 developers to automate medical-record ingestion from labs,
          achieving a <strong>93.33% reduction</strong> in time and a <strong>90% reduction</strong> in human labor.
        </li>
        <li className={desktopOnly}>
          Learned and applied <strong>APIs</strong> (Application Programming Interface) and <strong>OCR</strong> (Optical Character Recognition).
        </li>
        <li>
          Used <strong>Python</strong>, <strong>Tesseract</strong>, and <strong>Google Vision</strong>.
        </li>
      </>
    ),
    tags: ['Python', 'REST APIs', 'OCR', 'Process Automation'],
  },
  {
    path: '/experience/spartan-racing',
    title: 'Spartan Racing Formula SAE',
    heading: 'Designer/Builder on Electrical Team - Spartan Racing Formula SAE',
    date: 'Sep 2023 - May 2024',
    body: (
      <>
        <li>
          Designed and selected the components (display, connectors, buttons, chipset, PCB, etc.) for the dashboard breakout board
        </li>
        <li>
          <strong>Soldered</strong> components onto PCB and tested the board to ensure functionality
        </li>
        <li className={desktopOnly}>
          Built a housing and attached dashboard breakout board to rest of the electrical systems
        </li>
      </>
    ),
    tags: ['PCB Design', 'Component Selection', 'Soldering', 'Hardware Testing'],
  },
];

export const PROJECTS: WorkEntry[] = [
  {
    path: '/projects/retromp3',
    title: 'RetroMP3',
    date: 'Ongoing',
    body: 'Built an ESP32 MP3 player with Bluetooth audio output, a VS1053B decoder, I2S DAC/amp, microSD storage, and an OLED menu, plus a custom breakout PCB designed in KiCad.',
    tags: ['Embedded Systems', 'ESP32', 'Firmware Development', 'C++', 'PCB Design', 'KiCad'],
    phoneTags: ['Embedded Systems', 'ESP32', 'Firmware Development', 'PCB Design'],
  },
  {
    path: '/projects/risc-v-soc',
    title: 'RISC-V SoC',
    date: 'Ongoing',
    body: 'Designing a 32-bit RISC-V (RV32I) SoC for a Spartan-7 FPGA; the planned design has a multi-cycle core, Wishbone bus, UART, GPIO, and a VGA text display. Verification planned with UVM testbenches and SystemVerilog Assertions.',
    tags: ['SystemVerilog', 'RTL Design', 'UVM', 'Design Verification', 'RISC-V', 'FPGA Development'],
    phoneTags: ['SystemVerilog', 'RTL Design', 'UVM', 'RISC-V'],
  },
  {
    path: '/projects/webcam-studio',
    title: 'Webcam Studio',
    date: 'Ongoing',
    body: 'Built a computational photography app for my laptop webcam with motion-adaptive denoising, face-priority exposure and HDR+\u2011style burst photos, plus GFPGAN and Real-ESRGAN running on the Intel NPU through OpenVINO, with a virtual webcam output for Zoom and Teams.',
    tags: ['Python', 'OpenCV', 'Computational Photography', 'OpenVINO', 'Intel NPU', 'PySide6'],
    phoneTags: ['Python', 'OpenCV', 'Computational Photography', 'OpenVINO'],
  },
  {
    path: '/projects/platen',
    title: 'Platen',
    date: 'Dec 2026',
    body: 'Built a typewriter-style writing app in React and TypeScript with synthesized key sounds, word-budget outlines, in-browser Word import and two-way Google Drive sync over OAuth, with no backend.',
    tags: ['React', 'TypeScript', 'Web Audio API', 'Google Drive API', 'OAuth 2.0', 'Progressive Web App'],
    phoneTags: ['React', 'TypeScript', 'Google Drive API', 'OAuth 2.0'],
  },
  {
    path: '/projects/room-aware-music-controller',
    title: 'Room-Aware Music Controller',
    date: 'Dec 2026',
    body: 'Built an always-listening TinyML music controller on a XIAO ESP32-S3 Sense that classifies 1-second audio windows on-device to pause Spotify on a knock or duck Windows volume on a spoken name.',
    tags: ['Embedded Systems', 'Firmware Development', 'TinyML', 'ESP32', 'Digital Signal Processing', 'Python'],
    phoneTags: ['Embedded Systems', 'TinyML', 'ESP32', 'Digital Signal Processing'],
  },
  {
    path: '/projects/airpods-case-detector',
    title: 'TinyML AirPods Case Detector',
    date: 'Nov 2026',
    body: 'Collected a 282-image dataset and deployed a full-int8 MobileNetV2 on a XIAO ESP32-S3 Sense that tells whether my AirPods case is still on my desk, catching all 35 held-out cases on an unseen surface at 775 ms per inference.',
    tags: ['Embedded Systems', 'TinyML', 'Computer Vision', 'ESP32', 'TensorFlow Lite Micro', 'Quantization'],
    phoneTags: ['Embedded Systems', 'TinyML', 'Computer Vision', 'ESP32'],
  },
  {
    path: '/projects/airamp',
    title: 'AirAmp',
    date: 'Aug 2025',
    body: 'Designed and built an LM386-based speaker amplifier, added an ESP32 for Bluetooth audio, and packaged it with a KiCad PCB and 3D-printed enclosure.',
    tags: ['Analog Circuit Design', 'ESP32', 'PCB Design', 'KiCad', '3D Printing'],
    phoneTags: ['Analog Circuit Design', 'ESP32', 'PCB Design', 'KiCad'],
  },
  {
    path: '/projects/buck-power-supply',
    title: 'Multi-Rail Buck Power Supply',
    heading: 'Multi-Rail Buck Power Supply for Texas Instruments',
    date: 'May 2025',
    body: 'Designed a 12V-to-5V, 3.3V and 1.8V buck converter power tree for Texas Instruments as the client in SJSU\'s UNVS 190, using WEBENCH for part selection and PSpice to verify ripple, transients, sequencing and efficiency.',
    tags: ['Power Electronics', 'DC-DC Converters', 'Power Supply Design', 'Circuit Simulation', 'PSpice', 'TI WEBENCH'],
    phoneTags: ['Power Electronics', 'DC-DC Converters', 'PSpice', 'TI WEBENCH'],
  },
  {
    path: '/projects/togobot',
    title: 'To-Go Bot',
    date: 'May 2024',
    body: 'Designed and programmed the navigation system for an autonomous delivery robot built by a team of 17 engineers, achieving 80.67% higher accuracy than similarly priced systems.',
    tags: ['Embedded Systems', 'Raspberry Pi', 'Python', 'Sensor Integration', 'I2C', 'SPI'],
    phoneTags: ['Embedded Systems', 'Raspberry Pi', 'Python', 'Sensor Integration'],
  },
  {
    path: '/projects/newsnetwork',
    title: 'News Network',
    date: 'May 2022',
    body: 'Built a native Java Android news reader that pulls live headlines from NewsAPI using Retrofit 2, Gson, and Picasso, featuring 7 news categories, keyword search, article detail views, and a custom newspaper-styled UI.',
    tags: ['Java', 'Android Development', 'Retrofit 2', 'REST APIs', 'Gson', 'UI/UX Design'],
    phoneTags: ['Java', 'Android Development', 'Retrofit 2', 'REST APIs'],
  },
];

export function WorkCard({ entry }: { entry: WorkEntry }) {
  const { path, title, heading = title, date, body, tags, phoneTags } = entry;
  const isExperience = path.startsWith('/experience/');
  return (
    <Link href={path} className={`${cardClass} ${isExperience ? 'p-4' : 'p-4 sm:p-6'}`}>
      <div className={cardHeader}>
        <h3 className={cardTitle}>{heading}</h3>
        <span className={cardDate}>{date}</span>
      </div>
      {isExperience ? <ul className={cardList}>{body}</ul> : <p className={cardText}>{body}</p>}
      <Tags items={tags} phone={phoneTags} className={isExperience ? 'text-sm sm:text-base pt-3 sm:pt-4' : 'text-sm'} />
    </Link>
  );
}
