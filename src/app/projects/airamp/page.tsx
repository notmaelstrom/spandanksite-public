import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'AirAmp',
  description:
    'An LM386 speaker amplifier with an ESP32 Bluetooth receiver, on a custom PCB in a 3D-printed enclosure.',
};

export default function AirAmp() {
  return (
    <DetailPage
      path="/projects/airamp"
      title="AirAmp"
      summary="An LM386-based speaker amplifier with an ESP32 Bluetooth receiver for wireless audio playback, packaged on a custom PCB in a 3D-printed enclosure."
      sections={[
        {
          heading: 'Key Achievements',
          items: [
            {
              title: 'Amplifier Circuit Build',
              text: 'Designed and soldered LM386-based speaker amplifier with 3.5mm input, power switch, and volume control',
            },
            {
              title: 'Bench Testing & Debug',
              text: 'Tested and debugged the circuit using a function generator and oscilloscope, validating input/output behavior',
            },
            {
              title: 'Bluetooth Audio Integration',
              text: 'Integrated ESP32 to interface with the circuit and add Bluetooth receiver capability for wireless audio playback',
            },
            {
              title: 'KiCad PCB & Enclosure',
              text: 'Designed a PCB for the speaker circuit in KiCad and developed a 3D-printed enclosure to package the system',
            },
          ],
        },
      ]}
      technologies={['Analog Circuit Design', 'Audio Amplifiers', 'LM386', 'ESP32', 'Bluetooth', 'PCB Design', 'KiCad', 'Soldering', 'Oscilloscope', 'Function Generator', '3D Printing']}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
