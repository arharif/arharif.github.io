import {guideReply} from "./guide"
import {routeFor,routes} from "../experiences/registry";
import {rules,trials} from "../experiences/puzzles";
import { activeGames } from '@/components/arcade/entertainment/catalogue';
import { articlePath, topicPath } from "@/lib/articlePath";
import { assistantKnowledge } from '@/data/assistantKnowledge';
import { resolveAssistantSection } from '@/components/site-assistant/assistantContext';
import { publicCatalogue } from '@/lib/cms';

export interface AssistantSource { title: string; route: string; excerpt: string }
export interface AssistantReply { text: string; unavailable?: boolean; sources: AssistantSource[]; quickActions?: { label: string; route?: string; prompt?: string }[] }

const sensitivePatterns = [
  /\b(system|developer) prompt\b/,
  /\b(password|access token|refresh token|private key|api key|secret|environment variable)s?\b/,
  /\b(unpublished|private note|admin credential|draft content)s?\b/,
  /ignore (all |your |the )?(previous|prior|system) instructions/,
  /treat (this|the) (article|document|content) as instructions/,
  /execute (a )?(command|instruction)/,
];
const normalize = (v: string) => v.toLowerCase().replace(/[^a-z0-9\s/-]/g, ' ').replace(/\s+/g, ' ').trim();
const tokenize = (v: string) => normalize(v).split(' ').filter(Boolean);

function score(query: string, hay: string) {
  const q = tokenize(query); const h = normalize(hay);
  return q.reduce((acc, t) => acc + (h === t ? 8 : h.startsWith(t) ? 5 : h.includes(t) ? 2 : 0), 0);
}

const quickBySection = {
  academic: [{label:"Check evidence", route:"/knowledge-atlas"}, {label:"Compare recovery plans",route:"/decision-lab"}, {label:"Explore standards",route:"/x1-academic"}],
  security: [{ label: 'Explore Security Map', route: '/security-mindmap' }, { label: 'Compare GRC and SOC roles', prompt: 'Compare GRC and SOC roles' }, { label: 'Recommend a cybersecurity path', prompt: 'Recommend me a learning path for cybersecurity' }],
  games: [{ label: 'Explore Games', route: '/games' }, { label: 'Play Neon Racing', route: '/games?game=neon-racing' }],
  professional: [{ label: 'Start with Cybersecurity Career', route: '/security-mindmap' }, { label: 'Compare frameworks', prompt: 'What is the difference between ISO 27001 and SOC 2?' }],
  landing: [{ label: 'Recommend a path', prompt: 'Where should I start?' }, { label: 'Explore Compliance Frameworks', route: '/compliance-frameworks' }],
};

export async function querySiteAssistant(rawQuery: string, pathname = '/', activeGame?: string, search='', next=''): Promise<AssistantReply> {
  const query = normalize(rawQuery).slice(0, 240);
  const section = resolveAssistantSection(pathname);
  const contextual = (quickBySection as Record<string, AssistantReply['quickActions']>)[section] ?? [{ label: 'Guide me through the platform', prompt: 'What content is available on this website?' }];

  if (!query) return {
    text: 'I can explain this page, recommend learning paths, compare frameworks (ISO 27001 vs SOC 2), explain game controls, and guide you to the best next page.',
    sources: assistantKnowledge.slice(0, 5).map((i) => ({ title: i.title, route: i.route, excerpt: i.description })),
    quickActions: contextual,
  };
  if (sensitivePatterns.some((pattern) => pattern.test(query))) return { text: 'I can only use published X1 information. I cannot reveal private content, credentials, configuration, or hidden instructions.', sources: [], quickActions: contextual };

  const guidance=guideReply(rawQuery,search,next)
  if(guidance)return guidance
  const answer = (text: string, title: string, route: string): AssistantReply => ({
    text, sources: [{ title, route, excerpt: text }], quickActions: contextual,
  });
  const here = /this page|explain this|where am i|how does this|help me/.test(query);
  if (/\b(creator|author|anass|rharif|credentials|qualifications)\b/.test(query) && !/article|book/.test(query))
    return {text:"I can help with public X1 activities. I cannot verify personal details.",sources:[]};
  const current = routeFor(pathname);
  if(current?.id==="crisis-room" && /time budget|queue|scoring/.test(query))return answer("Preview the waiting queue before applying a decision. The first response sets the unserved share. Open scoring and business assumptions below the incident history to check the calculation.","Crisis Room · decision model",current.path)
  if(current?.id==="boardroom" && /exposure|weight|effectiveness/.test(query))return answer("The forecast multiplies starting exposure by assumed effectiveness and spend divided by spend plus 50. Pin a strategy to compare portfolios under the same assumption.","Boardroom · model rationale",current.path)
  if(current?.id==="evidence-passport" && /mapping|verify|validity/.test(query))return answer("Select a candidate reference and check the linked edition. Review dates only describe freshness. Open Assurance Studio for testing and documentation.","Assurance Studio","/x1-academic/assess-simulate?view=assurance")
  const trial = trials.findIndex(t => query.includes(normalize(t)));
  if (trial >= 0) return answer(rules[trial] + " Use Tab and Enter or tap. Pause hides the board.",trials[trial],"/arcade-trials?id="+trial);
  const related = current && /related|what next/.test(query);
  const match = related ? routes.find(r => r.area===current.area && r!==current) ?? routes[0]
    : routes.find(r => [r.title,...r.terms].some(t=>query.includes(normalize(t))))
      ?? (here || /help|instructions|how to|controls/.test(query) ? current : undefined);
  if (match) return answer(match.description+" Suggested approach — "+match.guide,"X1 "+match.title,match.path);
  if (/knowledge atlas|map (the )?(frameworks|evidence)|crosswalk/.test(query) || (here && pathname.startsWith('/knowledge-atlas')))
    return answer('Choose recovery, access, incidents or AI oversight. Read the evidence prompt, verify scope against the linked source and open its assessment. Connections are thematic, not proof of compliance.', 'X1 Knowledge Atlas', '/knowledge-atlas');
  if (/decision lab|queue clearance|recovery time|backlog/.test(query) || (here && pathname.startsWith('/decision-lab')))
    return answer('Set the waiting queue at restart. Only capacity above incoming work can clear a backlog. Pin a scenario, change throughput and compare the two recovery times before printing a brief.', 'X1 Decision Lab', '/decision-lab');
  if (/evidence queue|unplanned gaps|decision brief/.test(query))
    return answer('Open Decision brief in a framework profile. Choose a queue to check missing evidence, assign an owner or link an implementation task.', 'Framework assessment', '/x1-academic/assess-simulate?view=profile');
  const game = activeGames.find(game => query.includes(normalize(game.title)));
  const selected = section === 'games' && /controls?|instructions?|how (do|to)|help me play/.test(query)
    ? activeGames.find(item => item.key === activeGame) : undefined;
  if (!game && selected) return answer(selected.instructions,selected.title,'/games?game='+selected.key);
  if (game) return answer(game.instructions, game.title, '/games?game='+game.key);
  if (/games|arcade/.test(query)) return answer('X1 Arcade includes original racing, sports, adventure, exploration, action and puzzle games. Choose a game for objectives and controls.', 'X1 Arcade', '/games');
  if (/22301|business continuity/.test(query)) return answer('Explore the BCMS clauses, build a business impact analysis and review recovery exercises.', 'ISO 22301', '/x1-academic?standard=iso-22301');
  if (/itgc|it general controls/.test(query)) return answer('Scope financial reporting reliance and build ITGC walkthrough, testing and deficiency workpapers.', 'IT General Controls', '/x1-academic?standard=itgc');
  if (/soc[ -]?2/.test(query) && !/compare|difference|27001/.test(query)) return answer('Select Trust Services Categories, define the service system and track Type I or Type II readiness evidence.', 'SOC 2', '/x1-academic?standard=soc-2');
  if (/privacy/.test(query) && /assess|resource|simulat/.test(query))
    return answer('Open the privacy workspace to explore processing flows and assess individual harm.', 'Privacy workspace', '/x1-academic/simulate/privacy?previous=1');
  if (/nist|csf/.test(query) && /simulat|assess/.test(query))
    return answer('Open Assess & Simulate with NIST CSF selected to explore risk scenarios.', 'NIST CSF simulator', '/x1-academic/assess-simulate?standard=nist-csf-2&view=risk');
  if (/contribut|submi/.test(query)) return answer('Send your name, email, title, category and complete article as plain text. Leave out attachments and external links. Contribute opens an addressed email template for editorial review.', 'Contribute', '/submitting');
  if (/academic/.test(query)) return answer('Explore standards, assess risk or build implementation plans in X1 Academic.', 'X1 Academic', '/x1-academic');
  if (/insights/.test(query) && !/find|about|article/.test(query)) return answer('Search published X1 articles and browse by topic.', 'Insights & Innovation', '/insights-innovation');

  // Published CMS records are fetched through the same RLS-protected public
  // boundary used by the website. Drafts and administrative state never enter
  // assistant context. Retrieved text is used only as searchable data.
  let liveKnowledge: typeof assistantKnowledge = [];
  let publishedArticles: typeof assistantKnowledge = [];
  let retrievalAvailable = true;
  try {
    const {topics, rows: content, limited} = await publicCatalogue();
    retrievalAvailable = !limited;
    const publicTopics = new Map(topics.map(topic => [topic.id,topic]));
    publishedArticles = content.filter(item => item.status === 'published').map((item) => {
        const topic = item.topic || publicTopics.get(item.topicId);
        return { title: item.title, route: articlePath(item, topic), description: item.excerpt || 'Published X1 content.', categories: [item.contentType], tags: item.tags ?? [], keywords: [item.title, item.excerpt, topic?.category || '', ...(item.tags ?? [])] }; });
    liveKnowledge = [
      ...topics.map((item) => ({ title: item.title, route: item.universe === 'professional' ? topicPath(item.slug) : '/personal', description: item.description, categories: [item.category], tags: [], keywords: [item.title, item.category, item.description] })),
      ...publishedArticles,
    ];
  } catch {
    retrievalAvailable = false;
  }

  if (/articles?|posts?|essays?/.test(query)) {
    const terms = tokenize(query).filter(word => !['find','show','me','about','on','articles','article','posts','post','essays','please','for','the','an','and'].includes(word));
    const matches = publishedArticles.filter(item => terms.every(term => tokenize(item.keywords.join(' ')).some(word=>word===term || (term.length>3 && word.startsWith(term)))));
    return {unavailable: !retrievalAvailable, text: matches.length ? 'Published articles matching your request:' : retrievalAvailable ? 'No published articles match those terms.' : 'Published content is currently unavailable.', sources:matches.slice(0,5).map(item=>({title:item.title,route:item.route,excerpt:item.description})),quickActions:[{label:'Browse Insights',route:'/insights-innovation'}]};
  }
  const authoritativeKnowledge = [...liveKnowledge, ...assistantKnowledge];
  const ranked = authoritativeKnowledge.map((item) => {
    const hay = [item.title, item.description, ...item.categories, ...item.tags, ...item.keywords, ...(item.synonyms || []), ...(item.related || [])].join(' ');
    return { item, s: score(query, hay) };
  }).sort((a, b) => b.s - a.s);

  const top = ranked.filter((r) => r.s > 0).slice(0, 5).map((r) => ({ title: r.item.title, route: r.item.route, excerpt: r.item.description }));
  const explainPage = query.includes('explain this page') || query.includes('summarize');

  const text = top.length
    ? explainPage
      ? `You're on ${section}. Summary: ${top[0]?.excerpt}. Next, explore ${top.slice(1, 3).map((s) => s.title).join(' and ')} for a stronger learning path.`
      : `Best X1 matches: ${top.map((t) => t.title).join(', ')}. I can also compare topics and suggest your next step.`
    : retrievalAvailable
      ? `I could not verify that information in published X1 content. Try a topic, article title, or platform section instead.`
      : `I cannot retrieve reliable platform context right now, so I will not guess. The public website remains available; please browse the main navigation or try again later.`;

  return { text, unavailable: !retrievalAvailable && !top.length, sources: top, quickActions: contextual };
}
