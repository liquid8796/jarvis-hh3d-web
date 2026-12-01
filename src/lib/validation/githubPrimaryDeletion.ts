/** Stable client/server description of all registry rows covered by one account-removal confirmation. */
export function githubPrimaryOwnerGroupFingerprint(
  stations: readonly { owner: string; repo: string; githubId?: number; primaryDeferred?: boolean; workerId?: string }[],
  owner: string,
): string {
  return stations
    .filter((station) => station.owner.toLowerCase() === owner.toLowerCase())
    .map((station) => `${station.owner}/${station.repo}#${station.primaryDeferred === true ? "deferred:" + (station.workerId ?? "?") : station.githubId ?? "?"}`.toLowerCase())
    .sort()
    .join("\n");
}
