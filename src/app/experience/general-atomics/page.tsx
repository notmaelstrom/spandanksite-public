import type { Metadata } from 'next';
import finalSlides from '@/content/slides/magnav-final.json';
import midtermSlides from '@/content/slides/magnav-midterm.json';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Autonomous Magnetic Mapping Rover',
};

export default function GeneralAtomics() {
  return (
    <DetailPage
      path="/experience/general-atomics"
      title="Autonomous Magnetic Mapping Rover"
      summary="Engineering Team Lead on a General Atomics-sponsored capstone, leading a 3-person team building an autonomous rover that maps magnetic fields with a quantum optically pumped magnetometer (OPM) to support magnetic navigation research."
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            'Architected the compute and sensor stack: Jetson Orin NX, 3D LiDAR, depth cameras, GNSS/INS, and PoE',
            'Designed a non-magnetic chassis and 1.5–2 m fiberglass boom to isolate the OPM from motor EMI (1/r³ falloff)',
            'Modeled the rover in Fusion and put together the bill of materials',
            'Developing a PPS-synced GNSS/IMU/OPM data logger and geofenced survey software',
          ],
        },
      ]}
      slides={[
        { heading: 'Final Presentation', title: 'MagNAV final presentation slides', deck: finalSlides },
        { heading: 'Midterm Review', title: 'MagNAV midterm review slides', deck: midtermSlides },
      ]}
      technologies={['Robotics', 'ROS 2', 'Jetson Orin NX', 'LiDAR', 'Depth Cameras', 'GNSS/INS', 'IMU', 'PoE', 'Autodesk Fusion', 'Systems Architecture', 'Team Leadership']}
      back={{ href: '/#experience', label: 'Back to experience' }}
    />
  );
}
