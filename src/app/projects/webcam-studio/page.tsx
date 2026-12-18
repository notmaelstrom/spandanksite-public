import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Webcam Studio',
  description:
    'A computational photography app for a laptop webcam, with burst photos and AI face restoration running on the Intel NPU.',
};

export default function WebcamStudio() {
  return (
    <DetailPage
      path="/projects/webcam-studio"
      title="Webcam Studio"
      summary="A computational photography app that brings phone-style processing to my laptop's built-in webcam: motion-adaptive denoising, face-priority exposure and HDR+‑style burst photos, plus GFPGAN face restoration, Real-ESRGAN upscaling and Zero-DCE++ low-light enhancement running on the Intel Core Ultra's NPU through OpenVINO. It also works as a virtual webcam, so Zoom, Teams and Discord get the processed feed."
      highlights={[
        { value: '12', label: 'frames merged per burst photo' },
        { value: '+8.8 dB', label: 'video PSNR on synthetic noise' },
        { value: '2×', label: 'Real-ESRGAN photo upscale' },
        { value: 'NPU', label: 'on-device AI via OpenVINO' },
      ]}
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'Live Video Pipeline',
              text: 'Built a real-time OpenCV pipeline behind a threaded frame grabber: a motion-adaptive temporal denoiser that estimates sensor noise live and only averages pixels that didn\u2019t move, chroma noise reduction, CLAHE local tone mapping and noise-gated sharpening. On synthetic noisy frames it raised video PSNR from 25.5 to 34.3 dB.',
            },
            {
              title: 'Face-Priority Exposure & Skin Tone',
              text: 'Used the YuNet face detector to correct exposure only when the face is clearly too dark or too bright, with a deadband and limits so backlit windows don\u2019t wash out skin. Added skin-tone anchoring that measures the cheeks every few frames and gently shifts color toward a natural rendering, with a saved personal reference.',
            },
            {
              title: 'Burst Photos',
              text: 'Made zero-shutter-lag burst photos from a ring buffer of recent frames: the sharpest frame becomes the reference, the rest are aligned with ECC and merged with weights that fall back to the reference wherever something moved, then Mertens exposure fusion lifts the shadows without lifting noise.',
            },
            {
              title: 'On-Device AI',
              text: 'Ran GFPGAN v1.4 face restoration, Real-ESRGAN 2× upscaling and Zero-DCE++ low-light enhancement with OpenVINO on the Intel NPU or GPU, all on background threads so the preview never stalls. In live video, only the fine detail the AI produced is moved onto the current frame at the face\u2019s current position, so expressions always come from the live camera.',
            },
            {
              title: 'Natural vs. AI Photos',
              text: 'Saved two versions of every photo: a natural one that uses the AI only where it agrees with what the camera saw and puts the real skin texture back, and a full-strength AI version, alongside the unprocessed reference frame for comparison.',
            },
            {
              title: 'Virtual Webcam',
              text: 'Sends the processed feed to a virtual camera through pyvirtualcam and the OBS Virtual Camera driver, so it shows up as a camera in Zoom, Teams and Discord. It turns on with one key or button, runs off the UI thread so the window stays smooth, and shows a live indicator while it\u2019s on.',
            },
            {
              title: 'Desktop App',
              text: 'Wrapped it in a PySide6 app with live sliders, a raw-vs-processed compare view, MP4 recording, presets and saved settings.',
            },
          ],
        },
        {
          heading: 'In Progress',
          variant: 'upcoming',
          items: [
            {
              title: 'Cross-Platform Support',
              text: 'Make it universal so it runs on any Windows, macOS or Linux device, not just my Intel laptop.',
            },
            {
              title: 'Any Webcam',
              text: 'Tune the processing to adapt to any built-in or USB webcam, so every camera gets the same improvements.',
            },
          ],
        },
      ]}
      gallery={{
        heading: 'Raw vs. Studio',
        items: [
          {
            src: '/projects/webcam-studio/app-compare.png',
            alt: 'The Webcam Studio app in compare view: a split preview of my face with the raw camera feed on the left and the processed Studio feed on the right, next to a sidebar of presets and sliders for camera look, skin tone, face brightness, sharpening and AI settings',
            caption: 'The app\u2019s compare view: the raw camera feed on the left, Webcam Studio\u2019s live output on the right, running at 36 fps',
            wide: true,
          },
          {
            src: '/projects/webcam-studio/photo-raw.jpg',
            alt: 'A single unprocessed 1080p webcam frame of me indoors: flat, slightly grey and noisy, with soft detail in the hair and face',
            caption: 'The camera\u2019s single raw frame',
          },
          {
            src: '/projects/webcam-studio/photo-natural.jpg',
            alt: 'The same shot after Webcam Studio\u2019s natural processing: warmer and cleaner skin tone, brighter face and sharper hair, at twice the resolution',
            caption: 'The natural photo: burst merge, 2\u00d7 upscale and AI face detail only where it matches the camera',
          },
          {
            src: '/projects/webcam-studio/photo-ai.jpg',
            alt: 'The same shot with full-strength AI face restoration: airbrushed-looking skin and over-defined eyes and beard',
            caption: 'The full-strength GFPGAN version, which looks too smooth and AI-made, so the app saves the natural one by default',
          },
        ],
      }}
      technologies={[
        'Python',
        'OpenCV',
        'NumPy',
        'Computational Photography',
        'Image Processing',
        'OpenVINO',
        'Intel NPU',
        'GFPGAN',
        'Real-ESRGAN',
        'YuNet',
        'PySide6',
        'Virtual Camera',
        'pyvirtualcam',
        'Multithreading',
      ]}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
