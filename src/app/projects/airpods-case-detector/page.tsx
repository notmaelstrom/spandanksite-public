import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'TinyML AirPods Case Detector',
  description:
    'An int8 MobileNetV2 vision model on a XIAO ESP32-S3 Sense that tells whether my AirPods case is still on my desk.',
};

export default function AirPodsReminder() {
  return (
    <DetailPage
      path="/projects/airpods-case-detector"
      title="TinyML AirPods Case Detector"
      summary="A tiny vision model on a Seeed XIAO ESP32-S3 Sense for UC San Diego's ECE 116 that watches the spot on my desk where I set down my AirPods case and reports whether it's still there, so I'm reminded to take it. I defined the task, collected the dataset, ran the model experiments and measured everything on the device; the course supplied the training notebooks, conversion code and camera firmware."
      highlights={[
        { value: '35 / 35', label: 'cases caught on a new surface' },
        { value: '0.870', label: 'held-out balanced accuracy' },
        { value: '775 ms', label: 'on-device inference' },
        { value: '624 KB', label: 'full-int8 model' },
      ]}
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'Task & Requirement',
              text: 'Defined a binary task (case present vs. empty desk) and wrote its requirement before training: a missed case is the costly error, so the metric is AirPods-case recall, with a minimum of 0.80 on device validation.',
            },
            {
              title: 'Sensor-Native Dataset',
              text: 'Captured all 282 images with the XIAO\u2019s own camera in three separate sessions, each on its own desk surface and lighting, with the case at different distances, angles and lid positions and matching empty shots of the same scenes, so the background can\u2019t give the answer away.',
            },
            {
              title: 'Controlled Model Experiments',
              text: 'Fine-tuned MobileNetV2 and compared three full-int8 variants on the device, changing one setting at a time. Narrowing the width (alpha 0.50 to 0.35) cut the model from 973 KB to 624 KB and inference from 1.10 s to 0.77 s; lowering the input from 96 to 80 px saved about another 190 ms but labeled 27 of 32 empty desks as the case.',
            },
            {
              title: 'Selection & Held-Out Test',
              text: 'Picked the only variant that passed every requirement using validation data alone, then ran the held-out test once on an unseen surface: 35 of 35 cases caught (recall 1.000) and 0.870 balanced accuracy, with all 7 errors being false alarms on empty paper, the less costly mistake.',
            },
            {
              title: 'On-Device Measurement',
              text: 'Verified the flashed model matched the host model (golden score difference 0.016) and measured it on the XIAO: 1.35 MB flash, 43.9 KB static RAM, 205 KB of the PSRAM tensor arena, 775 ms inference and 858 ms from live camera frame to result.',
            },
          ],
        },
      ]}
      video={{
        heading: 'Live Demo',
        title: 'TinyML AirPods Case Detector live demo video',
        src: '/projects/airpods-case-detector/demo.mp4',
        poster: '/projects/airpods-case-detector/demo-poster.jpg',
        caption: 'The XIAO camera watching the case spot: it prints airpods (about 0.89) with the case on the desk, then empty (about 0.7) once the case is removed.',
      }}
      technologies={[
        'Embedded Systems',
        'TinyML',
        'Computer Vision',
        'ESP32',
        'XIAO ESP32-S3',
        'TensorFlow Lite Micro',
        'Quantization',
        'MobileNetV2',
        'Transfer Learning',
        'Python',
        'Keras',
        'TensorFlow',
      ]}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
