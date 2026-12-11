// "Can I get free legal aid?": information only, no eligibility logic. Lists who can get
// free legal aid (Section 12, Legal Services Authorities Act, 1987), says the Legal
// Services Authority decides (not Arzi), and points to 15100 and the District Legal
// Services Authority. Shown on the consultation screen and from the footer (a sheet).
import { t } from '@arzi/shared';
import Sheet from './Sheet.jsx';

const GROUPS = ['aidWomen', 'aidChildren', 'aidScSt', 'aidDisability', 'aidWorkers', 'aidVictims', 'aidCustody', 'aidLowIncome'];

function AidBody({ lang, titleId, titleClass = 'card-title' }) {
  return (
    <>
      <h3 id={titleId} className={titleClass}>{t(lang, 'aidTitle')}</h3>
      <p>{t(lang, 'aidIntro')}</p>
      <ul className="aid-list">
        {GROUPS.map((k) => (
          <li key={k}>{t(lang, k)}</li>
        ))}
      </ul>
      <p className="aid-decide">{t(lang, 'aidDecide')}</p>
      <p>
        <a className="aid-call" href="tel:15100">{t(lang, 'aidCall')}</a>
      </p>
    </>
  );
}

export default function LegalAidCard({ lang }) {
  return (
    <div className="card legal-aid" data-legal-aid>
      <AidBody lang={lang} titleId="aid-card-title" />
    </div>
  );
}

export function LegalAidSheet({ lang, onClose }) {
  return (
    <Sheet labelledBy="aid-sheet-title" onClose={onClose} className="sheet-aid">
      <div className="legal-aid" data-legal-aid>
        <AidBody lang={lang} titleId="aid-sheet-title" titleClass="sheet-title" />
      </div>
      <div className="sheet-actions">
        <button type="button" className="btn btn-big" data-autofocus onClick={onClose}>
          {t(lang, 'aidClose')}
        </button>
      </div>
    </Sheet>
  );
}
