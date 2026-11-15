import type { Metadata } from 'next';
import finalSlides from '@/content/slides/togobot-final.json';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'To-Go Bot',
};

export default function ToGoBot() {
  return (
    <DetailPage
      path="/projects/togobot"
      title="To-Go Bot"
      summary="Collaborated with a team of 17 engineers to create an autonomous delivery robot, leading the design and programming of its navigation system."
      sections={[
        {
          heading: 'Key Achievements',
          items: [
            'Designed and programmed navigation system, achieving 80.67% higher accuracy than similarly priced systems',
            'Utilized I2C, SPI, GPIO, and USB protocols to enable communication between GPS, IMU, and Raspberry Pi',
            'Assisted in power delivery calculations for motors, sensors, and Raspberry Pi, applying circuit analysis techniques',
          ],
        },
      ]}
      slides={{ heading: 'Final Presentation', title: 'To-Go Bot final presentation slides', deck: finalSlides }}
      technologies={['Robotics', 'Autonomous Navigation', 'Embedded Systems', 'Raspberry Pi', 'Python', 'GPS/IMU', 'Sensor Integration', 'I2C', 'SPI', 'GPIO', 'Circuit Analysis', 'Power Analysis']}
      back={{ href: '/#projects', label: 'Back to projects' }}
    />
  );
}
