// Theme-aware SVG system block diagrams for hardware detail pages. Each diagram renders a
// wide horizontal schematic from `sm` up and a dedicated portrait schematic on phones so labels
// stay crisp and legible without text collisions. All colors use theme CSS variables.

const SANS = 'var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif';
const MONO = 'var(--font-geist-mono), ui-monospace, monospace';

function Block({
  x,
  y,
  w,
  h,
  title,
  sub,
  accent = false,
  dashed = false,
  titleSize = 13.5,
  subSize = 10.5,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  accent?: boolean;
  dashed?: boolean;
  titleSize?: number;
  subSize?: number;
}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        fill={accent ? 'var(--pill-bg)' : 'var(--bg)'}
        stroke={accent ? 'var(--accent)' : 'var(--card-border-hover)'}
        strokeWidth={accent ? 1.5 : 1.25}
        strokeDasharray={dashed ? '5 4' : undefined}
      />
      <text
        x={cx}
        y={sub ? cy - 4 : cy + 4.5}
        textAnchor="middle"
        fill="var(--text-primary)"
        fontFamily={SANS}
        fontSize={titleSize}
        fontWeight={500}
      >
        {title}
      </text>
      {sub && (
        <text
          x={cx}
          y={cy + 13}
          textAnchor="middle"
          fill="var(--text-muted)"
          fontFamily={MONO}
          fontSize={subSize}
        >
          {sub}
        </text>
      )}
    </g>
  );
}

// Small pill tag placed over or beside a wire so labels never collide with strokes.
function WireTag({ x, y, text, accent = false, size = 9.5 }: { x: number; y: number; text: string; accent?: boolean; size?: number }) {
  const w = Math.max(26, text.length * size * 0.674 + 10);
  return (
    <g>
      {/* Solid backing first: dark mode's --card-bg is translucent, so on its own the wire under the tag showed through. */}
      <rect x={x - w / 2} y={y - size * 0.9} width={w} height={size * 1.8} rx={4} fill="var(--bg)" />
      <rect
        x={x - w / 2}
        y={y - size * 0.9}
        width={w}
        height={size * 1.8}
        rx={4}
        fill="var(--card-bg)"
        stroke="var(--card-border)"
        strokeWidth={0.75}
      />
      <text
        x={x}
        y={y + size * 0.37}
        textAnchor="middle"
        fill={accent ? 'var(--accent)' : 'var(--text-muted)'}
        fontFamily={MONO}
        fontSize={size}
      >
        {text}
      </text>
    </g>
  );
}

export function RiscVDiagram() {
  const label =
    'Planned 32-bit RISC-V SoC architecture: RV32I multi-cycle CPU core connected over a Wishbone bus to Block RAM, UART, GPIO, and a 640 by 480 VGA text engine, with planned UVM and SVA verification.';
  return (
    <>
      {/* Desktop horizontal schematic */}
      <svg viewBox="0 0 760 326" className="hidden sm:block w-full h-auto" role="img" aria-label={label}>
        <defs>
          <marker id="rv-d-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--accent)" />
          </marker>
        </defs>

        <rect x={14} y={12} width={732} height={302} rx={12} fill="none" stroke="var(--card-border-hover)" strokeWidth={1.25} strokeDasharray="6 5" />
        <text x={30} y={33} fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          SPARTAN-7 FPGA · ARTY S7-50 (PLANNED ARCHITECTURE)
        </text>

        <rect x={72} y={48} width={616} height={86} rx={10} fill="var(--pill-bg)" stroke="var(--accent)" strokeWidth={1.5} />
        <text x={380} y={70} textAnchor="middle" fill="var(--text-primary)" fontFamily={SANS} fontSize={14} fontWeight={500}>
          RV32I Multi-Cycle CPU Core
        </text>
        <Block x={90} y={84} w={132} h={38} title="ALU" />
        <Block x={238} y={84} w={132} h={38} title="Register File" />
        <Block x={386} y={84} w={138} h={38} title="Imm Generator" />
        <Block x={540} y={84} w={130} h={38} title="FSM Control" />

        <line x1={380} y1={134} x2={380} y2={166} stroke="var(--accent)" strokeWidth={1.75} markerStart="url(#rv-d-arrow)" markerEnd="url(#rv-d-arrow)" />

        <rect x={54} y={168} width={652} height={28} rx={6} fill="var(--pill-bg)" stroke="var(--accent)" strokeWidth={1.25} />
        <text x={380} y={186} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={11.5} fontWeight={500}>
          WISHBONE MEMORY-MAPPED BUS · 32-BIT ADDR / DATA
        </text>

        {[120, 293, 467, 640].map(cx => (
          <line key={cx} x1={cx} y1={196} x2={cx} y2={224} stroke="var(--accent)" strokeWidth={1.5} markerStart="url(#rv-d-arrow)" markerEnd="url(#rv-d-arrow)" />
        ))}

        <Block x={42} y={226} w={156} h={56} title="Block RAM" sub="Instr / Data Mem" />
        <Block x={215} y={226} w={156} h={56} title="UART" sub="Serial I/O" />
        <Block x={389} y={226} w={156} h={56} title="GPIO" sub="Buttons / LEDs" />
        <Block x={562} y={226} w={156} h={56} title="VGA Text Engine" sub="640×480 · 80×30" />

        <text x={380} y={302} textAnchor="middle" fill="var(--text-muted)" fontFamily={MONO} fontSize={10.5}>
          Verification: UVM + SVA  ·  Software: Bare-Metal C (RISC-V GCC)  ·  Pmod VGA Output
        </text>
      </svg>

      {/* Mobile portrait schematic */}
      <svg viewBox="0 0 340 448" className="sm:hidden block w-full h-auto" role="img" aria-label={label}>
        <defs>
          <marker id="rv-m-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--accent)" />
          </marker>
        </defs>

        <rect x={8} y={8} width={324} height={432} rx={12} fill="none" stroke="var(--card-border-hover)" strokeWidth={1.25} strokeDasharray="6 5" />
        <text x={170} y={28} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.06em">
          SPARTAN-7 FPGA · PLANNED ARCHITECTURE
        </text>

        <rect x={22} y={40} width={296} height={134} rx={10} fill="var(--pill-bg)" stroke="var(--accent)" strokeWidth={1.5} />
        <text x={170} y={62} textAnchor="middle" fill="var(--text-primary)" fontFamily={SANS} fontSize={13.5} fontWeight={500}>
          RV32I Multi-Cycle CPU Core
        </text>
        <Block x={34} y={74} w={128} h={38} title="ALU" titleSize={12.5} />
        <Block x={178} y={74} w={128} h={38} title="Register File" titleSize={12.5} />
        <Block x={34} y={122} w={128} h={38} title="Imm Gen" titleSize={12.5} />
        <Block x={178} y={122} w={128} h={38} title="FSM Control" titleSize={12.5} />

        <line x1={170} y1={174} x2={170} y2={200} stroke="var(--accent)" strokeWidth={1.6} markerStart="url(#rv-m-arrow)" markerEnd="url(#rv-m-arrow)" />

        <rect x={22} y={202} width={296} height={28} rx={6} fill="var(--pill-bg)" stroke="var(--accent)" strokeWidth={1.25} />
        <text x={170} y={220} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} fontWeight={500}>
          WISHBONE BUS · 32-BIT
        </text>

        <line x1={94} y1={230} x2={94} y2={256} stroke="var(--accent)" strokeWidth={1.5} markerStart="url(#rv-m-arrow)" markerEnd="url(#rv-m-arrow)" />
        <line x1={246} y1={230} x2={246} y2={256} stroke="var(--accent)" strokeWidth={1.5} markerStart="url(#rv-m-arrow)" markerEnd="url(#rv-m-arrow)" />

        <Block x={22} y={258} w={142} h={56} title="Block RAM" sub="Instr / Data" titleSize={12.5} subSize={10.5} />
        <Block x={176} y={258} w={142} h={56} title="UART" sub="Serial I/O" titleSize={12.5} subSize={10.5} />
        <Block x={22} y={326} w={142} h={56} title="GPIO" sub="Buttons / LEDs" titleSize={12.5} subSize={10.5} />
        <Block x={176} y={326} w={142} h={56} title="VGA Engine" sub="640×480 · 80×30" titleSize={12.5} subSize={10.5} />

        <text x={170} y={406} textAnchor="middle" fill="var(--text-muted)" fontFamily={MONO} fontSize={10.5}>
          UVM + SVA Verification
        </text>
        <text x={170} y={423} textAnchor="middle" fill="var(--text-muted)" fontFamily={MONO} fontSize={10.5}>
          Bare-Metal C (RISC-V GCC) · Pmod VGA
        </text>
      </svg>
    </>
  );
}

export function MagNavDiagram() {
  const label =
    'Autonomous Magnetic Mapping Rover architecture: a custom 24 V battery powers the Hesai 3D LiDAR, Inertial Labs GNSS/INS, and Jetson Orin NX; Luxonis depth cameras and a 5 ft boom-mounted QuSpin OPM also feed the Jetson running ROS 2, linked to Foxglove and the web mission UI. A separate 11.1 V motor battery powers the RoboClaw controller and goBILDA skid-steer drivetrain alongside ESP32 Wi-Fi RC override.';
  return (
    <>
      {/* Desktop horizontal schematic — zero crossing lines: 24 V rail on outer left gutter, 11.1 V rail on outer right gutter */}
      <svg viewBox="0 0 760 404" className="hidden sm:block w-full h-auto" role="img" aria-label={label}>
        <defs>
          <marker id="mn-d-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--accent)" />
          </marker>
          <marker id="mn-d-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--text-muted)" />
          </marker>
        </defs>

        {/* Column headings */}
        <text x={136} y={22} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          SENSOR STACK
        </text>
        <text x={392} y={22} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          COMPUTE &amp; MISSION
        </text>
        <text x={636} y={22} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          DRIVETRAIN
        </text>

        {/* Left: Sensor Stack (x=42..230) */}
        <Block x={42} y={36} w={188} h={52} title="Hesai 3D LiDAR" sub="128-ch · Obstacle Stop" />
        <Block x={42} y={100} w={188} h={52} title="Luxonis Depth Cams" sub="Stereo Vision" />
        <Block x={42} y={164} w={188} h={52} title="Inertial Labs GNSS/INS" sub="Dual-Antenna Heading" />
        <Block x={42} y={228} w={188} h={56} title="QuSpin Quantum OPM" sub="5 ft Boom · 1/r³ EMI" accent />

        {/* Sensor data wires -> Jetson (x=284..496, y=132..224) */}
        <path d="M230 62 H260 V152 H282" fill="none" stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mn-d-arrow-muted)" />
        <path d="M230 126 H252 V168 H282" fill="none" stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mn-d-arrow-muted)" />
        <path d="M230 190 H282" fill="none" stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mn-d-arrow-muted)" />
        <path d="M230 256 H260 V206 H282" fill="none" stroke="var(--accent)" strokeWidth={1.6} markerEnd="url(#mn-d-arrow)" />

        {/* Center: Mission UI <-> Jetson Orin NX */}
        <Block x={284} y={36} w={216} h={54} title="Web Mission UI & Foxglove" sub="Waypoints · Telemetry · E-Stop" />
        <line x1={392} y1={92} x2={392} y2={130} stroke="var(--accent)" strokeWidth={1.5} markerStart="url(#mn-d-arrow)" markerEnd="url(#mn-d-arrow)" />
        <WireTag x={445} y={111} text="Wi-Fi / MCAP" />

        <Block x={284} y={132} w={216} h={92} title="Jetson Orin NX" sub="ROS 2 · Python Nav · Bring-Up" accent />

        {/* Right: ESP32 -> RoboClaw -> goBILDA */}
        <Block x={548} y={36} w={176} h={54} title="ESP32 Wi-Fi RC" sub="Xbox Override" />
        <Block x={548} y={142} w={176} h={56} title="RoboClaw Controller" sub="Closed-Loop Speed" />
        <Block x={548} y={230} w={176} h={54} title="goBILDA Skid-Steer" sub="Chain-Drive Chassis" />

        {/* Jetson -> RoboClaw */}
        <line x1={500} y1={170} x2={546} y2={170} stroke="var(--accent)" strokeWidth={1.6} markerEnd="url(#mn-d-arrow)" />
        <WireTag x={523} y={152} text="cmd" />

        {/* ESP32 -> RoboClaw */}
        <line x1={636} y1={90} x2={636} y2={140} stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mn-d-arrow-muted)" />
        <WireTag x={662} y={115} text="RC" />

        {/* RoboClaw -> goBILDA */}
        <line x1={636} y1={198} x2={636} y2={228} stroke="var(--accent)" strokeWidth={1.6} markerEnd="url(#mn-d-arrow)" />
        <WireTag x={672} y={213} text="11.1 V" accent />

        {/* Bottom power row */}
        <text x={380} y={316} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          DUAL POWER ARCHITECTURE
        </text>
        <Block x={110} y={330} w={260} h={58} title="Custom 24 V Power" sub="2× RC Packs · Fuse Block" dashed />
        <Block x={460} y={330} w={244} h={58} title="11.1 V Motor Battery" sub="Dedicated Drive Pack" dashed />

        {/* 24 V power rail: feeds Jetson (straight up) + outer left rail to LiDAR and GNSS/INS */}
        <path d="M280 330 V294 H392 V226" fill="none" stroke="var(--accent)" strokeWidth={1.4} strokeDasharray="4 3" markerEnd="url(#mn-d-arrow)" />
        <path d="M110 359 H18 V62 H40" fill="none" stroke="var(--accent)" strokeWidth={1.4} strokeDasharray="4 3" markerEnd="url(#mn-d-arrow)" />
        <path d="M18 190 H40" fill="none" stroke="var(--accent)" strokeWidth={1.4} strokeDasharray="4 3" markerEnd="url(#mn-d-arrow)" />
        <WireTag x={336} y={294} text="24 V" accent />
        <WireTag x={58} y={359} text="24 V" accent />

        {/* 11.1 V power rail: outer right gutter straight into RoboClaw */}
        <path d="M704 359 H738 V170 H726" fill="none" stroke="var(--text-muted)" strokeWidth={1.4} strokeDasharray="4 3" markerEnd="url(#mn-d-arrow-muted)" />
        <WireTag x={732} y={302} text="11.1 V" />
      </svg>

      {/* Mobile portrait schematic */}
      <svg viewBox="0 0 340 606" className="sm:hidden block w-full h-auto" role="img" aria-label={label}>
        <defs>
          <marker id="mn-m-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--accent)" />
          </marker>
          <marker id="mn-m-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--text-muted)" />
          </marker>
        </defs>

        {/* Operator UI */}
        <Block x={22} y={10} w={296} h={52} title="Web Mission UI & Foxglove" sub="Waypoints · Telemetry · E-Stop" titleSize={13} subSize={9.8} />
        <line x1={170} y1={62} x2={170} y2={92} stroke="var(--accent)" strokeWidth={1.5} markerStart="url(#mn-m-arrow)" markerEnd="url(#mn-m-arrow)" />
        <WireTag x={232} y={77} text="Wi-Fi / MCAP" size={10.5} />

        {/* Sensor Stack 2x2 */}
        <text x={170} y={106} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          SENSOR STACK
        </text>
        <Block x={18} y={116} w={146} h={52} title="Hesai 3D LiDAR" sub="128-ch · 24 V" titleSize={12.5} subSize={9.5} />
        <Block x={176} y={116} w={146} h={52} title="Luxonis Depth" sub="Stereo Vision" titleSize={12.5} subSize={9.5} />
        <Block x={18} y={178} w={146} h={52} title="Inertial Labs INS" sub="Dual-Ant · 24 V" titleSize={12.5} subSize={9.5} />
        <Block x={176} y={178} w={146} h={52} title="QuSpin OPM" sub="5 ft Boom · EMI" titleSize={12.5} subSize={9.5} accent />

        <line x1={91} y1={230} x2={91} y2={260} stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mn-m-arrow-muted)" />
        <line x1={249} y1={230} x2={249} y2={260} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mn-m-arrow)" />

        {/* Compute */}
        <Block x={22} y={262} w={296} h={64} title="Jetson Orin NX" sub="ROS 2 · Python Nav · Bring-Up" titleSize={13.5} subSize={10.5} accent />

        <line x1={170} y1={326} x2={170} y2={356} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mn-m-arrow)" />
        <WireTag x={205} y={341} text="cmd" size={10.5} />

        {/* Drivetrain */}
        <text x={170} y={370} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          DRIVETRAIN
        </text>
        <Block x={18} y={380} w={142} h={52} title="ESP32 Wi-Fi RC" sub="Xbox Override" titleSize={12} subSize={9.5} />
        <Block x={180} y={380} w={142} h={52} title="RoboClaw Ctrl" sub="Closed-Loop" titleSize={12} subSize={9.5} />
        <line x1={160} y1={406} x2={178} y2={406} stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mn-m-arrow-muted)" />

        <line x1={251} y1={432} x2={251} y2={458} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mn-m-arrow)" />
        <WireTag x={286} y={445} text="11.1 V" accent size={10.5} />
        <Block x={22} y={460} w={296} h={48} title="goBILDA Skid-Steer" sub="Chain-Drive Chassis" titleSize={12.5} subSize={9.8} />

        {/* Power row */}
        <text x={170} y={530} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          DUAL POWER
        </text>
        <Block x={18} y={540} w={148} h={56} title="Custom 24 V" sub="Jetson · LiDAR · INS" titleSize={12} subSize={8.8} dashed />
        <Block x={174} y={540} w={148} h={56} title="11.1 V Battery" sub="RoboClaw · Motors" titleSize={12} subSize={8.8} dashed />
      </svg>
    </>
  );
}

export function RetroMp3Diagram() {
  const label =
    'RetroMP3 hardware architecture: ESP32 microcontroller reading MP3 files from SPI microSD and buttons, driving an SSD1306 OLED menu over I2C, and outputting audio via Bluetooth TX or a VS1053B decoder and I2S DAC/amp on a custom KiCad breakout PCB.';
  return (
    <>
      {/* Desktop horizontal schematic */}
      <svg viewBox="0 0 760 300" className="hidden sm:block w-full h-auto" role="img" aria-label={label}>
        <defs>
          <marker id="mp3-d-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--accent)" />
          </marker>
          <marker id="mp3-d-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--text-muted)" />
          </marker>
        </defs>

        <rect x={14} y={12} width={732} height={276} rx={12} fill="none" stroke="var(--card-border-hover)" strokeWidth={1.25} strokeDasharray="6 5" />
        <text x={30} y={33} fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.08em">
          RETROMP3 HARDWARE · KICAD BREAKOUT PCB (SINGLE-PCB INTEGRATION IN PROGRESS)
        </text>

        {/* Left inputs */}
        <Block x={32} y={62} w={172} h={58} title="microSD Storage" sub="MP3 File System" />
        <Block x={32} y={190} w={172} h={58} title="Playback Controls" sub="Menu Buttons" />

        {/* Center */}
        <Block x={282} y={54} w={188} h={56} title="SSD1306 OLED" sub="Menu GUI · 128×64" />
        <Block x={282} y={162} w={188} h={86} title="ESP32 MCU" sub="Arduino C → ESP-IDF" accent />

        {/* Right outputs */}
        <Block x={552} y={54} w={176} h={56} title="Bluetooth Audio TX" sub="Wireless Headphones" />
        <Block x={552} y={140} w={176} h={52} title="VS1053B Decoder" sub="Hardware MP3 Codec" />
        <Block x={552} y={220} w={176} h={52} title="I2S DAC / Amp" sub="Wired Audio Output" />

        {/* microSD <-> ESP32 (SPI) */}
        <path d="M204 91 H242 V186 H280" fill="none" stroke="var(--text-muted)" strokeWidth={1.4} markerStart="url(#mp3-d-arrow-muted)" markerEnd="url(#mp3-d-arrow-muted)" />
        <WireTag x={242} y={136} text="SPI" />

        {/* Controls -> ESP32 (GPIO) */}
        <line x1={204} y1={219} x2={280} y2={219} stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mp3-d-arrow-muted)" />
        <WireTag x={242} y={240} text="GPIO" />

        {/* ESP32 -> OLED (I2C) */}
        <line x1={376} y1={162} x2={376} y2={112} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mp3-d-arrow)" />
        <WireTag x={408} y={137} text="I2C" accent />

        {/* ESP32 -> Bluetooth TX */}
        <path d="M470 182 H494 V82 H550" fill="none" stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mp3-d-arrow)" />
        <WireTag x={522} y={82} text="BT" accent />

        {/* ESP32 -> VS1053B (SPI) */}
        <path d="M470 204 H502 V166 H550" fill="none" stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mp3-d-arrow)" />
        <WireTag x={524} y={166} text="SPI" accent />

        {/* ESP32 -> I2S DAC/Amp & VS1053B -> DAC */}
        <path d="M470 228 H502 V246 H550" fill="none" stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mp3-d-arrow-muted)" />
        <WireTag x={524} y={246} text="I2S" />
        <line x1={640} y1={192} x2={640} y2={218} stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mp3-d-arrow-muted)" />
      </svg>

      {/* Mobile portrait schematic */}
      <svg viewBox="0 0 340 468" className="sm:hidden block w-full h-auto" role="img" aria-label={label}>
        <defs>
          <marker id="mp3-m-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--accent)" />
          </marker>
          <marker id="mp3-m-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 1.5 L8.5 5 L0 8.5 z" fill="var(--text-muted)" />
          </marker>
        </defs>

        <rect x={8} y={8} width={324} height={452} rx={12} fill="none" stroke="var(--card-border-hover)" strokeWidth={1.25} strokeDasharray="6 5" />
        <text x={170} y={28} textAnchor="middle" fill="var(--accent)" fontFamily={MONO} fontSize={10.5} letterSpacing="0.06em">
          KICAD BREAKOUT PCB · HARDWARE
        </text>

        {/* Top inputs */}
        <Block x={20} y={40} w={144} h={54} title="microSD" sub="MP3 Files · SPI" titleSize={12.5} subSize={9.5} />
        <Block x={176} y={40} w={144} h={54} title="Controls" sub="Buttons · GPIO" titleSize={12.5} subSize={9.5} />

        <line x1={92} y1={94} x2={92} y2={124} stroke="var(--text-muted)" strokeWidth={1.4} markerStart="url(#mp3-m-arrow-muted)" markerEnd="url(#mp3-m-arrow-muted)" />
        <line x1={248} y1={94} x2={248} y2={124} stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mp3-m-arrow-muted)" />

        {/* Center MCU */}
        <Block x={22} y={126} w={296} h={62} title="ESP32 MCU" sub="Arduino C → ESP-IDF" titleSize={13.5} subSize={10.5} accent />

        {/* Three clean non-crossing branches down from ESP32 */}
        <line x1={82} y1={188} x2={82} y2={220} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mp3-m-arrow)" />
        <WireTag x={52} y={204} text="I2C" accent size={10.5} />

        <line x1={258} y1={188} x2={258} y2={220} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mp3-m-arrow)" />
        <WireTag x={286} y={204} text="BT" accent size={10.5} />

        {/* Center SPI line straight down between OLED and BT to VS1053B */}
        <line x1={170} y1={188} x2={170} y2={302} stroke="var(--accent)" strokeWidth={1.5} markerEnd="url(#mp3-m-arrow)" />
        <WireTag x={170} y={204} text="SPI" accent size={10.5} />

        <Block x={20} y={222} w={132} h={56} title="SSD1306 OLED" sub="Menu · 128×64" titleSize={12} subSize={9.2} />
        <Block x={188} y={222} w={132} h={56} title="Bluetooth TX" sub="Wireless Audio" titleSize={12} subSize={9.2} />

        <Block x={52} y={304} w={236} h={54} title="VS1053B Decoder" sub="Hardware MP3 Codec" titleSize={12.5} subSize={9.5} />

        <line x1={170} y1={358} x2={170} y2={390} stroke="var(--text-muted)" strokeWidth={1.4} markerEnd="url(#mp3-m-arrow-muted)" />
        <WireTag x={204} y={374} text="I2S" size={10.5} />

        <Block x={52} y={392} w={236} h={52} title="I2S DAC / Amp" sub="Wired Audio Output" titleSize={12.5} subSize={9.5} />
      </svg>
    </>
  );
}
