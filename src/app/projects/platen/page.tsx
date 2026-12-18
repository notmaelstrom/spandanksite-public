import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Platen',
  description: 'A typewriter-style writing app with synthesized key sounds, word-budget outlines and two-way Google Drive sync, with no backend.',
};

export default function Platen() {
  return (
    <DetailPage
      path="/projects/platen"
      title="Platen"
      summary="A typewriter-style writing app that runs entirely in the browser. The line you're writing stays centered like paper on a typewriter's platen, every keystroke makes a synthesized typewriter sound, and an outline beside the page tracks each paragraph's word count against a budget. It imports and exports Word and Markdown files and can sync every document to your own Google Drive, all without a backend."
      links={[
        { label: 'Open Platen', href: '/platen' },
        { label: 'About', href: '/platen/about' },
        { label: 'Privacy policy', href: '/platen/privacy' },
      ]}
      highlights={[
        { value: '0', label: 'servers: it all runs in the browser' },
        { value: '2-way', label: 'Google Drive sync with conflict handling' },
        { value: '6', label: 'file formats it can import' },
        { value: 'PWA', label: 'installs to a phone’s home screen' },
      ]}
      sections={[
        {
          heading: 'Why I Built It',
          items: [
            {
              title: 'A Place I Enjoy Writing In',
              text: 'I like writing in serif fonts, and I wanted one place where I could draft a document with its outline open right next to it, in an interface that gives me joy when I write. I started it while drafting my statement of purpose for grad school, set in the same Newsreader serif as this site, and it grew from there into the app I write in now.',
            },
          ],
        },
        {
          heading: 'Key Contributions',
          items: [
            {
              title: 'Typewriter Writing',
              text: 'Kept the current line centered as you type by measuring the caret\u2019s position through a hidden mirror of the text, and sized the app to the visual viewport so the line stays above a phone\u2019s on-screen keyboard. Everything around the page fades while you type, and a zen mode hides it all.',
            },
            {
              title: 'Synthesized Key Sounds',
              text: 'Made every sound with the Web Audio API from short bursts of filtered, decaying noise instead of recordings or tones: a tick and a strike per key, a speeding ratchet and thunk for a carriage return, and a few percent of random variation so no two presses sound the same. They follow the input events, not key presses, so phone keyboards trigger them too.',
            },
            {
              title: 'Outlines, Goals and Versions',
              text: 'Built an outline that follows the document paragraph by paragraph, showing each section\u2019s words against its budget and highlighting the one being written, with Markdown import and export. Added word goals with deadlines, daily writing stats and saved versions of each draft.',
            },
            {
              title: 'Importing Documents',
              text: 'Read Word and OpenDocument files in the browser by unzipping them and walking their XML for paragraphs and tables, plus parsers for Rich Text and HTML, so a draft from anywhere comes in as clean paragraphs. Exports go to Word, Markdown, plain text or PDF.',
            },
            {
              title: 'Google Drive Sync',
              text: 'Synced each document to a Markdown file in the user\u2019s own Google Drive with OAuth and only the drive.file permission, so the app sees nothing but its own files. Each document tracks a content hash and the Drive version it last synced, so a round knows whether to send, take or resolve; when both sides changed, the newer edit wins and the other is saved as a version. Settings sync the same way, and documents with the same title get numbered file names that every device agrees on. I tested it against a mock of the Drive API.',
            },
            {
              title: 'iPhone Home-Screen App',
              text: 'Made it installable as a web app and fixed what broke on iPhone: the top bar sliding under the status bar, phones held sideways getting the tablet layout, and iOS 26 blurring the top of the app, which only stops when the content sits inside a fixed, full-screen container.',
            },
          ],
        },
      ]}
      gallery={{
        heading: 'Screenshots',
        items: [
          {
            src: '/projects/platen/desktop-ink.webp',
            alt: 'Platen on a laptop in its dark Ink theme: a page of serif text in the middle, the list of documents on the left and an outline with word counts for each section on the right',
            caption: 'The Ink theme, with the outline tracking each section\u2019s word budget',
            wide: true,
          },
          {
            src: '/projects/platen/desktop-paper.webp',
            alt: 'Platen on a laptop in its light Paper theme, with the same document, document list and outline',
            caption: 'The Paper theme, which matches this site\u2019s light mode',
            wide: true,
          },
          {
            src: '/projects/platen/phone-ink.webp',
            alt: 'Platen on a phone in the Ink theme: the document title and word count at the top and the serif page below',
            caption: 'Ink on a phone',
          },
          {
            src: '/projects/platen/phone-paper.webp',
            alt: 'Platen on a phone in the Paper theme',
            caption: 'Paper on a phone',
          },
        ],
      }}
      technologies={[
        'React',
        'TypeScript',
        'Vite',
        'Web Audio API',
        'Google Drive API',
        'OAuth 2.0',
        'Google Picker API',
        'Progressive Web App',
        'Puppeteer',
      ]}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
