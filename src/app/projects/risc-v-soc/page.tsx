import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'RISC-V SoC',
  description:
    'A 32-bit RISC-V SoC on a Spartan-7 FPGA: a custom multi-cycle core with Block RAM, UART, GPIO and VGA text, verified with UVM.',
};

export default function RiscVSoC() {
  return (
    <DetailPage
      path="/projects/risc-v-soc"
      title="RISC-V SoC"
      summary="A 32-bit RISC-V (RV32I) system-on-chip on a Spartan-7 FPGA, with a custom multi-cycle CPU core, Block RAM, UART, GPIO, and a VGA text display, verified with UVM testbenches. This project is ongoing."
      highlights={[
        { value: '32-bit', label: 'RV32I CPU architecture' },
        { value: '640×480', label: 'VGA display output' },
        { value: '80×30', label: 'character text mode' },
      ]}
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'SoC Architecture',
              text: 'Designing a 32-bit RISC-V (RV32I) SoC with BRAM, UART, GPIO, and VGA on a Spartan-7 FPGA (Arty S7-50)',
            },
            {
              title: 'Multi-Cycle CPU Core',
              text: 'Building a multi-cycle RV32I core with an ALU, register file, immediate generator, and FSM control unit',
            },
            {
              title: 'Wishbone System Bus',
              text: 'Developing a Wishbone memory-mapped bus that connects the core to memory and peripherals',
            },
            {
              title: 'VGA Text Engine',
              text: 'Developing a 640×480 VGA text-mode display engine (80×30 characters) driven through a Pmod VGA',
            },
            {
              title: 'UVM & SVA Verification',
              text: 'Building UVM testbenches with constrained-random tests, functional coverage, scoreboards, and SystemVerilog Assertions (SVA)',
            },
            {
              title: 'Bare-Metal C & Timing',
              text: 'Targeting bare-metal C programs via the RISC-V GCC toolchain, with timing closure in Vivado',
            },
          ],
        },
      ]}
      technologies={['SystemVerilog', 'RTL Design', 'UVM', 'SVA', 'Design Verification', 'Functional Coverage', 'RISC-V', 'RV32I', 'Wishbone', 'FPGA Development', 'Vivado', 'Timing Closure', 'C']}
      back={{ href: '/#projects', label: 'Back to projects' }}
    />
  );
}
