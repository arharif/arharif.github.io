import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useProject } from '../console/context';
import { auditCases, continuityExercise, enterpriseTools, isEnterpriseFramework, recordFindings, trustCategories } from './workpapers';
import './practice.css';

export default function Practice() {
  const { project, change, notify } = useProject();
  const framework = project.framework;
  const [tab, setTab] = useState('');
  const [editing, setEditing] = useState<{ id: string; values: string[] } | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  if (!isEnterpriseFramework(framework)) return null;
  const tools = enterpriseTools[framework];
  const active = tools.find(item => item.id === tab) ?? tools[0];
  const records = project.workpapers.filter(row => row.tool === active.id);
  const values = editing?.values ?? [];
  const update = (index: number, value: string) => {
    if (!editing) return;
    const next = active.fields.map((_,i) => i === index ? value : values[i] ?? '');
    setEditing({...editing,values:next});
  };
  const finding = recordFindings(active.id, values);
  const results = project.workpapers.map(row => recordFindings(row.tool,row.values));
  const gaps = results.filter(result => result && !result.includes('both meet target')).length;
  const recoveryMetrics = project.workpapers.filter(row => row.tool === 'exercise' && row.values.slice(4,8).length === 4 && row.values.slice(4,8).every(Boolean));
  const recoveryMet = recoveryMetrics.filter(row => Number(row.values[5]) <= Number(row.values[4]) && Number(row.values[7]) <= Number(row.values[6])).length;
  const auditTests = project.workpapers.filter(row => row.tool === 'testing');
  const socTests = project.workpapers.filter(row => row.tool === 'effectiveness');
  function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || !values[0]?.trim()) return;
    if (!project.workpapers.some(row => row.id === editing.id) && project.workpapers.length >= 500) { notify('This project has reached its 500-workpaper limit.'); return; }
    const record = {id: editing.id, tool: active.id, values, updated: new Date().toISOString().slice(0,10)};
    change(previous => ({...previous,workpapers: [...previous.workpapers.filter(row => row.id !== record.id),record]}));
    setEditing(null);
    notify('Workpaper saved.');
  }
  return <section className="xc-practice" aria-labelledby="practice-title">
    <h2 id="practice-title">Practitioner workpapers</h2>
    <p>Save scoped records in this project. Use the control assessment for current and target ratings, evidence status and gaps.</p>
    <dl className="xc-practice-metrics" aria-label="Workpaper dashboard">
      <div><dt>Workpapers</dt><dd>{project.workpapers.length}</dd></div>
      <div><dt>Review observations</dt><dd>{gaps}</dd></div>
      {framework === 'iso-22301' && <div><dt>Exercises meeting both recovery targets</dt><dd>{recoveryMet} of {recoveryMetrics.length}</dd></div>}
      {framework === 'itgc' && <div><dt>Operating test exceptions</dt><dd>{auditTests.filter(row => row.values[3] === 'Exception').length} of {auditTests.length}</dd></div>}
      {framework === 'soc-2' && <div><dt>Period test exceptions</dt><dd>{socTests.filter(row => row.values[4] === 'Exception').length} of {socTests.length}</dd></div>}
    </dl>
    <nav aria-label="Assessment destinations"><Link to={`/x1-academic/assess-simulate?standard=${framework}&view=profile`}>Control assessment</Link><Link to={`/x1-academic/assess-simulate?standard=${framework}&view=executive`}>Executive dashboard</Link><Link to={`/x1-academic/implement-plan?standard=${framework}&view=planner`}>Implementation roadmap</Link></nav>
    {framework === 'soc-2' && <fieldset className="xc-practice-categories"><legend>Trust Services Categories</legend>
      <label><input type="checkbox" checked disabled/> Security (Common Criteria)</label>
      {trustCategories.map(([id,label]) => <label key={id}><input type="checkbox" checked={project.trustCategories.includes(id)} onChange={e => {
        const checked = e.target.checked;
        change(previous => ({...previous,trustCategories:checked ? [...previous.trustCategories,id] : previous.trustCategories.filter(item => item !== id)}));
      }}/>{label}</label>)}
    </fieldset>}
    <label className="xc-practice-select">Workpaper type<select value={active.id} onChange={event => {setTab(event.target.value);setEditing(null);}}>{tools.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
    <article className="xc-practice-tool">
      <h3>{active.title}</h3><p>{active.guidance}</p>
      {!editing && <button type="button" onClick={() => setEditing({id:crypto.randomUUID(),values:[]})}>Add workpaper</button>}
      {editing && <form onSubmit={save}>
        <div className="xc-practice-fields">{active.fields.map((field,index) => <label key={field.label}>{field.label}
          {field.type === 'note' ? <textarea maxLength={2500} value={values[index] ?? ''} onChange={e => update(index,e.target.value)}/>
            : field.type === 'select' ? <select value={values[index] ?? ''} onChange={e => update(index,e.target.value)}><option value="">Select</option>{field.options?.map(option => <option key={option}>{option}</option>)}</select>
            : <input type={field.type ?? 'text'} min={field.type === 'number' ? 0 : undefined} max={field.label.includes('(%)') ? 100 : undefined} step={field.type === 'number' ? 'any' : undefined} required={index === 0} maxLength={240} value={values[index] ?? ''} onChange={e => update(index,e.target.value)}/>}
          {field.help && <small>{field.help}</small>}
        </label>)}</div>
        {finding && <p role="status">{finding}</p>}
        <div><button type="submit">Save workpaper</button><button type="button" onClick={() => setEditing(null)}>Cancel</button></div>
      </form>}
      {records.length > 0 && <ul className="xc-practice-records">{records.map(row => <li key={row.id}>
        <div><strong>{row.values[0]}</strong><span>{row.updated}</span><button aria-label={`Edit ${row.values[0]}`} onClick={() => setEditing({id:row.id,values:row.values})}>Edit</button></div>
        {recordFindings(row.tool,row.values) && <p>{recordFindings(row.tool,row.values)}</p>}
        <details><summary>View fields</summary><dl>{row.values.map((value,index) => value && active.fields[index] && <div key={active.fields[index].label}><dt>{active.fields[index].label}</dt><dd>{value}</dd></div>)}</dl></details>
      </li>)}</ul>}
    </article>
    {framework === 'iso-22301' && <details className="xc-practice-tool"><summary>Crisis management exercise</summary><p>{continuityExercise.question}</p>
      <div className="xc-practice-choice">{continuityExercise.options.map(([choice],index) => <button key={choice} onClick={() => setAnswer(index)} aria-pressed={answer === index}>{choice}</button>)}</div>
      {answer !== null && <p role="status">{continuityExercise.options[answer][1]}</p>}
    </details>}
    {framework === 'itgc' && <details className="xc-practice-tool"><summary>Illustrative case studies</summary><dl>{auditCases.map(([industry,example]) => <div key={industry}><dt>{industry}</dt><dd>{example}</dd></div>)}</dl></details>}
    {framework === 'soc-2' && <p>X1 workpapers support internal readiness. A qualified CPA performs the independent SOC 2 examination.</p>}
  </section>;
}
