import { BsPatchQuestion } from 'react-icons/bs';
import HowtoStepAccordion from './HowtoStepAccordion';

export default function HowtoEdit({ howto_id }) {
  return (
    <main className="howto-edit-page">
      <header className="howto-edit-header">
        <span className="howto-edit-header-icon" aria-hidden="true"><BsPatchQuestion /></span>
        <div>
          <p className="howto-edit-eyebrow">HOW-TO LIBRARY</p>
          <h1>Edit guide</h1>
          <p>Manage the guide’s resources, steps, and supporting details.</p>
        </div>
      </header>

      <div className="howto-edit-layout">
        <HowtoStepAccordion howto_ids={howto_id} />
      </div>
    </main>
  );
}
