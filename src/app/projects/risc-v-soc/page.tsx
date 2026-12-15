import type { Metadata } from 'next';
import { RiscVDiagram } from '../../components/ArchitectureDiagrams';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'RISC-V SoC',
  description:
    'An in-progress 32-bit RISC-V SoC on a Spartan-7 FPGA: a planned multi-cycle core with Block RAM, UART, GPIO and VGA text.',
};

export default function RiscVSoC() {
  return (
    <DetailPage
      path="/projects/risc-v-soc"
      title="RISC-V SoC"
      summary="A 32-bit RISC-V (RV32I) system-on-chip for a Spartan-7 FPGA, early in development. The planned design has a custom multi-cycle CPU core, Block RAM, UART, GPIO, and a VGA text display, with verification planned using UVM testbenches and SystemVerilog Assertions."
      highlights={[
        { value: '32-bit', label: 'RV32I CPU architecture' },
        { value: '640×480', label: 'planned VGA output' },
        { value: '80×30', label: 'planned text mode' },
      ]}
      sections={[
        {
          heading: 'Planned Design',
          variant: 'upcoming',
          items: [
            {
              title: 'SoC Architecture',
              text: 'A 32-bit RISC-V (RV32I) SoC with BRAM, UART, GPIO, and VGA, targeting a Spartan-7 FPGA (Arty S7-50)',
            },
            {
              title: 'Multi-Cycle CPU Core',
              text: 'A multi-cycle RV32I core with an ALU, register file, immediate generator, and FSM control unit',
            },
            {
              title: 'Wishbone System Bus',
              text: 'A Wishbone memory-mapped bus connecting the core to memory and peripherals',
            },
            {
              title: 'VGA Text Engine',
              text: 'A 640×480 VGA text-mode display engine (80×30 characters) driven through a Pmod VGA',
            },
            {
              title: 'UVM & SVA Verification',
              text: 'Verification planned with UVM testbenches (constrained-random tests, functional coverage, scoreboards) and SystemVerilog Assertions (SVA)',
            },
            {
              title: 'Bare-Metal C',
              text: 'Planned support for running bare-metal C programs compiled with the RISC-V GCC toolchain',
            },
          ],
        },
      ]}
      diagram={{
        heading: 'System Architecture',
        caption: 'Planned RV32I SoC block diagram targeting the Arty S7-50 Spartan-7 FPGA.',
        content: <RiscVDiagram />,
      }}
      technologies={['SystemVerilog', 'RTL Design', 'UVM', 'SVA', 'Design Verification', 'RISC-V', 'RV32I', 'Wishbone', 'FPGA Development', 'Vivado', 'C']}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
