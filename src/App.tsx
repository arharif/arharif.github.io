import {destination as labDestination} from "@/academic/pro/labIndex";
import {safeStorage} from "@/lib/storage";
import {routes as experiences,routeFor} from "@/experiences/registry";
import { Github, Linkedin, Mail, ShoppingBag } from 'lucide-react';
import { Component, lazy, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { CommandCentre } from "@/components/SiteSearchButton";
import { Navbar } from '@/components/Navbar';
import { editionYear } from "@/lib/edition";
import { Gateway } from '@/pages/Gateway';
import { ReplayIntroduction, UniverseTransition } from '@/components/UniverseTransition';

const MotionConfig = lazy(() => import('framer-motion').then(m => ({default: m.MotionConfig})));
const AuthProvider = lazy(() => import('@/hooks/useAuth').then((m) => ({ default: m.AuthProvider })));
const ProtectedRoute = lazy(() => import('@/routes/ProtectedRoute').then((m) => ({ default: m.ProtectedRoute })));
const AdminPage = lazy(() => import("@/pages/PublishingStudio"));
const Trust = lazy(() => import("@/pages/Trust"));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const PublishingPasswordPage = lazy(() => import('@/pages/PublishingPasswordPage'));
const AccountPage = lazy(() => import('@/pages/AccountPage'));
const ProfessionalHome = lazy(() => import('@/pages/ArticleCollections').then(m => ({default:m.ProfessionalHome})));
const TechnologyBook = lazy(() => import('@/pages/ArticleCollections').then(m => ({default:m.TechnologyBook})));
const CuriositiesHub = lazy(() => import('@/pages/ArticleCollections').then(m => ({default:m.CuriositiesHub})));
const CuriosityPost = lazy(() => import('@/pages/ArticleCollections').then(m => ({default:m.CuriosityPost})));
const Experience = lazy(() => import('@/experiences/Experience'));
const SearchPage = lazy(() => import('@/pages/SearchPage'));
const Insights = lazy(() => import('@/pages/Insights'));
const Professional = lazy(() => import("@/academic/pro/Professional"));
const ComplianceFrameworksPage = lazy(() => import('@/pages/ComplianceFrameworksPage').then((m) => ({ default: m.ComplianceFrameworksPage })));
const AboutX1Page = lazy(() => import('@/pages/AboutX1Page').then((m) => ({ default: m.AboutX1Page })));
const AcademicLibraryPage = lazy(() => import('@/pages/AcademicLibraryPage').then((m) => ({ default: m.AcademicLibraryPage })));
const GamesHub = lazy(() => import('@/components/GamesHub').then((m) => ({ default: m.GamesHub })));
const SecurityMindmapPage = lazy(() => import('@/pages/SecurityMindmapPage').then((m) => ({ default: m.SecurityMindmapPage })));
const SiteAssistantLauncher = lazy(() => import('@/components/site-assistant/SiteAssistantLauncher').then((m) => ({ default: m.SiteAssistantLauncher })));

const RouteLoading = ({ label }: { label: string }) => (
  <div className="route-loading p-6" role="status" aria-live="polite">Loading {label}…</div>
);

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message?: string }> {
  state = { hasError: false, message: undefined as string | undefined };
  static getDerivedStateFromError(error: Error) { return { hasError: true, message: error.message }; }
  render() {
    if (this.state.hasError) return <div className="mx-auto max-w-3xl p-10"><div className="glass rounded-2xl p-6"><h1 className="text-2xl font-semibold">Unable to load page</h1><p className="mt-3 text-muted">A temporary issue interrupted rendering.</p><div className="mt-4 flex gap-4"><button className="underline" onClick={() => window.location.reload()}>Reload page</button><a className="underline" href="/">Return home</a></div></div></div>;
    return this.props.children;
  }
}

const submissionDraft = "Full Name: [full name]\nEmail: [email address]\nTopic Title: [topic title]\nCategory: [category]\n\nBlog/Article Content:\n[body content]";

function SubmittingPage() {
  return (
    <section className="contribute-page">
      <header>
        <h1>Submit an Article</h1>
        <p>Send your finished article by email for editorial review. The owner decides what to publish and may edit accepted pieces for clarity, grammar and consistency.</p>
        <a className="contribute-action" href={`mailto:rharifanass@gmail.com?subject=${encodeURIComponent("X1 Article Submission: [Topic Title]")}&body=${encodeURIComponent(submissionDraft)}`}>
          <Mail size={17} aria-hidden="true" /> Email your submission
        </a>
        <p className="contribute-address">rharifanass@gmail.com</p>
      </header>
      <section aria-labelledby="submission-guidelines">
        <h2 id="submission-guidelines">What to include</h2>
        <p>Include your name, email, article title, category and complete article. Paste plain text directly into the email body. Leave out attachments and external links.</p>
        <pre>{submissionDraft}</pre>
      </section>
    </section>
  );
}

function NotFound() { return <section className="mx-auto max-w-xl py-24 text-center"><h1 className="text-4xl font-semibold">404</h1><Link to="/" className="mt-4 inline-block rounded-xl bg-white/10 px-4 py-2">Home</Link></section>; }

function Shell() {
  const location = useLocation();
  const navigation = useNavigationType();
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const pages: Record<string, { title: string; description: string }> = {
      '/': { title: 'X1 Universe · Clear Thinking for a connected world', description: 'Explore interactive cybersecurity tools, articles on technology and philosophy, and browser games.' },
      ...Object.fromEntries(experiences.map(r => [r.path, {title: "X1 " + r.title, description: r.description}])),
      '/decision-lab': { title: 'X1 Decision Lab', description: 'Compare recovery scenarios and print a decision brief.' },
      '/knowledge-atlas': { title: 'X1 Knowledge Atlas', description: 'Explore cybersecurity frameworks through shared evidence and assessment questions.' },
      '/x1-academic': { title: 'X1 Academic', description: 'Structured cybersecurity knowledge, frameworks and professional learning resources.' },
      '/insights-innovation': { title: 'Insights & Innovation', description: 'Ideas on technology, innovation, philosophy, human behaviour and continuous learning.' },
      '/insights-innovation/read': { title: 'Read an article · X1 Insights', description: 'Read a published article from X1 Insights & Innovation.' },
      '/about-x1': { title: 'Cybersecurity Advisory · Anass Rharif', description: 'An integrated view of cybersecurity strategy, risk, governance, assurance and business resilience.' },
      '/academic-library': { title: 'Course & PDF Library', description: 'Curated cybersecurity courses, framework guidance, research and practitioner resources.' },
      '/compliance-frameworks': { title: 'Compliance Frameworks', description: 'Explore security, privacy, resilience and governance frameworks.' },
      '/professional': { title: 'Technology & Innovation', description: 'Cybersecurity, emerging technology and strategic digital perspectives.' },
      '/personal': { title: 'Curiosities & Philosophy', description: 'Ideas, culture and perspectives spanning philosophy, science and human behaviour.' },
      '/security-mindmap': { title: 'Security Map', description: 'Explore cybersecurity roles, capabilities and learning pathways.' },
      '/Security_Mindmap': { title: 'Security Map', description: 'Explore cybersecurity roles, capabilities and learning pathways.' },
      '/search': { title: 'Search', description: 'Search X1 topics, articles, resources and collections.' },
      '/games': { title: 'X1 Arcade', description: 'Play original racing, sports, exploration, action and puzzle games.' },
      '/submitting': { title: 'Connect / Contribute', description: 'Connect with X1 or submit an article for editorial review.' },
      '/admin': { title: 'X1 Publishing Studio', description: 'X1 content administration.' },
      '/trust': {title:'Trust Centre', description:'Assessment methods, sources, privacy and release assurance.'},
      '/login': { title: 'Sign in', description: 'Sign in to your X1 account.' },
      '/account': { title: 'Account', description: 'Manage access to your X1 account.' },
    };
    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    const page = (pathname === '/professional/topic' || pathname.startsWith('/professional/topic/')) ? { title: 'Technology Topic', description: pages['/professional'].description }
      : pathname.startsWith('/personal/post/') ? { title: 'Curiosity Post', description: pages['/personal'].description }
      : pages[pathname] || { title: 'Page not found', description: 'The requested X1 page could not be found.' };
    const url = new URL(pathname, 'https://arharif.github.io');
    document.title = `${page.title} · arharif`;
    document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute('content', page.description);
    document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.setAttribute('content', document.title);
    document.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.setAttribute('content', page.description);
    document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.setAttribute('content', url.href);
    document.querySelector<HTMLMetaElement>('meta[property="twitter:title"]')?.setAttribute('content', document.title);
    document.querySelector<HTMLMetaElement>('meta[property="twitter:description"]')?.setAttribute('content', page.description);
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.setAttribute('href', url.href);
    const art = routeFor(pathname)?.art ?? (pathname === '/games' ? 'games' : /^\/(insights-innovation|personal|professional|submitting)(\/|$)/.test(pathname) ? 'insights' : 'academic');
    for (const name of ['og:image', 'twitter:image']) {
      document.querySelector(`meta[property="${name}"]`)?.setAttribute('content', `https://arharif.github.io/art/${art}.webp`);
    }
    document.querySelector('meta[property="og:image:alt"]')?.setAttribute('content', 'X1 ' + art + ' artwork');
    const privatePage = Boolean(location.search) || pathname === '/admin' || pathname === '/login' || pathname.startsWith('/account') || !pages[pathname] && !(pathname === '/professional/topic' || pathname.startsWith('/professional/topic/')) && !pathname.startsWith('/personal/post/');
    document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.setAttribute('content', privatePage ? 'noindex,nofollow' : 'index,follow,max-image-preview:large');
  }, [location.pathname,location.search]);

  useEffect(() => {
    if (!location.hash && navigation !== 'POP') window.scrollTo({ top: 0, behavior: 'auto' });
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  useEffect(() => {
    const hash = location.hash.slice(1);
    if (!hash) return;
    let id = hash;
    try { id = decodeURIComponent(hash); } catch { /* Keep literal fragments. */ }
    let highlight: HTMLElement | null = null;
    let timer = 0;
    const reveal = () => {
      const target = document.getElementById(id);
      if (!target) return;
      observer.disconnect();
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      highlight = target;
      target.classList.add('search-target-highlight');
      timer = window.setTimeout(() => target.classList.remove('search-target-highlight'), 1000);
    };
    const observer = new MutationObserver(reveal);
    if (mainRef.current) observer.observe(mainRef.current, { childList:true, subtree:true });
    reveal();
    return () => { observer.disconnect(); clearTimeout(timer); highlight?.classList.remove('search-target-highlight'); };
  }, [location.hash, location.pathname]);


  return (
    <div className="universe-shell" data-page={location.pathname.replace(/\/$/, "") || "/"}>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Navbar />
      <main id="main-content" ref={mainRef} tabIndex={-1} className="mx-auto max-w-6xl p-4 md:p-8">
        <div key={location.pathname} data-route={location.pathname}>
            <Suspense fallback={<RouteLoading label="page"/>}><Routes>
              <Route path="/" element={<Gateway />} />
              <Route path="/insights-innovation/read" element={<CuriosityPost />} />
              <Route path="/insights-innovation" element={<Suspense fallback={<RouteLoading label="insights" />}><Insights /></Suspense>} />
              {experiences.filter(r=>r.area!=="academic"&&r.area!=="field").map(route => <Route key={route.id} path={route.path} element={<Experience route={route} />} />)}
              <Route path="/search" element={<Suspense fallback={<RouteLoading label="search" />}><SearchPage /></Suspense>} />
              <Route path="/professional" element={<ProfessionalHome />} />
              <Route path="/professional/topic/:slug?" element={<TechnologyBook />} />
              <Route path="/personal" element={<CuriositiesHub />} />
              <Route path="/personal/post/:slug" element={<CuriosityPost />} />
              <Route path="/compliance-frameworks" element={<Suspense fallback={<div className="glass rounded-2xl p-6">Loading compliance frameworks…</div>}><ComplianceFrameworksPage /></Suspense>} />
              <Route path="/about-x1" element={<Suspense fallback={<RouteLoading label="the advisory portfolio" />}><AboutX1Page /></Suspense>} />
              <Route path="/academic-library" element={<Suspense fallback={<div className="glass rounded-2xl p-6">Loading academic library…</div>}><AcademicLibraryPage /></Suspense>} />
              <Route path="/submitting" element={<SubmittingPage />} />
              <Route path="/trust" element={<Suspense fallback={<RouteLoading label="Trust Centre" />}><Trust /></Suspense>} />
              <Route path="/games" element={<Suspense fallback={<RouteLoading label="games" />}><GamesHub /></Suspense>} />
              <Route path="/Security_Mindmap" element={<Suspense fallback={<RouteLoading label="security map" />}><SecurityMindmapPage /></Suspense>} />
              <Route path="/security-mindmap" element={<Suspense fallback={<RouteLoading label="security map" />}><SecurityMindmapPage /></Suspense>} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/account" element={<ProtectedRoute administrator={false}><AccountPage /></ProtectedRoute>} />
              <Route path="/account/recovery" element={<PublishingPasswordPage />} />
              <Route path="/admin" element={<ProtectedRoute><Suspense fallback={<RouteLoading label="publishing studio"/>}><AdminPage /></Suspense></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes></Suspense>
        </div>
      </main>
      <footer className="footer-enter mx-auto mt-8 flex max-w-6xl items-center border-t border-white/10 p-6 text-sm text-muted">
        <div className="footer-inline">
          <span className="footer-brand">arharif © {editionYear()}</span>
          <Link to="/trust/">Privacy &amp; security</Link>
          <Link to="/submitting">Contribute</Link>
          <div className="footer-icons" aria-label="Social links">
            <a href="https://www.linkedin.com/in/rharif-anass-/" target="_blank" rel="noopener noreferrer" aria-label="Open LinkedIn profile" title="LinkedIn" className="social-icon-link">
              <Linkedin size={12} strokeWidth={2.15} />
            </a>
            <a href="https://github.com/arharif" target="_blank" rel="noopener noreferrer" aria-label="Open GitHub profile" title="GitHub" className="social-icon-link">
              <Github size={12} strokeWidth={2.15} />
            </a>
            <a href="https://payhip.com/CyberSecAIStore" target="_blank" rel="noopener noreferrer" aria-label="Visit CyberSecAI Store" title="Store" className="social-icon-link">
              <ShoppingBag size={12} strokeWidth={2.15} />
            </a>
            <a href="mailto:rharifanass@gmail.com" aria-label="Send email to rharifanass@gmail.com" title="Email" className="social-icon-link">
              <Mail size={12} strokeWidth={2.15} />
            </a>
          </div>
          <ReplayIntroduction />
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const academic = location.pathname === '/x1-academic' || location.pathname.startsWith('/x1-academic/');
  useEffect(() => {
    if (academic && location.search)
      document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex,nofollow');
  }, [academic, location.pathname, location.search]);
  const usesMotion = /^\/(professional|personal|compliance-frameworks|Security_Mindmap|security-mindmap)(\/|$)/.test(location.pathname);
  const shell = usesMotion ? <MotionConfig reducedMotion="user"><Shell/></MotionConfig> : <Shell/>;
  const publishingRoute = /^\/(admin|login|account(?:\/recovery)?)\/?$/.test(location.pathname);
  const usesAuth = publishingRoute || /^\/academic-library\/?$/.test(location.pathname);
  const [authStarted, setAuthStarted] = useState(usesAuth);
  useEffect(() => {
    if (usesAuth) setAuthStarted(true);
  }, [usesAuth]);
  if (publishingRoute && window.self !== window.top) {
    return <main className="owner-login-shell"><div className="owner-login owner-sign-in">
      <h1>Open X1 in a new tab</h1>
      <p><a href="/login/" target="_blank" rel="noopener noreferrer">Go to Publishing sign-in</a></p>
    </div></main>;
  }
  const query = new URLSearchParams(location.search);
  const path = location.pathname.replace(/\/+$/, "");
  const desk = query.get("desk") || "";
  const labAliases: Record<string,string> = {
    "/decision-lab":"decision", "/knowledge-atlas":"atlas", "/evidence-passport":"assurance", "/industry-twins":"twins",
    "/crisis-room":"crisis", "/field-missions":"field"
  };
  if(path==="/boardroom"){
    query.set("desk","board");
    return <Navigate replace to={"/x1-academic/?"+query}/>;
  }
  const legacyLab=labAliases[path] || (academic ? (desk==="labs" ? query.get("item")||"" : desk) : "");
  // Only the nested lab item denotes the old executive simulation.
  const lab=academic && desk==="executive" ? undefined : labDestination(legacyLab);
  if(lab && (desk!=="labs" || legacyLab!==lab || !academic)){
    query.set("desk","labs");
    query.set("item",lab);
    return <Navigate replace to={"/x1-academic/?"+query}/>;
  }
  const legacyViews:Record<string,string> = {
    ceo:"board",ciso:"board",cfo:"board",cto:"board",caio:"board",boardroom:"board",
    standards:"learn", assess:"assess","knowledge-graph":"learn",simulate:"risks",
    "risk-register":"risks",report:"board","simulate/privacy":"scope",implement:"plan",
    "implement-plan":"plan","assess-simulate":"assess",learning:"frameworks",resources:"resources"
  };
  const oldPath=path.slice("/x1-academic/".length);
  if (academic && Object.prototype.hasOwnProperty.call(legacyViews,oldPath)){
    const standard=query.get("standard");
    const mode=standard && safeStorage.get("x1-academic-console-v1-"+standard);
    query.delete("classic");
    query.set("desk",legacyViews[oldPath]);
    if(!query.has("mode"))query.set("mode",query.get("demo")==="1" || (!query.has("engagement") && mode==="demo")?"demo":"work");
    return <Navigate replace to={"/x1-academic/?"+query}/>;
  }
  const professional = path === "/x1-academic";
  const aliases:Record<string,string> = {
    ceo:"board",ciso:"board",cfo:"board",cto:"board",caio:"board","executive-learning":"learn","executive-overview":"learn",
    academy:"learn",executive:"board", "tool-guide":"learn", "tool-executive":"board", "tool-brief":"board",
    "tool-bench":"assess","tool-scope":"scope","tool-evidence":"evidence","tool-matrix":"risks","tool-risk":"risks",
    "tool-planner":"plan","tool-atlas":"learn", "tool-cases":"learn", ratings:"assess", maturity:"board", monitor:"board",
    delivery:"plan", implement:"plan", "tool-profile":"assess", "tool-assurance":"evidence","tool-governance":"scope", "tool-graph":"learn",
    "tool-flow":"scope","tool-experiment":"labs"
  };
  if(professional && Object.prototype.hasOwnProperty.call(aliases,desk)){
    query.set("desk",aliases[desk]);return <Navigate replace to={"/x1-academic/?"+query}/>;
  }
  const course=/^\/x1-academic\/course\/([\w-]+)\/?$/.exec(location.pathname);
  if(course && !["nist-csf-2","iso-27001","pci-dss","nist-800-53","dora","gdpr","eu-ai-act","nist-ai-rmf","iso-22301","itgc","soc-2"].includes(course[1])) return <main><h1>Course unavailable</h1><a href="/x1-academic/?desk=frameworks">Browse frameworks</a></main>;
  if(academic && !course && (!professional || query.has("classic") || (!desk && ["area","view","goal"].some(k=>query.has(k))))) {
    const old = path+" "+(query.get("view")||"")+" "+(query.get("area")||"");
    const target = /lab|sandbox|network|simulation-room/.test(old)?"labs":/project|assess|implement|workspace|progress|risk|plan|studio/.test(old)?"workspaces":query.has("standard")?"learn":"frameworks";
    const next = new URLSearchParams({desk:target});
    if(query.has("standard") && target==="learn")next.set("standard",query.get("standard")!);
    return <Navigate replace to={"/x1-academic/?"+next}/>;
  }
  if(professional || course) return <ErrorBoundary><UniverseTransition/><CommandCentre/><Suspense fallback={<RouteLoading label="X1 Academic"/>}><Professional /></Suspense><Suspense fallback={null}><SiteAssistantLauncher/></Suspense></ErrorBoundary>;
  const page = shell;
  return <ErrorBoundary><UniverseTransition/><CommandCentre/>
    <Suspense fallback={<RouteLoading label={academic ? "X1 Academic" : "page"}/>}>
      {usesAuth || authStarted ? <AuthProvider>{page}</AuthProvider> : page}
    </Suspense>
    <Suspense fallback={null}><SiteAssistantLauncher/></Suspense>
  </ErrorBoundary>;
}
