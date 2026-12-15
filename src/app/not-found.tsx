import type { Metadata } from 'next';
import MessagePage from './components/MessagePage';

export const metadata: Metadata = {
  title: 'Page not found',
};

// Replaces Next's built-in 404, which brings its own black/white styles keyed to the system color
// scheme instead of the site's theme. Rendered inside the root layout, so the header, theme toggle
// and custom cursor all work here.
export default function NotFound() {
  return <MessagePage title="404" titleClass="text-7xl md:text-9xl" text="This page doesn't exist, or it has moved." />;
}
