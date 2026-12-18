import type { Metadata } from 'next';
import WriteUpPage from '@/app/components/WriteUpPage';
import { writeUpAt } from '@/content/writeups';

const writeUp = writeUpAt('/projects/room-aware-music-controller/write-up')!;

export const metadata: Metadata = {
  title: writeUp.title,
  description: writeUp.description,
};

export default function RoomAwareWriteUp() {
  return (
    <WriteUpPage path="/projects/room-aware-music-controller/write-up">
      <p>
        In a quiet room the controller worked well. Every knock and every name in my quiet trials got caught. With
        a podcast playing it was a different story, and 6 of my 39 active-room trials paused my music when they
        shouldn&apos;t have. 4 of those 6 were trials where I was just typing.
      </p>

      <h2>How the detector works</h2>
      <p>
        The XIAO ESP32-S3 Sense listens through its built-in microphone and runs a small neural network on the
        board itself. About every 300 ms it takes the newest second of audio, turns it into 512 features (32 mel
        bands over 16 time slices), and classifies it as a knock, my name, or background. A knock pauses the
        music and hearing &quot;Spandan&quot; turns the volume down to 20%. So that one bad window can&apos;t do
        anything by itself, an event only counts if two windows in a row agree.
      </p>

      <h2>It wasn&apos;t a loudness problem</h2>
      <p>
        My first guess was that loud sounds were getting taken as knocks, so I checked how loud the audio was
        right before each false knock. The median RMS before a false knock was 0.0105, and before a real knock it
        was 0.0104. Those are basically the same, so a volume threshold wouldn&apos;t have fixed anything. The
        model was reacting to what the sound was like, and how loud it was had nothing to do with it.
      </p>
      <p>
        Part of it comes from my setup. My door was too far away for the built-in mic to hear it reliably, so I
        used knocks on my desk as a stand-in. Typing goes through the same desk, so it ends up looking a lot more
        like a knock than it would next to a real door.
      </p>
      <p>
        Speech was the other problem. In my development data, 24 of 354 windows of podcast audio scored as a
        knock. When I trained on one session and tested on the other, 25 of the 32 false knocks came from podcast
        audio, and the session the model was trained on only had a phone call for its talking. The model does
        badly on kinds of speech it hasn&apos;t heard before, which is why I trained the final model on both
        sessions.
      </p>

      <h2>The two-window rule only helps so much</h2>
      <p>
        Requiring two windows in a row cut false events about in half at every threshold. Raising the threshold
        barely helped, since most of the false knock windows were already scoring above 0.95. In an early test, 90
        seconds of podcast gave 8 false knocks with one window and only 1 with two, and it still caught every real
        event. The cost is one extra inference, which is about 300 ms.
      </p>
      <p>
        It doesn&apos;t help with sounds that last a while though. During two of my quiet trials I could hear a
        jet outside, and both of them got false knocks. In one, the knock score climbed from 0.18 to 0.93 over
        about 2 seconds even though the sound was really quiet. A trolley going by did the same thing between
        trials. A long rumble has no trouble getting through two windows in a row.
      </p>
      <p>
        The lockout after a knock had its own issue. It&apos;s 3 seconds, and in the active room I kept knocking
        longer than that, so the music paused twice in both of those trials.
      </p>

      <h2>What I&apos;d change</h2>
      <p>
        The first thing I&apos;d try is only accepting a knock if the audio has a sharp jump in energy, like more
        than 15 dB within 50 ms. A real knock has that, and rumble and most speech don&apos;t. I&apos;d also
        record a lot more podcast audio, typing with people talking in the background, and outdoor rumble for the
        background class, and make the lockout 5 seconds. The tradeoff is that a soft knock without a sharp start
        could get missed. To test it, I&apos;d rescore the windows I already logged with the energy check and
        then redo the active-room trials. For this to work on an actual door, the board would also need to be near
        the door or use an external mic.
      </p>
    </WriteUpPage>
  );
}
