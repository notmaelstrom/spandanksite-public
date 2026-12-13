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
      summary="Designed an ASIC that performs 4-bit stochastic multiplication using Wokwi and Verilog. The project involved creating a detailed schematic, simulating the design, and getting it fabricated by TinyTapeout. The design works by first converting 2 4-bit binary inputs into stochastic bit streams using a pseudo-random bitstream (PRBS) and then using an AND gate to perform the multiplication. The ASIC was tested and demonstrated accurate multiplication of stochastic bit streams when using 2-bit inputs, showcasing the potential of stochastic computing in low-power applications. For 4-bit inputs, however, the design ran into issues with the conversion logic and was not able to produce accurate results."
      highlights={[
        { value: '3.25×', label: 'fewer gates than a conventional 4-bit multiplier' },
      ]}
      sections={[
        {
          heading: 'Key Achievements',
          items: [
            {
              title: 'Design & Tapeout',
              text: 'Designed a 4-bit stochastic multiplier in Verilog and Wokwi and taped it out through TinyTapeout',
            },
            {
              title: 'Gate-Count Reduction',
              text: 'Reduced gate count by 3.25× compared with a conventional 4-bit multiplier',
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
      technologies={['Verilog', 'ASIC Design', 'Digital Design', 'Tapeout', 'TinyTapeout', 'Wokwi', 'Silicon Validation', 'Mixed-Signal Oscilloscope', 'Curriculum Development']}
      back={{ href: '/work#experience', label: 'Back to experience' }}
    />
  );
}
