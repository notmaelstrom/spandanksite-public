import type { Metadata } from 'next';
import Link from 'next/link';
import { headingGradient } from '../../components/styles';

// Platen's privacy policy, linked from its homepage (/platen/about), its Settings and Google's consent screen.
// Keep it in step with what platen-app/ actually does: if Platen starts storing or sending anything new,
// this page has to say so before that ships.

export const metadata: Metadata = {
  title: 'Platen Privacy Policy',
  description: 'How Platen, a writing app by Spandan Kottakota, handles your documents and your Google Drive data.',
};

const link = 'text-accent hover-underline';
const UPDATED = 'December 18, 2026';

export default function PlatenPrivacyPage() {
  return (
    <main className="min-h-page p-8 pt-24 md:p-16 md:pt-32 lg:p-24 lg:pt-40">
      <article className="max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <Link href="/platen/about" className="tap-area text-muted hover:text-accent transition-colors hover-underline">
            ← About Platen
          </Link>
        </div>
        <p className="text-xs font-mono uppercase tracking-wider text-accent">Last updated {UPDATED}</p>
        <h1 className={`mt-3 text-4xl md:text-6xl font-serif font-normal text-balance mb-8 sm:mb-12 ${headingGradient}`}>Platen Privacy Policy</h1>

        <div className="deep-dive">
          <p>
            Platen is a writing app made by Spandan Kottakota and served from spandan.kottakota.com/platen. This policy
            explains what Platen does with your writing and, if you connect it, your Google Drive. In short, Platen has
            no server and no accounts, so your writing stays in your browser and, if you choose, in your own Google
            Drive. I never receive it.
          </p>

          <h2>What Platen stores on your device</h2>
          <p>
            Your documents, outlines, versions, goals, writing stats and settings are saved in your browser&apos;s local
            storage on the device you&apos;re using. They aren&apos;t sent anywhere unless you turn on Google Drive sync.
            Clearing this site&apos;s data in your browser deletes them, so use &ldquo;Back up all&rdquo; to keep a copy.
          </p>

          <h2>Google Drive sync (optional)</h2>
          <p>Drive sync is off until you turn it on in Settings. When you connect it:</p>
          <ul>
            <li>
              <strong>What Platen can access.</strong> Platen asks only for Google&apos;s <code>drive.file</code>{' '}
              permission. That lets it see and change only the files Platen itself creates in your Drive and the files
              you pick with &ldquo;Open from Drive&rdquo;. It can&apos;t see or change anything else in your Drive.
            </li>
            <li>
              <strong>What it does with that access.</strong> It creates a folder named &ldquo;Platen&rdquo; in your
              Drive and keeps it in step with your documents: each document is saved there as a Markdown file, along
              with a <code>Platen settings.json</code> file holding your Platen settings. It reads those files back to
              pick up changes you made on your other devices, moves a document&apos;s file to your Drive&apos;s trash
              when you delete that document in Platen, and reads your Google account&apos;s email address and account ID
              to show you which account is connected and to make sure documents only ever sync with the account they
              belong to. A file you open with &ldquo;Open from Drive&rdquo; is read once and copied
              into Platen as a new document (so its copy is saved in the Platen folder too); the original isn&apos;t
              changed.
            </li>
            <li>
              <strong>More than one Google account.</strong> The documents on a device sync with one Google account.
              If you sign in as a different account, Platen pauses and asks before anything is saved. If you switch,
              the first account&apos;s documents are set aside in this browser&apos;s local storage, where they come
              back when you switch again, and are never copied into the other account&apos;s Drive. You can remove
              documents set aside on a device from Platen&apos;s Settings.
            </li>
            <li>
              <strong>Where the data goes.</strong> Your browser talks to Google directly. Your Drive files and the
              sign-in token Google gives Platen are never sent to me or to any server other than Google&apos;s. The
              token is kept in your browser&apos;s local storage and stops working after about an hour, when Platen asks
              you to reconnect.
            </li>
            <li>
              <strong>No sharing or selling.</strong> I don&apos;t collect, sell, share or transfer your Google data,
              don&apos;t use it for advertising, and don&apos;t use it to train AI models. No person reads it.
            </li>
          </ul>
          <p>
            Platen&apos;s use and transfer of information received from Google APIs adheres to the{' '}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" className={link}>
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements.
          </p>

          <h2>Disconnecting and deleting your data</h2>
          <ul>
            <li>
              To stop syncing, open Settings in Platen and choose Disconnect, then whether to keep the documents on that
              device or remove them from it. This also revokes Platen&apos;s access with
              Google. You can remove access from your Google account at any time too, at{' '}
              <a href="https://myaccount.google.com/connections" className={link}>
                myaccount.google.com/connections
              </a>
              .
            </li>
            <li>Disconnecting leaves your files in your Drive. To remove them, delete the Platen folder in Google Drive.</li>
            <li>To remove what&apos;s stored on a device, clear this site&apos;s data in that browser&apos;s settings.</li>
          </ul>

          <h2>Hosting and analytics</h2>
          <p>
            The site is hosted on Vercel, which keeps standard server logs of requests (such as IP address and browser
            type) to run and protect the service. This page and Platen&apos;s about page use Vercel Web Analytics and
            Speed Insights, which count visits and measure page speed without cookies. The Platen app itself runs no
            analytics.
          </p>

          <h2>Changes</h2>
          <p>
            If Platen starts handling your data differently, this page will be updated before that change ships, and the
            date at the top will change.
          </p>

          <h2>Contact</h2>
          <p>
            Questions about this policy or your data:{' '}
            <a href="mailto:spandankottakota@gmail.com" className={link}>
              spandankottakota@gmail.com
            </a>
            .
          </p>
        </div>
      </article>
    </main>
  );
}
