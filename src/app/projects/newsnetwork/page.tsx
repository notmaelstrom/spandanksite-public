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
            'Real-time news updates using News API integration',
            'Customizable news categories and preferences',
            'Offline reading capability with local storage',
            'Responsive and intuitive user interface',
          ],
        },
      ]}
      technologies={['Java', 'Android Development', 'Android Studio', 'REST APIs', 'News API', 'UI/UX Design', 'Figma']}
      back={{ href: '/#projects', label: 'Back to projects' }}
    />
  );
}
