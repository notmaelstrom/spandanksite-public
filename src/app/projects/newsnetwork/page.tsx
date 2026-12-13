import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'News Network',
  description:
    'A native Android news reader in Java with live headlines, category browsing, keyword search and article views.',
};

export default function NewsNetwork() {
  return (
    <DetailPage
      path="/projects/newsnetwork"
      title="News Network"
      summary="A native Android news reader written in Java and tested on a physical Android phone that pulls live US top headlines from NewsAPI into a custom newspaper-styled feed with category browsing, keyword search, and full article detail views."
      highlights={[
        { value: '7', label: 'live news categories' },
        { value: '23–30', label: 'Android SDK API levels' },
      ]}
      sections={[
        {
          heading: 'Key Features',
          items: [
            {
              title: 'Live Headline Feed',
              text: 'Fetches live US top headlines from the NewsAPI REST service on launch, showing a loading dialog until stories arrive and surfacing network errors or empty searches with toast notifications',
            },
            {
              title: 'Category Browsing',
              text: 'Horizontally scrolling category bar across 7 topics (Business, Entertainment, General, Health, Science, Sports, and Technology) that reloads the feed with one tap',
            },
            {
              title: 'Keyword Search',
              text: 'Elevated SearchView bar querying the NewsAPI top-headlines endpoint by keyword to filter matching stories in real time',
            },
            {
              title: 'Article Detail View',
              text: 'Launches a dedicated DetailsActivity via Serializable Intent with the full headline, cover image, author, publish timestamp converted from ISO-8601, article preview, and a direct link to the original outlet',
            },
            {
              title: 'Newspaper-Styled UI',
              text: 'Custom warm dark brown and tan visual theme with serif headlines, pill-shaped category chips, image-right article cards with fallback thumbnails, and a custom "NN" launcher icon',
            },
          ],
        },
        {
          heading: 'Architecture',
          items: [
            {
              title: 'Asynchronous Networking',
              text: 'Built RequestManager around a Retrofit 2 client (CallNewsApi) targeting newsapi.org/v2/top-headlines with non-blocking enqueue() calls off the UI thread',
            },
            {
              title: 'Typed JSON Parsing',
              text: 'Mapped REST JSON payloads with Gson into strongly typed Java models (NewsApiResponse, NewsHeadline, and nested Source)',
            },
            {
              title: 'Decoupled Callbacks',
              text: 'Separated networking and list-selection logic from MainActivity using a generic OnFetchDataListener<T> callback and a SelectListener interface',
            },
            {
              title: 'RecyclerView & Image Caching',
              text: 'Implemented CustomAdapter and CustomViewHolder for smooth scrolling article cards, pairing Material CardView layouts with Picasso background image loading and caching',
            },
          ],
        },
      ]}
      gallery={{
        heading: 'App Screenshots',
        items: [
          {
            src: '/projects/newsnetwork/home-feed.jpg',
            alt: 'News Network home feed showing category buttons, search bar and headline cards',
            caption: 'Home feed with category chips, search bar, and live headline cards',
          },
          {
            src: '/projects/newsnetwork/article-details.jpg',
            alt: 'Article details screen with headline, photo, author and publish time',
            caption: 'Article details screen with serif headline, cover photo, author, and timestamp',
          },
          {
            src: '/projects/newsnetwork/article-link.jpg',
            alt: 'Details screen scrolled to the link to the original article',
            caption: 'Scrolled details view with a direct link to the original outlet',
          },
          {
            src: '/projects/newsnetwork/app-icon.jpg',
            alt: 'News Network app icon on an Android home screen',
            caption: 'Custom "NN" launcher icon running on a physical Android phone',
          },
        ],
      }}
      technologies={[
        'Java',
        'Android Development',
        'Android SDK',
        'Android Studio',
        'Retrofit 2',
        'Gson',
        'Picasso',
        'RecyclerView',
        'Material Components',
        'REST APIs',
        'News API',
        'UI/UX Design',
      ]}
      back={{ href: '/work#projects', label: 'Back to projects' }}
    />
  );
}
