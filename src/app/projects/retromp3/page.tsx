import type { Metadata } from 'next';
import { RetroMp3Diagram } from '../../components/ArchitectureDiagrams';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'RetroMP3',
  description:
    'An ESP32 MP3 player with a VS1053B decoder, Bluetooth and I2S audio, microSD storage and an OLED menu.',
};

export default function RetroMP3() {
  return (
    <DetailPage
      path="/projects/retromp3"
      title="RetroMP3"
      summary="An ESP32-based MP3 player with Bluetooth audio output, a VS1053B decoder, I2S DAC/amplifier, microSD storage, and an SSD1306 OLED menu interface. This project is ongoing."
      sections={[
        {
          heading: 'Completed',
          items: [
            {
              title: 'Hardware Prototyping',
              text: 'Built ESP32 MP3 player with Bluetooth TX, VS1053B IC, I2S DAC/AMP, SPI microSD, and SSD1306 OLED',
            },
            {
              title: 'Arduino C Firmware',
              text: 'Developed firmware in Arduino C with menu-based GUI, MP3 playback, Bluetooth TX, and SD file system',
            },
            {
              title: 'KiCad Breakout PCB',
              text: 'Designed breakout PCB in KiCad (OLED/VS1053B/microSD/controls) interfacing with existing ESP32 board',
            },
          ],
        },
        {
          heading: 'In Progress',
          variant: 'upcoming',
          items: [
            {
              title: 'ESP-IDF Migration',
              text: 'Migrating firmware to C++ and ESP-IDF',
            },
            {
              title: 'Single-Board Integration',
              text: 'Integrating all components onto one PCB',
            },
            {
              title: '3D-Printed Enclosure',
              text: 'Designing a 3D-printed enclosure',
            },
          ],
        },
      ]}
      diagram={{
        heading: 'System Architecture',
        caption: 'ESP32 audio player hardware architecture spanning SPI storage, I2C OLED menu, Bluetooth TX, and wired VS1053B/I2S playback.',
        content: <RetroMp3Diagram />,
      }}
      video={{
        heading: 'Breadboard Demo',
        title: 'RetroMP3 breadboard prototype demo video',
        src: '/projects/retromp3/demo.mp4',
        poster: '/projects/retromp3/demo-poster.jpg',
        caption: 'The breadboard prototype, filmed before any PCB design: browsing songs on the OLED menu and playing them over Bluetooth.',
      }}
      technologies={['Embedded Systems', 'Firmware Development', 'ESP32', 'Arduino C', 'C++', 'ESP-IDF', 'Bluetooth', 'I2S', 'SPI', 'PCB Design', 'KiCad']}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
