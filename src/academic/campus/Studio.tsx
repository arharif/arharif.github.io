import Bench from "./Bench";
import Scope from "./Scope";
import { Atlas, Brief } from "./Reports";
import "./work.css";
export default function Studio({ view }: { view: string }) {
  return view === "scope" ? (
    <Scope />
  ) : view === "brief" ? (
    <Brief />
  ) : view === "atlas" ? (
    <Atlas />
  ) : (
    <Bench validate={view === "evidence"} />
  );
}
