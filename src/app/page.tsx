import Image from 'next/image';
import Link from 'next/link';
import { FilterItem, FilterStatus, SkillFilterBar, SkillFilterProvider } from './components/SkillFilter';
import PcbBackground from './components/PcbBackground';
import TypingText from './components/TypingText';

const professions = ['an Electrical Engineering Student.', 'an Embedded & Hardware Builder.', 'a Robotics Engineer.', 'a Photographer.'];

const headingGradient = 'hover-underline inline-block bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent';
// Keeps the hero's name and tagline clear of the headshot pinned at the right (from 500px up).
const heroTextPad = 'min-[500px]:pr-52 lg:pr-64';
const heroNameSize = 'text-4xl min-[380px]:text-[length:max(2.25rem,calc((100vw_-_239px)/4.45))] min-[380px]:leading-[1.1] min-[500px]:text-5xl md:text-6xl';
const sectionClass = 'mb-12 hover:translate-y-[-5px] transition-transform scroll-mt-24';
const cardClass = 'group rounded-lg w-full block';
const cardHeader = 'flex flex-col gap-1 sm:flex-row sm:justify-between sm:items-start sm:gap-4 mb-2';
const cardTitle = 'text-xl group-hover:text-accent transition-colors';
const cardDate = 'text-muted group-hover:text-body transition-colors sm:shrink-0 sm:whitespace-nowrap';
const cardList = 'list-disc pl-5 space-y-4 text-base text-body group-hover:text-body-hover transition-colors';
const cardText = 'text-body group-hover:text-body-hover mb-2 transition-colors';
const tagRow = 'flex flex-wrap gap-y-1 text-muted group-hover:text-body transition-colors';
const tag = 'hover:text-accent transition-colors';

const contactIconClass = 'w-[18px] h-[18px] shrink-0';

const contactLinks = [
  {
    label: 'Email',
    handle: 'spandankottakota@gmail.com',
    href: 'mailto:spandankottakota@gmail.com',
    external: false,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={contactIconClass} aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
  {
    label: 'LinkedIn',
    handle: '/in/spandankottakota',
    href: 'https://linkedin.com/in/spandankottakota',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className={contactIconClass} aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    ),
  },
  {
    label: 'GitHub',
    handle: '/TrueDefault',
    href: 'https://github.com/TrueDefault',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className={contactIconClass} aria-hidden="true">
        <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
      </svg>
    ),
  },
  {
    label: 'Instagram',
    handle: '@spandankottakota',
    href: 'https://www.instagram.com/spandankottakota/',
    external: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={contactIconClass} aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
];

// Every tag starts with its bullet and the row is shifted left by one bullet's width
// (ml-3 + w-2 + gap-3 = 2rem) inside a clipped box, so a bullet that wraps to the start of a
// line is hidden instead of dangling there.
function Tags({ items, className = 'text-base pt-4' }: { items: string[]; className?: string }) {
  return (
    <div className={`overflow-hidden ${className}`}>
      <div className={`${tagRow} -ml-8`}>
        {items.map(item => (
          <span key={item} className="ml-3 flex gap-3">
            <span className="w-2 text-center" aria-hidden="true">•</span>
            <span className={tag}>{item}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="relative min-h-screen p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      {/* Copper traces behind the hero, About and Skills, fading out before Experience; the
          component sets its height. The content wrapper is `relative` so it paints above it. */}
      <PcbBackground className="absolute inset-x-0 top-0 w-full h-[40rem] [mask-image:linear-gradient(to_bottom,black_calc(100%-220px),transparent)]" />
      <div className="relative max-w-4xl mx-auto">

        {/* Hero Section */}
        {/* Narrow phones (< 380px) stack everything centered: a 112px headshot, then the name (one
            line where it fits, else two), then the tagline.
            Phones (380-499px): a grid with the name always on two lines and the headshot beside it,
            together spanning the full width and the name centered vertically on the photo. The photo
            fills the free width up to 155px (its size at 500px); past that the name grows instead:
            its widest line ("Kottakota") is about 4.3x the font size, so the font is the width left
            after the padding (64px), gap (20px) and photo (155px), / 4.45, but at least 2.25rem.
            From 500px up the headshot is pinned at the right of the name's wrapper, and the padding
            on the wrapper and tagline keeps text clear of it. Its height follows the name only (so
            the typing tagline wrapping can't resize it): the name, plus the 0.15em the name's glyph
            box rises above its line box (the top offset), plus mb-6, plus one tagline line.
            It never drops below its two-line-name size (155px under md, 11rem from md), so with the
            name on one line it overhangs toward the About heading instead of shrinking. */}
        <section className="text-center min-[380px]:text-left min-[380px]:grid grid-cols-[minmax(0,155px)_auto] justify-between items-center gap-x-5 gap-y-6 min-[500px]:block mb-12 hover:translate-y-[-5px] transition-transform text-primary">
          <div className={`contents min-[500px]:block min-[500px]:relative min-[500px]:mb-6 ${heroTextPad}`}>
            <Image
              src="/headshot.jpg"
              alt="Spandan Kottakota"
              width={2088}
              height={2088}
              priority
              data-pcb-keepout
              unoptimized // the owner wants the full-resolution crop served as-is on every screen
              className="block mx-auto mb-6 w-28 h-28 min-[380px]:mx-0 min-[380px]:mb-0 min-[380px]:w-full min-[380px]:h-auto min-[500px]:absolute min-[500px]:right-0 lg:right-16 min-[500px]:-top-[7px] md:-top-[9px] min-[500px]:h-[max(155px,calc(100%_+_59px))] md:h-[max(11rem,calc(100%_+_61px))] min-[500px]:w-auto aspect-square rounded-full object-cover border border-[var(--card-border)] shadow-[var(--card-shadow)]"
            />
            <h1 data-pcb-keepout className={`${heroNameSize} font-light justify-self-start ${headingGradient}`}>Spandan <br className="hidden min-[380px]:inline min-[500px]:hidden" />Kottakota</h1>
          </div>
          <div data-pcb-keepout="box" className={`col-span-2 mt-6 min-[380px]:mt-0 text-lg md:text-xl text-secondary hover:text-accent transition-colors ${heroTextPad}`}>
            <p className="text-balance">
              I&apos;m <TypingText phrases={professions} />
            </p>
          </div>
        </section>

        {/* About Section */}
        <section id="about" data-pcb-keepout className={sectionClass}>
          <h2 className={`text-2xl font-light mb-6 ${headingGradient}`}>About</h2>
          <p className="text-body hover:text-body-hover leading-relaxed transition-colors">
            I&apos;m an Electrical Engineering student at University of California, San Diego (Class of 2027).
            My expertise spans embedded systems, digital design with Verilog on FPGAs and ASICs, PCB design in KiCad,
            and programming in C, C++, and Python.
            I&apos;m passionate about innovative problem-solving and applying engineering principles to real-world challenges.
          </p>
        </section>

        <SkillFilterProvider>
        {/* Skills Section: filters both Experience and Projects */}
        <section id="skills" data-pcb-keepout className={sectionClass}>
          <h2 className={`text-2xl font-light mb-6 ${headingGradient}`}>Skills</h2>
          <SkillFilterBar />
        </section>

        {/* Experience Section */}
        <section id="experience" className={sectionClass}>
          <h2 className={`text-2xl font-light mb-6 ${headingGradient}`}>
            Experience
          </h2>
          <FilterStatus section="experience" noun="roles" />

          <div className="space-y-12">
            {/* General Atomics */}
            <FilterItem path="/experience/general-atomics">
              <Link href="/experience/general-atomics" className={`${cardClass} p-4`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>
                    Engineering Team Lead - Sponsored Capstone, General Atomics
                  </h3>
                  <span className={cardDate}>
                    Sep 2026 - Present
                  </span>
                </div>
                <ul className={cardList}>
                  <li>
                    Led a 3-person team that designed, built, and field-tested an <strong>autonomous rover</strong> mapping magnetic fields with a QuSpin quantum <strong>OPM</strong> on a 5 ft boom.
                  </li>
                  <li>
                    Integrated the <strong>ROS 2</strong> sensor stack on a <strong>Jetson Orin NX</strong> (Hesai 128-channel <strong>3D LiDAR</strong>, Luxonis depth cameras, dual-antenna <strong>GNSS/INS</strong>, OPM) with Foxglove dashboards, MCAP logging, and a one-command Bash bring-up tool.
                  </li>
                  <li>
                    Built the <strong>Python</strong> autonomous navigation stack (look-ahead GPS waypoint follower and tilt-corrected LiDAR obstacle stop), ESP32 Wi-Fi RC driving, and a browser mission interface with live telemetry and E-stop.
                  </li>
                  <li>
                    Field-tested a 29.7 m autonomous path with live obstacle stop/resume, produced a georeferenced <strong>magnetic anomaly map</strong> over satellite imagery, and built a custom <strong>24 V</strong> power system and chain-drive chassis.
                  </li>
                </ul>
                <Tags items={['Robotics', 'ROS 2', 'Python', 'Jetson Orin NX', 'LiDAR', 'GNSS/INS']} />
              </Link>
            </FilterItem>

            {/* EE Research */}
            <FilterItem path="/experience/ee-research">
              <Link href="/experience/ee-research" className={`${cardClass} p-4`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>
                    Undergraduate Researcher - Electrical Engineering Department, San Jose State University
                  </h3>
                  <span className={cardDate}>
                    Jan 2025 - June 2025
                  </span>
                </div>
                <ul className={cardList}>
                  <li>
                    Designed <strong>Verilog</strong>-based RTL circuit to compute Lorenz Attractor equations and visualize output via <strong>VGA</strong>.
                  </li>
                  <li>
                    Deployed the design on an Arty-S7 <strong>FPGA</strong> board for real-time testing and validation.
                  </li>
                  <li>
                    Collaborated with Dr. David Parent to integrate current integrator logic with stochastic multiplier
                    logic developed in prior research project to create more efficient <strong>Quadratic Integrate-and-Fire (QIF)
                    neuron</strong> model.
                  </li>
                </ul>
                <Tags items={['Verilog', 'RTL Design', 'FPGA Development', 'ASIC Design', 'Digital Design']} />
              </Link>
            </FilterItem>

            {/* Project Engineering Success */}
            <FilterItem path="/experience/project-engineering-success">
              <Link href="/experience/project-engineering-success" className={`${cardClass} p-4`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>
                    Undergraduate Researcher - Project Engineering Success, San Jose State University
                  </h3>
                  <span className={cardDate}>
                    Sep 2023 - Dec 2024
                  </span>
                </div>
                <ul className={cardList}>
                  <li>
                    Created a program with Dr. David Parent to introduce <strong>ASIC</strong> design to prospective
                    students with minimal experience.
                  </li>
                  <li>
                    Designed a 4-bit Stochastic Multiplier with <strong>Wokwi</strong> and <strong>Verilog</strong> and fabricated the schematic with TinyTapeout.
                  </li>
                  <li>
                    Verified the ASIC design using a <strong>Mixed-Signal Oscilloscope</strong>, ensuring expected I/O logic and timing behavior.
                  </li>
                  <li>
                    Achieved a design <strong>3.25 times</strong> as efficient as typical 4-bit multipliers (<strong>225% improvement</strong>) in terms of gate count.
                  </li>
                </ul>
                <Tags items={['Verilog', 'ASIC Design', 'Tapeout', 'Silicon Validation', 'Digital Design']} />
              </Link>
            </FilterItem>

            {/* CallHealth */}
            <FilterItem path="/experience/callhealth">
              <Link href="/experience/callhealth" className={`${cardClass} p-4`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>
                    Programming Intern - CallHealth, Hyderabad, India
                  </h3>
                  <span className={cardDate}>
                    June 2022 - Aug 2022
                  </span>
                </div>
                <ul className={cardList}>
                  <li>
                    Created an application with a team of 3 developers to automate medical-record ingestion from labs,
                    achieving a <strong>93.33% reduction</strong> in time and a <strong>90% reduction</strong> in human labor.
                  </li>
                  <li>
                    Learned and applied <strong>APIs</strong> (Application Programming Interface) and <strong>OCR</strong> (Optical Character Recognition).
                  </li>
                  <li>
                    Used <strong>Python</strong>, <strong>Tesseract</strong>, and <strong>Google Vision</strong>.
                  </li>
                </ul>
                <Tags items={['Python', 'REST APIs', 'OCR', 'Process Automation']} />
              </Link>
            </FilterItem>

            {/* Spartan Racing */}
            <FilterItem path="/experience/spartan-racing">
              <Link href="/experience/spartan-racing" className={`${cardClass} p-4`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>
                    Designer/Builder on Electrical Team - Spartan Racing Formula SAE
                  </h3>
                  <span className={cardDate}>
                    Sep 2023 - May 2024
                  </span>
                </div>
                <ul className={cardList}>
                  <li>
                    Designed and selected the components (display, connectors, buttons, chipset, PCB, etc.) for the dashboard breakout board
                  </li>
                  <li>
                    <strong>Soldered</strong> components onto PCB and tested the board to ensure functionality
                  </li>
                  <li>
                    Built a housing and attached dashboard breakout board to rest of the electrical systems
                  </li>
                </ul>
                <Tags items={['PCB Design', 'Component Selection', 'Soldering', 'Hardware Testing']} />
              </Link>
            </FilterItem>
          </div>
        </section>


        {/* Projects Section */}
        <section id="projects" className={sectionClass}>
          <h2 className={`text-2xl font-light mb-6 ${headingGradient}`}>Projects</h2>
          <FilterStatus section="projects" noun="projects" />
          <div className="grid grid-cols-1 gap-8">
            <FilterItem path="/projects/retromp3">
              <Link href="/projects/retromp3" className={`${cardClass} p-6`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>RetroMP3</h3>
                  <span className={cardDate}>Ongoing</span>
                </div>
                <p className={cardText}>Built an ESP32 MP3 player with Bluetooth audio output, a VS1053B decoder, I2S DAC/amp, microSD storage, and an OLED menu, plus a custom breakout PCB designed in KiCad.</p>
                <Tags items={['Embedded Systems', 'ESP32', 'Firmware Development', 'C++', 'PCB Design', 'KiCad']} className="text-sm" />
              </Link>
            </FilterItem>

            <FilterItem path="/projects/risc-v-soc">
              <Link href="/projects/risc-v-soc" className={`${cardClass} p-6`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>RISC-V SoC</h3>
                  <span className={cardDate}>Ongoing</span>
                </div>
                <p className={cardText}>Designing a 32-bit RISC-V (RV32I) SoC on a Spartan-7 FPGA with a multi-cycle core, Wishbone bus, UART, GPIO, and a VGA text display, verified with UVM testbenches and SystemVerilog Assertions.</p>
                <Tags items={['SystemVerilog', 'RTL Design', 'UVM', 'Design Verification', 'RISC-V', 'FPGA Development']} className="text-sm" />
              </Link>
            </FilterItem>

            <FilterItem path="/projects/room-aware-music-controller">
              <Link href="/projects/room-aware-music-controller" className={`${cardClass} p-6`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>Room-Aware Music Controller</h3>
                  <span className={cardDate}>Dec 2026</span>
                </div>
                <p className={cardText}>Built an always-listening TinyML music controller on a XIAO ESP32-S3 Sense that classifies 1-second audio windows on-device to pause Spotify on a knock or duck Windows volume on a spoken name.</p>
                <Tags items={['Embedded Systems', 'Firmware Development', 'TinyML', 'ESP32', 'Digital Signal Processing', 'Python']} className="text-sm" />
              </Link>
            </FilterItem>

            <FilterItem path="/projects/airamp">
              <Link href="/projects/airamp" className={`${cardClass} p-6`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>AirAmp</h3>
                  <span className={cardDate}>Aug 2025</span>
                </div>
                <p className={cardText}>Designed and built an LM386-based speaker amplifier, added an ESP32 for Bluetooth audio, and packaged it with a KiCad PCB and 3D-printed enclosure.</p>
                <Tags items={['Analog Circuit Design', 'ESP32', 'PCB Design', 'KiCad', '3D Printing']} className="text-sm" />
              </Link>
            </FilterItem>

            <FilterItem path="/projects/buck-power-supply">
              <Link href="/projects/buck-power-supply" className={`${cardClass} p-6`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>Multi-Rail Buck Power Supply for Texas Instruments</h3>
                  <span className={cardDate}>May 2025</span>
                </div>
                <p className={cardText}>Designed a 12V-to-5V, 3.3V and 1.8V buck converter power tree for Texas Instruments as the client in SJSU&apos;s UNVS 190, using WEBENCH for part selection and PSpice to verify ripple, transients, sequencing and efficiency.</p>
                <Tags items={['Power Electronics', 'DC-DC Converters', 'Power Supply Design', 'Circuit Simulation', 'PSpice', 'TI WEBENCH']} className="text-sm" />
              </Link>
            </FilterItem>

            <FilterItem path="/projects/togobot">
              <Link href="/projects/togobot" className={`${cardClass} p-6`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>To-Go Bot</h3>
                  <span className={cardDate}>May 2024</span>
                </div>
                <p className={cardText}>Designed and programmed the navigation system for an autonomous delivery robot built by a team of 17 engineers, achieving 80.67% higher accuracy than similarly priced systems.</p>
                <Tags items={['Embedded Systems', 'Raspberry Pi', 'Python', 'Sensor Integration', 'I2C', 'SPI']} className="text-sm" />
              </Link>
            </FilterItem>

            <FilterItem path="/projects/newsnetwork">
              <Link href="/projects/newsnetwork" className={`${cardClass} p-6`}>
                <div className={cardHeader}>
                  <h3 className={cardTitle}>News Network</h3>
                  <span className={cardDate}>May 2022</span>
                </div>
                <p className={cardText}>Built a native Java Android news reader that pulls live headlines from NewsAPI using Retrofit 2, Gson, and Picasso, featuring 7 news categories, keyword search, article detail views, and a custom newspaper-styled UI.</p>
                <Tags items={['Java', 'Android Development', 'Retrofit 2', 'REST APIs', 'Gson', 'UI/UX Design']} className="text-sm" />
              </Link>
            </FilterItem>
          </div>
        </section>
        </SkillFilterProvider>

        {/* Contact Section */}
        <section id="contact" className="hover:translate-y-[-5px] transition-transform scroll-mt-24">
          <h2 className={`text-2xl font-light mb-6 ${headingGradient}`}>Contact</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {contactLinks.map(item => (
              <a
                key={item.label}
                href={item.href}
                {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className={`${cardClass} p-5`}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-pill text-pill-text group-hover:bg-accent group-hover:text-[var(--bg)] flex items-center justify-center shrink-0 transition-colors">
                      {item.icon}
                    </span>
                    <span className="text-sm text-muted group-hover:text-body transition-colors">
                      {item.label}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-muted group-hover:text-accent group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 transition-all"
                  >
                    →
                  </span>
                </div>
                <p className="text-base md:text-lg text-primary group-hover:text-accent transition-colors break-all sm:break-normal">
                  {item.handle}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
