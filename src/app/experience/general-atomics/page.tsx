import type { Metadata } from 'next';
import finalSlides from '@/content/slides/magnav-final.json';
import midtermSlides from '@/content/slides/magnav-midterm.json';
import { MagNavDiagram } from '../../components/ArchitectureDiagrams';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Autonomous Magnetic Mapping Rover',
  description:
    'Engineering Team Lead on a General Atomics-sponsored capstone: an autonomous rover that maps magnetic fields with a quantum magnetometer.',
};

export default function GeneralAtomics() {
  return (
    <DetailPage
      path="/experience/general-atomics"
      title="Autonomous Magnetic Mapping Rover"
      summary="Engineering Team Lead on a General Atomics-sponsored capstone. I led a 3-person team that designed, built and field-tested an autonomous rover. It drives GPS survey paths and maps the magnetic field with a QuSpin quantum optically pumped magnetometer (OPM), to support magnetic navigation research."
      highlights={[
        { value: '29.7 m', label: 'autonomous field path' },
        { value: '0.84 m/s', label: 'survey cruise speed' },
        { value: '32', label: 'GPS satellites tracked' },
        { value: '128-ch', label: '3D LiDAR integrated' },
      ]}
      sections={[
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'Sensor Integration',
              text: 'Led all hardware and software integration on a Jetson Orin NX running ROS 2: a Hesai 128-channel 3D LiDAR, Luxonis depth cameras, an Inertial Labs dual-antenna GNSS/INS and the OPM, with Foxglove dashboards and MCAP data logging.',
            },
            {
              title: 'Bring-Up Tooling',
              text: 'Wrote a one-command Bash bring-up tool for the full sensor stack: driver launch, fixed USB device names, waits for each sensor to come online, GPS fix checks and data recording.',
            },
            {
              title: 'OPM Boom Isolation',
              text: 'Mounted the OPM on a 5 ft boom to keep it away from motor and electronics interference, since magnetic noise drops off with the cube of distance.',
            },
            {
              title: 'Drivetrain & RC Control',
              text: 'Brought up the skid-steer drivetrain (RoboClaw with goBILDA planetary gear motors, closed-loop speed control). Built remote-control driving with an Xbox controller over Wi-Fi to an ESP32, then autonomous GPS waypoint following on the Jetson.',
            },
            {
              title: 'Autonomous Navigation',
              text: 'Wrote the autonomous navigation stack in Python: a look-ahead path follower steering on the INS\'s dual-antenna heading, plus a LiDAR obstacle stop that corrects for the sensor\'s tilt.',
            },
            {
              title: 'Mission Web Interface',
              text: 'Built a browser-based mission interface: click-to-add waypoints, survey patterns, live telemetry, heading calibration and an E-stop. It pauses itself if GPS accuracy degrades or the connection drops.',
            },
            {
              title: 'Field Testing',
              text: 'Field-tested autonomous navigation: a 29.7 m, 3-waypoint path at 0.84 m/s with 32 GPS satellites tracked. The rover stopped for a person in its path, then resumed once they moved.',
            },
            {
              title: 'Magnetic Anomaly Mapping',
              text: 'Produced a georeferenced magnetic anomaly map from field OPM data, overlaid on satellite imagery of the test site.',
            },
            {
              title: 'Custom 24 V Power',
              text: 'Designed a custom 24 V power system when our ordered battery didn\'t arrive: two RC packs in series with a fuse block, soldered harnesses and custom barrel-jack wiring.',
            },
            {
              title: 'CAD & Chassis Fabrication',
              text: 'Modeled the rover in Fusion, built the bill of materials, and helped fabricate the chain-drive chassis using a lathe, welding and shop tools.',
            },
          ],
        },
        {
          heading: 'In Progress',
          variant: 'upcoming',
          items: [
            {
              title: 'Drivetrain Turning Power',
              text: 'Increase drive power and tune the skid-steer drivetrain for stronger, more consistent turning.',
            },
            {
              title: 'Obstacle Avoidance',
              text: 'Upgrade the LiDAR obstacle stop to full obstacle avoidance that routes around objects instead of just stopping.',
            },
            {
              title: 'High-Res Anomaly Maps',
              text: 'Generate higher-resolution georeferenced magnetic anomaly maps from full-site OPM survey logs.',
            },
            {
              title: 'Tolles-Lawson Compensation',
              text: 'Implement Tolles-Lawson interference compensation to filter out rover-induced magnetic noise from OPM measurements.',
            },
            {
              title: 'Map-Matching Navigation',
              text: 'Add map-matching magnetic navigation so the rover can navigate by the magnetic map when GPS degrades or drops.',
            },
            {
              title: 'Dedicated 24 V Pack',
              text: 'Replace the temporary dual RC packs with the dedicated 24 V Bioenno battery pack and add low-battery alarms.',
            },
          ],
        },
      ]}
      diagram={{
        heading: 'System Architecture',
        caption: 'High-level sensor, compute, power, and drivetrain architecture of the autonomous magnetic mapping rover.',
        content: <MagNavDiagram />,
      }}
      slides={[
        { heading: 'Final Presentation', title: 'MagNAV final presentation slides', deck: finalSlides },
        { heading: 'Midterm Review', title: 'MagNAV midterm review slides', deck: midtermSlides },
      ]}
      technologies={[
        'Robotics',
        'ROS 2',
        'Python',
        'C++',
        'JavaScript',
        'Bash',
        'Jetson Orin NX',
        'ESP32',
        'LiDAR',
        'Depth Cameras',
        'GNSS/INS',
        'IMU',
        'Magnetometry (OPM)',
        'Autonomous Navigation',
        'Motor Control',
        'Foxglove',
        'Power Systems',
        'Autodesk Fusion',
        'Fabrication',
        'Systems Architecture',
        'Team Leadership',
      ]}
      back={{ href: '/work#experience', label: 'Back to experience' }}
    />
  );
}
