import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Programming Intern at CallHealth',
};

export default function CallHealth() {
  return (
    <DetailPage
      path="/experience/callhealth"
      title="Programming Intern at CallHealth"
      summary="Summer internship in Hyderabad, India, working with a team of 3 developers to build an application that automates medical-record ingestion from labs, using OCR to read lab reports."
      sections={[
        {
          heading: 'Key Achievements',
          items: [
            'Achieved a 93.33% reduction in time and a 90% reduction in human labor for medical-record ingestion',
            'Learned and applied APIs (Application Programming Interface) and OCR (Optical Character Recognition)',
            'Used Python, Tesseract, and Google Vision',
          ],
        },
      ]}
      technologies={['Python', 'REST APIs', 'OCR', 'Tesseract', 'Google Cloud Vision', 'Process Automation']}
      back={{ href: '/#experience', label: 'Back to experience' }}
    />
  );
}
