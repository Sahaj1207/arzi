// /me/<token>: a saved documents link. Brings this person's documents to this browser
// (and merges any documents already here under the same ID), then opens My documents.
// The server never logs the token and asks search engines not to index this page.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { t } from '@arzi/shared';
import { api } from '../lib/api.js';
import { getUserId, setUserId, saveLink } from '../lib/userId.js';
import { useToast } from '../components/Toast.jsx';

export default function Restore({ lang }) {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    api('/recovery/restore', { method: 'POST', body: { token, userId: getUserId() } }).then((r) => {
      if (!live) return;
      if (!r.ok) return setFailed(true);
      setUserId(r.data.userId);
      saveLink(`${window.location.origin}/me/${token}`);
      toast(t(lang, 'restored'));
      navigate('/history', { replace: true }); // the token leaves the address bar
    });
    return () => {
      live = false;
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="doc">
      {failed ? (
        <>
          <p className="warning" role="alert">
            {t(lang, 'restoreFailed')}
          </p>
          <Link className="btn btn-primary btn-big" to="/" replace>
            {t(lang, 'pageNotFoundHome')}
          </Link>
        </>
      ) : (
        <p className="muted" role="status">
          {t(lang, 'restoring')}
        </p>
      )}
    </main>
  );
}
