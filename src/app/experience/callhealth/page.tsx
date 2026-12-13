import type { Metadata } from 'next';
import DetailPage from '../../components/DetailPage';

export const metadata: Metadata = {
  title: 'Programming Intern at CallHealth',
  description:
    'Summer internship at CallHealth in Hyderabad: an app that reads lab reports with OCR to automate medical-record ingestion.',
};

export default function CallHealth() {
  return (
    <DetailPage
      path="/experience/callhealth"
      title="Programming Intern at CallHealth"
      summary="Summer internship in Hyderabad, India, working with a team of 3 developers to build an application that automates medical-record ingestion from labs, using OCR to read lab reports."
      highlights={[
        { value: '93.33%', label: 'time reduction' },
        { value: '90%', label: 'labor reduction' },
        { value: '3', label: 'developer team' },
      ]}
      sections={[
        {
          heading: 'Key Achievements',
          items: [
            {
              title: 'Workflow Automation Impact',
              text: 'Achieved a 93.33% reduction in time and a 90% reduction in human labor for medical-record ingestion',
            },
            {
              title: 'API & OCR Integration',
              text: 'Learned and applied APIs (Application Programming Interface) and OCR (Optical Character Recognition)',
            },
            {
              title: 'Python Vision Stack',
              text: 'Used Python, Tesseract, and Google Vision',
            },
          ],
        },
      ]}
      technologies={['Python', 'REST APIs', 'OCR', 'Tesseract', 'Google Cloud Vision', 'Process Automation']}
      back={{ href: '/work#experience', label: 'Back to experience' }}
    />
  );
}
