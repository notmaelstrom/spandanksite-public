import type { Metadata } from 'next';
import reportSlides from '@/content/slides/room-aware-report.json';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Room-Aware Music Controller',
  description:
    'A TinyML controller on an ESP32-S3 that pauses Spotify on a knock and ducks the volume when it hears a name.',
};

export default function RoomAwareMusicController() {
  return (
    <DetailPage
      path="/projects/room-aware-music-controller"
      title="Room-Aware Music Controller"
      summary="An always-listening TinyML music controller on a Seeed XIAO ESP32-S3 Sense for UC San Diego's ECE 116 that runs a 512-64-3 neural network on-device to pause Spotify on a knock and duck Windows volume to 20% on a spoken name, restoring after 10 s of silence."
      highlights={[
        { value: '0.997', label: 'knock detection AUC' },
        { value: '0.992', label: 'name detection AUC' },
        { value: '~307 ms', label: 'on-device inference cadence' },
        { value: '75+', label: 'live room trials' },
      ]}
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'Real-Time Audio Pipeline',
              text: 'Built a continuous FreeRTOS PDM audio pipeline at 16 kHz, extracting 512 log-mel features (32 mel bands × 16 time bins) and running a 512-64-3 C neural network every ~307 ms',
            },
            {
              title: 'Model Training & Parity',
              text: 'Trained the 3-class Keras model (knock, name, background) on three self-recorded sessions with strict session-level splits, verifying Python-to-C feature parity within 6 × 10⁻⁷ and inference parity within 10⁻⁷',
            },
            {
              title: 'On-Device Event Gate',
              text: 'Implemented a two-window on-device event gate (knock ≥ 0.90, name ≥ 0.85) with a 3 s knock lockout and 10 s RMS silence timer, fitting in 500.9 KB flash (14%) and 92.5 KB globals (28%)',
            },
            {
              title: 'Windows Audio Receiver',
              text: 'Built a Python Windows receiver over USB serial using WinRT media controls and pycaw Core Audio with sequence-number deduplication and state readback (0 of 111 accepted events failed)',
            },
            {
              title: 'Held-Out & Live Validation',
              text: 'Achieved 0.997 knock AUC (0.978 recall) and 0.992 name AUC (0.934 precision) on the held-out session, validated across 75+ live quiet and active-room trials',
            },
          ],
        },
      ]}
      video={{
        heading: 'Demo Video',
        title: 'Room-Aware Music Controller live demo video',
        src: '/projects/room-aware-music-controller/demo.mp4',
        poster: '/projects/room-aware-music-controller/demo-poster.jpg',
      }}
      slides={{
        heading: 'Technical Report',
        title: 'Room-Aware Music Controller technical report',
        deck: reportSlides,
      }}
      technologies={[
        'Embedded Systems',
        'Firmware Development',
        'TinyML',
        'ESP32',
        'FreeRTOS',
        'Digital Signal Processing',
        'PDM Microphone',
        'C',
        'Python',
        'Keras',
        'USB Serial',
        'Windows Core Audio',
      ]}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
