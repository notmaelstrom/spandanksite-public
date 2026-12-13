import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Spartan Racing Formula SAE',
  description:
    'Electrical team work on Spartan Racing’s Formula SAE car: the dashboard breakout board linking the driver display and controls.',
};

export default function SpartanRacing() {
  return (
    <DetailPage
      path="/experience/spartan-racing"
      title="Spartan Racing Formula SAE"
      summary="Designer/Builder on the Electrical Team, responsible for the dashboard breakout board that connects the driver display and controls to the rest of the car's electrical systems."
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'Component Selection & Design',
              text: 'Designed and selected the components (display, connectors, buttons, chipset, PCB, etc.) for the dashboard breakout board',
            },
            {
              title: 'PCB Assembly & Testing',
              text: 'Soldered components onto PCB and tested the board to ensure functionality',
            },
            {
              title: 'Enclosure & Integration',
              text: 'Built a housing and attached dashboard breakout board to rest of the electrical systems',
            },
          ],
        },
      ]}
      technologies={['PCB Design', 'Component Selection', 'Breadboarding', 'Soldering', 'Hardware Testing', 'Formula SAE']}
      back={{ href: '/work#experience', label: 'Back to experience' }}
    />
  );
}
