// Any address the app does not have. The server answers these with status 404.
import { Link } from 'react-router-dom';
import { t } from '@arzi/shared';

export default function NotFound({ lang }) {
  return (
    <main className="crash">
      <h1>{t(lang, 'pageNotFoundTitle')}</h1>
      <p>{t(lang, 'pageNotFoundBody')}</p>
      <Link className="btn btn-primary btn-big" to="/">
        {t(lang, 'pageNotFoundHome')}
      </Link>
    </main>
  );
}
