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
      technologies={['Verilog', 'ASIC Design', 'Sky130', 'Digital Design', 'Tapeout', 'TinyTapeout', 'Wokwi', 'Silicon Validation', 'Mixed-Signal Oscilloscope', 'Curriculum Development']}
      back={{ href: '/#experience', label: 'Back to experience' }}
    />
  );
}
