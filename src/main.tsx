import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles/index.css';
import './styles/universe.css';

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

// A project whose allowlist only recognizes its Site URL can return the PKCE
// callback to the home document. Move only an in-progress X1 recovery callback.
if (window.location.pathname === '/') {
  const callback = new URL(window.location.href);
  try {
    const verifier: unknown = JSON.parse(localStorage.getItem('x1-identity-v1-code-verifier') ?? 'null');
    if (callback.searchParams.has('code') && typeof verifier === 'string' && verifier.endsWith('/recovery')) {
      window.history.replaceState(window.history.state, '', '/account/recovery/' + callback.search);
      document.querySelector('meta[name="referrer"]')?.setAttribute('content', 'no-referrer');
    }
  } catch { /* The recovery page can request a new link when browser storage is unavailable. */ }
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
