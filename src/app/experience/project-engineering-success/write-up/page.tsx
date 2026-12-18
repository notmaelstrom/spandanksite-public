import type { Metadata } from 'next';
import WriteUpPage from '@/app/components/WriteUpPage';
import { writeUpAt } from '@/content/writeups';

const writeUp = writeUpAt('/experience/project-engineering-success/write-up')!;

export const metadata: Metadata = {
  title: writeUp.title,
  description: writeUp.description,
};

export default function EngrSuccessWriteUp() {
  return (
    <WriteUpPage path="/experience/project-engineering-success/write-up">
      <p>
        When I first tested the chip, the 2-bit multiplication worked and the 4-bit multiplication didn&apos;t.
        Since the design was already taped out there was no way to fix it, so I wanted to at least figure out
        what exactly went wrong. A while after testing, I went back to the Wokwi design that was actually
        fabricated, rebuilt it as a model that runs one clock cycle at a time, and compared it with the netlist
        that Tiny Tapeout synthesized. I found two bugs in the logic that turns the binary inputs into bitstreams,
        and neither of them has anything to do with how many bits the inputs are.
      </p>

      <h2>How it&apos;s supposed to work</h2>
      <p>
        In stochastic computing, a number is represented by a stream of bits, and its value is the fraction of
        those bits that are 1. To turn a 4-bit input <code>A</code> into a stream, the circuit gets a random 4-bit
        number <code>R</code> from an LFSR every clock cycle and outputs a 1 whenever <code>A + R</code> is 16 or
        more. That happens <code>A</code> out of every 16 cycles, so the stream is 1 about <code>A/16</code> of
        the time. <code>B</code> goes through the same thing, and if the two streams are independent, ANDing them
        gives a stream that&apos;s 1 about <code>(A/16)·(B/16)</code> of the time, which is the product.
      </p>
      <p>
        On the chip, the comparison is done with four stages in a row. Each stage is a majority gate made out of
        NAND gates, and it combines one bit of the input, one bit of <code>R</code> and the carry from the stage
        before it. The carry out of the last stage is the bitstream.
      </p>

      <h2>The first bug</h2>
      <p>
        There&apos;s a flip-flop after every stage, so each stage gets its carry one clock cycle after the stage
        before it calculated it. The LFSR is a shift register, so it also moves over by one place every clock
        cycle. That means the bit of <code>R</code> that a stage sees is the exact same bit the previous stage saw
        one cycle earlier. If you follow one carry all the way through, every stage ends up comparing against the
        same random bit, so <code>R</code> is basically always <code>0000</code> or <code>1111</code>.
      </p>
      <p>
        When <code>R</code> is <code>0000</code> the carry never gets set, and when it&apos;s <code>1111</code>{' '}
        the carry gets set as long as any bit of <code>A</code> is 1. So the output is just one random bit
        whenever <code>A</code> isn&apos;t 0, no matter what <code>A</code> actually is. In my model, every
        nonzero input gave the same stream, with a 1 on 7 out of every 15 cycles.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">A × B</th>
            <th scope="col">Should be</th>
            <th scope="col">Chip (model)</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>1 × 1</td><td>0.4%</td><td className="is-off">47%</td></tr>
          <tr><td>2 × 3</td><td>2.3%</td><td className="is-off">47%</td></tr>
          <tr><td>5 × 10</td><td>19.5%</td><td className="is-off">47%</td></tr>
          <tr><td>15 × 15</td><td>87.9%</td><td className="is-off">47%</td></tr>
          <tr><td>0 × 9</td><td>0%</td><td>0%</td></tr>
        </tbody>
      </table>

      <h2>The second bug</h2>
      <p>
        Both <code>A</code> and <code>B</code> are compared against the same <code>R</code> from the same LFSR.
        Even if the first bug was fixed, the two streams would still be correlated, since they&apos;d both tend to
        be 1 on the cycles where <code>R</code> is big. ANDing two correlated streams gives you{' '}
        <code>min(A, B)/16</code> instead of the product. An AND gate only multiplies independent streams, so{' '}
        <code>B</code> needs its own random source, like a second LFSR with a different seed.
      </p>

      <h2>The stochastic resonator</h2>
      <p>
        The carry into the first stage was supposed to be the stochastic resonator, which came from input pin IN7
        through an XOR gate. Both inputs of that XOR are connected to IN7 though, so it computes{' '}
        <code>IN7 XOR IN7</code>, which is always 0. The synthesis tool caught this before I did. The fabricated
        netlist has 12 flip-flops while the schematic has 13, and the XOR for that path isn&apos;t there at all.
      </p>

      <h2>What I still can&apos;t explain</h2>
      <p>
        My model says the 2-bit multiplication should have failed the same way, but it looked right when I tested
        it. I don&apos;t have the original captures or my exact test settings anymore, so I can&apos;t tell if the
        hardware was doing something my model doesn&apos;t capture or if the 2-bit results just happened to look
        right.
      </p>

      <h2>What I&apos;d do differently</h2>
      <p>
        The biggest thing is that I&apos;d simulate the netlist against a simple model before tapeout. A few lines
        of code that calculate <code>A·B/256</code> would have caught both of these bugs. I&apos;d also check the
        fraction of 1s over a lot of cycles instead of trusting what a single waveform looks like, since a random
        bitstream can look fine on a scope and still be wrong. To fix the design itself, I&apos;d either make the
        comparison combinational or delay each LFSR bit to line up with the flip-flops, and I&apos;d give{' '}
        <code>B</code> its own LFSR.
      </p>
    </WriteUpPage>
  );
}
