import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Lorenz Attractor VGA Display Project',
  description:
    'A Verilog design that computes the Lorenz attractor in real time on an FPGA and draws it over VGA, now being taped out as an ASIC.',
};

export default function EEResearch() {
  return (
    <DetailPage
      path="/experience/ee-research"
      title="Lorenz Attractor VGA Display Project"
      summary="A custom hardware design that generates a VGA signal to display the Lorenz Attractor equations on a monitor. Built in Verilog, the design computes and plots the system in real time on an FPGA, and is now being taped out as an ASIC."
      sections={[
        {
          heading: 'Completed Steps',
          items: [
            {
              title: 'Verilog Simulation & Export',
              text: 'Calculating Lorenz Attractor values (x,y coordinates) using Verilog and exporting to a .csv file.',
            },
            {
              title: 'VGA Output Bring-Up',
              text: 'Basic VGA signal output using Arty S7-50 and Digilent VGA PMOD.',
            },
            {
              title: 'Software Reference Plot',
              text: 'Plotting Lorenz Attractor .csv file using software for comparison point when plotting with hardware.',
            },
            {
              title: 'FPGA Real-Time Compute',
              text: 'Hardware computing of Lorenz Attractor on Arty S7-50 and storing values within FPGA.',
            },
            {
              title: 'Hardware VGA Plotting',
              text: 'Hardware plotting of values over VGA.',
            },
          ],
        },
        {
          heading: 'In Progress Steps',
          variant: 'upcoming',
          items: [
            {
              title: 'ASIC Tapeout',
              text: 'Taping out the design as an ASIC.',
            },
          ],
        },
      ]}
      technologies={['Verilog', 'RTL Design', 'Digital Design', 'FPGA Development', 'FPGA Design', 'ASIC Design', 'Hardware Design', 'VGA', 'Hardware Validation', 'Verification Engineering']}
      back={{ href: '/#experience', label: 'Back to experience' }}
    />
  );
}
