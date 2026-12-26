import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { hasRecentPasswordRequest } from './lib/storage';
import { safeStorage } from './lib/storage';
import './styles/index.css';
import './styles/universe.css';
import './styles/premiumThemes.css';
import './styles/atlas.css';
import './styles/gateway.css';
import './styles/signature.css';

const restoreGithubPagesRoute = () => {
  const redirectPath = window.location.search.match(/^\?\/([^&]*)/);
  if (!redirectPath) return;

  const restoredPath = `/${redirectPath[1]}`;
  const query = window.location.search
    .slice(redirectPath[0].length)
    .replace(/^&/, '?');
  window.history.replaceState(null, '', `${restoredPath}${query}${window.location.hash}`);
};

restoreGithubPagesRoute();
// Supabase may return to its configured Site URL instead of the callback path.
if (location.pathname === "/" && new URLSearchParams(location.search).has("code") && hasRecentPasswordRequest()) {
  history.replaceState(history.state, "", "/account/recovery" + location.search);
}
// Hosted Auth can return to the Site URL when a callback path is unavailable.
if (location.pathname === "/" && new URLSearchParams(location.search).has("code")
  && Date.now() - Number(safeStorage.get("x1-publishing-password-requested")) < 15 * 60_000) {
  history.replaceState(history.state, "", "/account/recovery" + location.search);
}

const root = document.getElementById('root');
if (!root) {
  document.body.innerHTML = '<div style="padding:24px;font-family:Inter,system-ui,sans-serif;color:#fff;background:#0a0b13">Application mount node <code>#root</code> was not found.</div>';
} else {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
}
