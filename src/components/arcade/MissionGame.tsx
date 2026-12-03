import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { missions, race, type MissionId, type Decision } from './missionCatalogue';
import { createMissionScene, createRaceScene, startRace, stepRace, type Move, type Quality, type RaceSnapshot, type SceneHandle, type WorldInput } from './missionWorld';

export type GameId = MissionId | 'neon-velocity';
const movement: Record<string, Move> = { w:'forward', ArrowUp:'forward', s:'back', ArrowDown:'back', a:'left', ArrowLeft:'left', d:'right', ArrowRight:'right' };
const directions: [Move, string, string][] = [['forward', '↑', 'Forward'], ['left', '←', 'Left'], ['back', '↓', 'Back'], ['right', '→', 'Right']];
const ring = (score: number) => score >= 85 ? 'Distinction' : score >= 65 ? 'Mission qualified' : 'Further practice';
type Result = { score: number; detail: string };
function ping() {
  try {
    const sound = new AudioContext();
    const oscillator = sound.createOscillator(), volume = sound.createGain();
    oscillator.frequency.value = 610;
    volume.gain.setValueAtTime(.045, sound.currentTime);
    volume.gain.exponentialRampToValueAtTime(.001, sound.currentTime + .18);
    oscillator.connect(volume); volume.connect(sound.destination);
    oscillator.onended = () => { void sound.close().catch(() => undefined); };
    oscillator.start(); oscillator.stop(sound.currentTime + .2);
  } catch { /* Audio is optional on restricted devices. */ }
}

export default function MissionGame({ id, onFinish }: { id: GameId; onFinish: (score: number) => void }) {
  const racing = id === 'neon-velocity';
  const mission = racing ? null : missions[id];
  const description = mission ?? race;
  const isEscape = id === 'quantum-escape';
  const [paused, setPaused] = useState(false);
  const [lightweight, setLightweight] = useState(false);
  const [failedWebgl, setFailedWebgl] = useState(false);
  const [quality, setQuality] = useState<Quality>('balanced');
  const [sound, setSound] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [index, setIndex] = useState(0);
  const [nearby, setNearby] = useState(-1);
  const [opened, setOpened] = useState(false);
  const [log, setLog] = useState<{title: string; choice: Decision}[]>([]);
  const [feedback, setFeedback] = useState<Decision | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [resource, setResource] = useState(isEscape ? 3 : (mission?.stations.length ?? 0) + 5);
  const [result, setResult] = useState<Result | null>(null);
  const roundEnded = useRef(false);
  const world = useRef<WorldInput>({keys: new Set(), paused: false, reduced, active: 0});
  const raceState = useRef(startRace());
  const [snapshot, setSnapshot] = useState<RaceSnapshot>(raceState.current);
  const lastGate = useRef(0);
  useEffect(() => {
    if (sound && snapshot.checkpoints > lastGate.current) ping();
    lastGate.current = snapshot.checkpoints;
  }, [sound, snapshot.checkpoints]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const handle = useRef<SceneHandle>();
  const gesture = useRef<{x: number; travelled: number}>();
  const finishRef = useRef(onFinish); finishRef.current = onFinish;
  const environmentPaused = paused || opened || Boolean(result);
  world.current.paused = environmentPaused;
  world.current.active = index;
  world.current.reduced = reduced;
  const textMode = lightweight || failedWebgl;
  const select = (station: number) => { if (station === world.current.active && !world.current.paused) setOpened(true); };
  const finish = (summary: Result) => {
    if (roundEnded.current) return;
    roundEnded.current = true;
    world.current.keys.clear();
    setResult(summary);
    finishRef.current(summary.score);
  };
  function finishRace(state: RaceSnapshot) {
    const points = (state.checkpoints / 6) * 65 + state.integrity * .2 + (state.checkpoints === 6 ? Math.max(0, 15 - state.elapsed / 5) : 0);
    finish({score: Math.round(points), detail: state.checkpoints === 6 ? 'Race completed. Steering through bends and slowing near barriers preserved integrity.' : 'Race ended before all checkpoints. Adjust your line around barriers and manage the remaining time.'});
  }
  useEffect(() => {
    (canvas.current ?? stage.current)?.focus();
  }, [textMode]);
  useEffect(() => {
    const element = canvas.current;
    if (!element || textMode || result) return;
    const contextLost = (event: Event) => { event.preventDefault(); setFailedWebgl(true); };
    element.addEventListener('webglcontextlost', contextLost);
    try {
      handle.current = racing
        ? createRaceScene(element, quality, world.current, raceState.current, setSnapshot, finishRace)
        : createMissionScene(element, id, description.color, mission!.stations.length, quality, world.current, select, setNearby);
    } catch { setFailedWebgl(true); }
    return () => { element.removeEventListener('webglcontextlost', contextLost); handle.current?.dispose(); handle.current = undefined; };
  }, [id, quality, textMode, Boolean(result)]);

  useEffect(() => {
    if (!racing || !textMode || paused || result) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      stepRace(raceState.current, world.current.keys, Math.min((now - last) / 1000, .15));
      last = now;
      setSnapshot({...raceState.current});
      if (raceState.current.ended) finishRace(raceState.current);
    }, 80);
    return () => clearInterval(timer);
  }, [racing, textMode, paused, Boolean(result)]);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, button, summary, a')) return;
      const direction = movement[event.key] ?? movement[event.key.toLowerCase()];
      if (direction && !environmentPaused) { event.preventDefault(); world.current.keys.add(direction); }
      if (event.repeat) return;
      if (event.key.toLowerCase() === 'p' && !opened && !result) setPaused(!paused);
      if (event.key.toLowerCase() === 'e' && !racing) select(textMode ? index : nearby);
      if (!environmentPaused && !racing && (event.key === 'q' || event.key === 'r')) handle.current?.look(event.key === 'q' ? -.3 : .3);
    }
    function keyup(event: KeyboardEvent) {
      const direction = movement[event.key] ?? movement[event.key.toLowerCase()];
      if (direction) world.current.keys.delete(direction);
    }
    const release = () => world.current.keys.clear();
    const visibility = () => { if (document.hidden) { release(); setPaused(true); } };
    window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', release);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [environmentPaused, opened, result, paused, racing, index, nearby, textMode]);

  function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (environmentPaused) return;
    gesture.current = {x: event.clientX, travelled: 0};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
    if (!gesture.current || environmentPaused) return;
    const delta = event.clientX - gesture.current.x;
    gesture.current = {x: event.clientX, travelled: gesture.current.travelled + Math.abs(delta)};
    handle.current?.look(-delta * .008);
  }
  function pointerUp(event: PointerEvent<HTMLCanvasElement>) {
    if (gesture.current && gesture.current.travelled < 7) {
      const bounds = event.currentTarget.getBoundingClientRect();
      handle.current?.select((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    }
    gesture.current = undefined;
  }
  const station = mission?.stations[index];
  const options = station?.decisions.map((choice, optionIndex, all) => all[(optionIndex + index + id.length) % all.length]);
  function choose(choice: Decision) {
    if (!station || feedback) return;
    const selection = [...log, {title: station.title, choice}];
    setLog(selection); setFeedback(choice); setResource(Math.max(0, resource - choice.cost));
    if (sound) ping();
  }
  function advance() {
    if (!mission || !feedback) return;
    if (isEscape && !feedback.score) { setFeedback(null); return; }
    if (index + 1 === mission.stations.length) {
      const performance = log.reduce((sum, row) => sum + row.choice.score, 0);
      const errors = isEscape ? log.filter(row => !row.choice.score).length * 6 + (3 - resource) * 4 : resource === 0 ? 10 : 0;
      finish({score: Math.max(0, Math.round(performance / mission.stations.length - errors)), detail: isEscape ? 'Containment restored and the exit circuit unlocked.' : 'All stations reviewed. Compare your decisions and consequences below.'});
    } else {
      setIndex(index + 1);
      setOpened(false);
    }
    setFeedback(null); setHintUsed(false);
  }
  const gate = [34, 70, 108, 146, 188, 226][snapshot.checkpoints];
  const hazard = [{at:25,lane:'centre'}, {at:59,lane:'right'}, {at:93,lane:'left'}, {at:131,lane:'centre'}, {at:172,lane:'right'}, {at:209,lane:'left'}].find(item => item.at > snapshot.distance);
  return <div className="mission-game">
    <div className="mission-settings">
      {!result && <button disabled={opened} onClick={() => { world.current.keys.clear(); setPaused(!paused); }}>{paused ? 'Resume' : 'Pause'}</button>}
      <label><span>Graphics</span><select value={quality} onChange={e => setQuality(e.target.value as Quality)}><option value="balanced">Balanced</option><option value="performance">Performance</option></select></label>
      <label><input type="checkbox" checked={reduced} onChange={e => setReduced(e.target.checked)} /> Reduced motion</label>
      <label><input type="checkbox" checked={sound} onChange={e => { setSound(e.target.checked); if (e.target.checked) ping(); }} /> Sound</label>
      {!result && !failedWebgl && <button onClick={() => { world.current.keys.clear(); setLightweight(!lightweight); }}>{textMode ? 'Switch to 3D' : 'Switch to text controls'}</button>}
    </div>
    {result ? <section className="mission-debrief" aria-labelledby="mission-result">
      <h3 id="mission-result">{ring(result.score)} · {result.score}/100</h3><p>{result.detail}</p>
      {!!log.length && <ol>{log.map(({title, choice}, i) => <li key={`${title}-${i}`}><strong>{title}</strong><p>{choice.action}</p><p>{choice.consequence}</p></li>)}</ol>}
    </section> : <>
      {racing ? <div className="mission-telemetry" aria-label="Race telemetry">
        <span>Checkpoints <b>{snapshot.checkpoints}/6</b></span><span>Time <b>{snapshot.elapsed.toFixed(1)} s</b></span><span>Speed <b>{Math.round(snapshot.speed * 7)} km/h</b></span><span>Integrity <b>{Math.ceil(snapshot.integrity)}%</b></span>
      </div> : <div className="mission-telemetry" aria-label="Mission telemetry">
        <span>Station <b>{index + 1}/{mission!.stations.length}</b></span><span>Objective <b>{station?.title}</b></span><span>{mission!.resource} <b>{resource}</b></span>
      </div>}
      <div className="mission-stage" ref={stage} tabIndex={textMode ? 0 : undefined}>
        {!textMode && <canvas ref={canvas} aria-label={description.setting} tabIndex={0} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { gesture.current = undefined; }} />}
        {textMode && <section className="mission-text">
          {failedWebgl && <p role="status">3D graphics are unavailable. The mission remains playable with text controls.</p>}
          <h3>{description.setting}</h3>
          {racing ? <p>Next gate {gate ? `${Math.ceil(gate - snapshot.distance)} m` : 'cleared'}. {hazard ? `Barrier ahead in the ${hazard.lane} lane at ${Math.ceil(hazard.at - snapshot.distance)} m.` : 'No barriers ahead.'} Vehicle is {Math.abs(raceState.current.lane) < .85 ? 'centred' : raceState.current.lane < 0 ? 'left of centre' : 'right of centre'}.</p>
            : <p>Open the active station to review its evidence and make a decision.</p>}
        </section>}
        {paused && <div className="mission-overlay"><h3>Paused</h3><button onClick={() => setPaused(false)}>Resume mission</button></div>}
      </div>
      {!opened && !paused && <div className="mission-movement">
        {(racing || !textMode) && <div className="mission-dpad" aria-label={racing ? 'Driving controls' : 'Movement controls'}>
          {directions.map(([key, icon, label]) => <button key={key} type="button" aria-label={racing && key === 'forward' ? 'Accelerate' : racing && key === 'back' ? 'Brake' : label}
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); world.current.keys.add(key); }}
            onPointerUp={() => world.current.keys.delete(key)} onPointerCancel={() => world.current.keys.delete(key)}
            onLostPointerCapture={() => world.current.keys.delete(key)}
            onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') world.current.keys.add(key); }}
            onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') world.current.keys.delete(key); }}
            onBlur={() => world.current.keys.delete(key)}>{icon}</button>)}
        </div>}
        {!racing && !textMode && <div className="mission-camera"><button aria-label="Rotate camera left" onClick={() => handle.current?.look(-.35)}>↶</button><button aria-label="Rotate camera right" onClick={() => handle.current?.look(.35)}>↷</button></div>}
        {!racing && <button onClick={() => select(textMode ? index : nearby)} disabled={!textMode && nearby !== index}>Inspect {station?.title}</button>}
      </div>}
      {opened && station && <section className="mission-station" aria-label={station.title}>
        <p className="mission-asset">{station.asset} · {station.risk}</p><h3>{station.title}</h3><p>{station.signal}</p>
        {!feedback && <div className="mission-choices">{options?.map(choice => <button type="button" key={choice.action} onClick={() => choose(choice)}>{choice.action}</button>)}</div>}
        {isEscape && !feedback && !hintUsed && resource > 0 && <button type="button" onClick={() => { setHintUsed(true); setResource(resource - 1); }}>Use a hint</button>}
        {hintUsed && !feedback && <p role="status">{['Convert every timestamp to UTC before sorting.', 'The digest must match at every position.', 'Choose one eligible person for each distinct role.', 'Use clue C, the last digest digit, and the number of approvers in that order.'][index]}</p>}
        {feedback && <div><p role="status">{feedback.consequence}{feedback.cost > 0 && ` · ${mission!.resource} −${feedback.cost}`}</p><button type="button" onClick={advance}>{isEscape && !feedback.score ? 'Try again' : index + 1 === mission!.stations.length ? 'View debrief' : 'Continue mission'}</button></div>}
      </section>}
    </>}
  </div>;
}
