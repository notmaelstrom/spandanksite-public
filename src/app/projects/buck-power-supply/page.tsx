import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';
import tiBuckPower from '@/content/slides/ti-buck-power.json';

export const metadata: Metadata = {
  title: 'Multi-Rail Buck Power Supply',
  description:
    'A 12 V to 5 V, 3.3 V and 1.8 V power tree from three TPS62150 buck converters, designed for Texas Instruments at San José State.',
};

export default function BuckPowerSupply() {
  return (
    <DetailPage
      path="/projects/buck-power-supply"
      title="Multi-Rail Buck Power Supply"
      summary="A 12V-to-5V, 3.3V and 1.8V power tree built from three TPS62150 synchronous buck converters, designed by a three-person team in San José State University's UNVS 190 for Texas Instruments, which acted as the client and mentored the team, to requirements that prioritized cost, then size, then efficiency."
      highlights={[
        { value: '3', label: '1A buck rails (5V/3.3V/1.8V)' },
        { value: '93.5%', label: 'peak full-load efficiency' },
        { value: '<1%', label: 'output ripple limit' },
        { value: '$0.70', label: 'lowest BOM per rail (1k)' },
      ]}
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'System Specifications',
              text: 'Translated the customer brief into the project specifications: three 1A rails with no LDOs, under 1% output ripple, ±3% load-step transients, at most 30% switch node overshoot and 5V → 3.3V → 1.8V sequencing',
            },
            {
              title: 'WEBENCH Efficiency Analysis',
              text: 'Ran WEBENCH efficiency simulations for every rail across load and input voltage: 93.5%, 91% and 85% at full load and 89%, 86.5% and 78% at 25% load',
            },
            {
              title: 'Converter Selection',
              text: 'Narrowed the input range to 11.7–12.3V to meet the switch node and input ripple limits, then chose the TPS62150 for all three rails in WEBENCH as the lowest-cost, smallest-footprint design',
            },
            {
              title: 'Full-Tree PSpice Simulation',
              text: 'Simulated the full power tree on a shared 12V supply in PSpice for TI, checking startup, sequencing and output voltages',
            },
            {
              title: 'Model Import Debugging',
              text: 'Worked around PSpice model import problems for the WEBENCH parts, including missing library components and netlisting errors',
            },
            {
              title: 'Ripple & Transient Results',
              text: 'Met every output spec in simulation, with 11mV, 10.4mV and 4.2mV of ripple and about 0.01V of load-step over/undershoot per rail',
            },
            {
              title: 'Cost & Footprint Optimization',
              text: 'Kept the design cost-first and compact at $0.76, $0.70 and $0.70 per rail at 1k units, in 64–68mm² of board area each',
            },
          ],
        },
      ]}
      slides={{ heading: 'Final Presentation', title: 'TI buck power design presentation slides', deck: tiBuckPower }}
      technologies={['Power Electronics', 'Power Supply Design', 'Power Tree Design', 'DC-DC Converters', 'Buck Converter', 'Circuit Simulation', 'PSpice for TI', 'TI WEBENCH', 'Transient Analysis', 'Power Analysis', 'Component Selection', 'BOM Optimization']}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
