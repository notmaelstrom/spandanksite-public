import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'News Network',
};

export default function NewsNetwork() {
  return (
    <DetailPage
      path="/projects/newsnetwork"
      title="News Network"
      summary="Developed a comprehensive news aggregation Android application featuring modern UI/UX design principles and robust functionality."
      sections={[
        {
          heading: 'Key Features',
          items: [
            {
              title: 'Real-Time News Feed',
              text: 'Real-time news updates using News API integration',
            },
            {
              title: 'Custom Categories',
              text: 'Customizable news categories and preferences',
            },
            {
              title: 'Offline Reading',
              text: 'Offline reading capability with local storage',
            },
            {
              title: 'Responsive Interface',
              text: 'Responsive and intuitive user interface',
            },
          ],
        },
      ]}
      technologies={['Java', 'Android Development', 'Android Studio', 'REST APIs', 'News API', 'UI/UX Design', 'Figma']}
      back={{ href: '/#projects', label: 'Back to projects' }}
    />
  );
}
