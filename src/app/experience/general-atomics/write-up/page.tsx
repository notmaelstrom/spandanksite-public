import type { Metadata } from 'next';
import WriteUpPage from '@/app/components/WriteUpPage';
import { writeUpAt } from '@/content/writeups';

const writeUp = writeUpAt('/experience/general-atomics/write-up')!;

export const metadata: Metadata = {
  title: writeUp.title,
  description: writeUp.description,
};

export default function MagNavWriteUp() {
  return (
    <WriteUpPage path="/experience/general-atomics/write-up">
      <p>
        The whole point of the rover is collecting magnetic data for magnetic navigation research, where a vehicle
        can figure out where it is by comparing the field it measures to a map, even when GPS drops out. So one of
        the last things I did before our final demo was drive the rover around a test field and turn what the OPM
        recorded into a first map.
      </p>

      <h2>Keeping the sensor away from the rover</h2>
      <p>
        The OPM is sensitive enough that the rover itself shows up in the data. The motors, the batteries and
        everything carrying current have their own magnetic fields. Magnetic noise drops off with the cube of the
        distance, so we mounted the OPM at the end of a 5 ft boom off the back of the rover, pitched up a little so
        it clears curbs.
      </p>

      <h2>From samples to a map</h2>
      <p>
        The OPM streams its total field reading to the Jetson at 250 Hz, and everything gets logged in ROS 2 along
        with GPS position and time. In 19 minutes of driving over about 38 by 24 m of the field, it logged 278,611
        samples. That&apos;s a lot more readings than GPS fixes, so for each GPS fix I took the median of the OPM
        samples logged at that fix. That gives one point per position and gets rid of single noisy readings. Then I
        colored each point by how far it was from the median of the whole site, 44,856 nT, on a scale from −500 to
        +500 nT.
      </p>

      <h2>What the map shows</h2>
      <p>
        The field came out lower toward the southwest and higher toward the northeast. There were also dips that
        lined up with where the rover stopped and turned, and those come from the rover&apos;s own field. My best
        guess is that when the rover stops or turns, the current going to the motors changes and so does the
        rover&apos;s heading, and both of those change how much of the rover&apos;s field reaches the OPM.
      </p>
      <p>
        That means this first map is a mix of the ground and the rover, and right now there&apos;s no way to
        separate the two. We ran out of time to compensate for it before the demo, so for now the map mostly
        shows that the whole pipeline works, from the sensor on the boom to the points on the map.
      </p>

      <h2>What&apos;s next</h2>
      <p>
        The next step is Tolles-Lawson compensation, which models how the rover&apos;s interference changes with
        its orientation so it can be subtracted out. You fit the model from data recorded while the rover turns
        through different headings, then apply it to every reading. After that, a full survey of the site would
        give a high-resolution map, and the long-term goal is navigating by matching what the OPM reads to that
        map when GPS isn&apos;t available.
      </p>
    </WriteUpPage>
  );
}
