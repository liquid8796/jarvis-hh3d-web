import type { StationView } from "@/app/actions/githubStations";
import { GithubStationPanel } from "./GithubStationPanel";

export function GithubMinerPanel({ stations }: { stations: StationView[] }) {
  return <GithubStationPanel stations={stations} purpose="miner" />;
}
