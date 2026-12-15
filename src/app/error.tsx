'use client';

import MessagePage from './components/MessagePage';

// Shown in place of a page that crashes, instead of Next's plain default. Inside the root layout, so
// the header still works. `retry` fetches the page again as well as re-rendering it.
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <MessagePage title="Something went wrong" titleClass="text-4xl md:text-6xl" text="This page hit an error. Trying again usually fixes it.">
      <button
        type="button"
        onClick={retry}
        className="mt-8 rounded-full bg-accent px-6 py-3 text-[var(--bg)] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Try again
      </button>
    </MessagePage>
  );
}
