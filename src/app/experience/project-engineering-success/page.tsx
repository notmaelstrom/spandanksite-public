import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: '4-Bit Stochastic Multiplier ASIC',
  description:
    'A 4-bit stochastic multiplier ASIC designed in Wokwi and Verilog and fabricated through TinyTapeout.',
};

export default function EngrSuccess() {
  return (
    <DetailPage
      path="/experience/project-engineering-success"
      title="4-Bit Stochastic Multiplier ASIC"
      summary="A compact 4-bit stochastic multiplier ASIC designed in Wokwi and Verilog and fabricated on SkyWater 130 nm silicon through Tiny Tapeout 6 (#173). It converts binary inputs into pseudo-random bitstreams (PRBS) so multiplication reduces to a single AND gate, cutting gate count by 3.25×."
      links={[
        { label: 'Tiny Tapeout 6 (#173)', href: 'https://tinytapeout.com/chips/tt06/tt_um_wokwi_394898807123828737' },
        {
          label: '3D Silicon Viewer',
          href: 'https://gds-viewer.tinytapeout.com/?model=https%3A%2F%2Fshuttle-assets.tinytapeout.com%2Ftt06%2Ftt_um_wokwi_394898807123828737%2Ftt_um_wokwi_394898807123828737.oas&pdk=sky130A',
        },
        { label: 'Wokwi Schematic', href: 'https://wokwi.com/projects/394898807123828737' },
        { label: 'GitHub Repo', href: 'https://github.com/davidparent/tt06-wokwi-stochastic-multiplier-spandan-davidparent' },
      ]}
      highlights={[
        { value: '3.25×', label: 'fewer gates than conventional' },
        { value: '130 nm', label: 'Sky130 silicon (TT06 #173)' },
        { value: '63', label: 'synthesized standard cells' },
        { value: '554 µm²', label: 'active cell area (1×1 tile)' },
      ]}
      sections={[
        {
          heading: 'Key Achievements',
          items: [
            {
              title: 'Architecture & Tapeout',
              text: 'Designed a 4-bit stochastic multiplier in Verilog and Wokwi — converting two 4-bit binary inputs into PRBS stochastic bitstreams multiplied by a single AND gate, with an input Schmitt-trigger stochastic resonator — and taped it out on Tiny Tapeout 6 (#173)',
            },
            {
              title: 'Sky130 Synthesis & Area',
              text: 'Synthesized to 63 SkyWater 130 nm standard cells occupying 554.3 µm² inside a 1×1 tile (167 × 108 µm), reducing gate count by 3.25× compared with a conventional 4-bit multiplier',
            },
            {
              title: 'Silicon Testing & Failure Analysis',
              text: 'Tested the fabricated chip on a mixed-signal oscilloscope: 2-bit multiplication worked on silicon, and I traced the 4-bit failures to a flaw in the conversion logic, which shaped how I approach verification before tapeout',
            },
            {
              title: 'ASIC Outreach Program',
              text: 'Helped Dr. Parent build a program that introduces ASIC design to students with minimal hardware experience',
            },
          ],
        },
      ]}
      gallery={[
        {
          heading: 'From Schematic to Silicon',
          items: [
            {
              src: '/experience/project-engineering-success/wokwi-schematic.png',
              alt: 'Wokwi gate-level schematic of the stochastic multiplier: input switches, a flip-flop pseudo-random generator with XOR feedback, two rows of comparator gates and flip-flops, and a final AND gate',
              caption: 'The gate-level design in Wokwi: a pseudo-random generator (top) feeds two comparator chains that turn each 4-bit input into a bitstream (y1, y2), and a single AND gate (far right) multiplies them',
              wide: true,
            },
            {
              src: '/experience/project-engineering-success/gds-tile-filled.png',
              alt: 'The 1×1 Sky130 tile in the 3D silicon viewer, covered in rows of filler and decap cells',
              caption: 'The finished 167 × 108 µm tile in Tiny Tapeout’s 3D viewer, with filler and decap cells covering the unused area',
            },
            {
              src: '/experience/project-engineering-success/gds-cells.png',
              alt: 'The same tile in the 3D silicon viewer with filler cells hidden, showing the logic packed into the top rows',
              caption: 'The same tile with filler cells hidden: the whole design fits in the top few rows',
            },
          ],
        },
        {
          heading: 'Silicon Testing',
          items: [
            {
              src: '/experience/project-engineering-success/commander-inputs.jpg',
              alt: 'Tiny Tapeout Commander in a browser, setting the ui_in input bits and clocking the TT06 chip at 5 Hz',
              caption: 'Driving the chip from Tiny Tapeout Commander: setting the 8 input bits and clocking the TT06 demo board at 5 Hz',
            },
            {
              src: '/experience/project-engineering-success/test-bench.jpg',
              alt: 'Tiny Tapeout demo board wired with jumper cables to an Analog Devices ADALM2000, with an oscilloscope probe nearby',
              caption: 'The test bench: the Tiny Tapeout demo board (left) wired to an ADALM2000, with a scope probe on the board',
            },
            {
              src: '/experience/project-engineering-success/logic-analyzer.jpg',
              alt: 'Scopy logic analyzer showing clock and output bitstream waveforms captured from the chip',
              caption: 'Scopy’s logic analyzer capturing the chip’s clock and output bitstreams through the ADALM2000',
            },
            {
              src: '/experience/project-engineering-success/adalm2000.jpg',
              alt: 'Close-up of the Analog Devices ADALM2000 Active Learning Module with jumper wires on its digital I/O header',
              caption: 'The ADALM2000’s 16 digital I/O lines read the chip’s signals into Scopy',
            },
          ],
        },
      ]}
      technologies={['Verilog', 'ASIC Design', 'Sky130', 'Digital Design', 'Tapeout', 'TinyTapeout', 'Wokwi', 'Silicon Validation', 'Mixed-Signal Oscilloscope', 'ADALM2000', 'Scopy','Curriculum Development']}
      back={{ href: '/work#experience', label: 'Back to experience' }}
    />
  );
}
