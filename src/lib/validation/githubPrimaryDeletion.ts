/** One versioned, transport-stable confirmation for the selected registry row. */
export function githubPrimaryStationFingerprint(
  station: { owner: string; repo: string; githubId?: number; primaryDeferred?: boolean; workerId?: string; purpose?: string },
): string {
  return JSON.stringify([
    "github-primary-station-v1",
    station.owner.toLowerCase(),
    station.repo.toLowerCase(),
    station.purpose ?? "worker",
    station.primaryDeferred === true,
    station.githubId ?? null,
    station.workerId ?? "",
  ]);
}
