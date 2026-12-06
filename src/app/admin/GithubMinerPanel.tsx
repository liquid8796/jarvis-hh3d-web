import type { StationView } from "@/app/actions/githubStations";

export function GithubMinerPanel({ stations }: { stations: StationView[] }) {
  const miners = stations.filter((station) => station.purpose === "miner");
  return (
    <section className="card card-hairline p-4 sm:p-5" aria-labelledby="github-miner-title">
      <h2 id="github-miner-title" className="h-display text-lg font-semibold text-gilded">Miner</h2>
      <p className="mt-1 text-xs text-[var(--color-mist)]">{miners.length} kho GitHub loại Miner</p>
      {miners.length === 0 ? (
        <p className="py-10 text-center text-sm text-[var(--color-mist)]">Chưa có kho GitHub loại Miner.</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          {miners.map((station) => (
            <article key={station.slug} className="min-w-0 rounded-xl border border-[rgba(232,194,92,0.18)] p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-all font-mono font-semibold">{station.slug}</h3>
                  <p className="mt-1 text-xs text-[var(--color-mist)]">
                    {station.primaryDeferred ? "Repo chính đang hoãn" : station.enabled ? "Đang bật trong sổ" : "Đang tắt trong sổ"}
                    {" · "}{station.companionRepos.length} kho phụ
                  </p>
                </div>
                {!station.primaryDeferred && (
                  <a
                    className="btn btn-ghost px-3 py-1.5 text-xs"
                    href={"https://github.com/" + encodeURIComponent(station.owner) + "/" + encodeURIComponent(station.repo)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Mở kho GitHub
                  </a>
                )}
              </div>
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div><dt className="text-[var(--color-mist)]">WORKER_ID</dt><dd className="mt-0.5 break-all font-mono">{station.workerId || "Chưa ghi nhận"}</dd></div>
                <div><dt className="text-[var(--color-mist)]">Tệp workflow</dt><dd className="mt-0.5 break-all font-mono">{station.workflowFile || "Chưa ghi nhận"}</dd></div>
              </dl>
              {station.lastPingAt && (
                <p className="mt-3 text-xs text-[var(--color-mist)]">
                  Kiểm tra gần nhất: {new Date(station.lastPingAt).toLocaleString("vi-VN")}
                </p>
              )}
              {station.lastPingNote && (
                <p className={"mt-1 break-words text-xs " + (station.lastPingOk === false ? "text-[#f2a0a0]" : "text-[var(--color-mist)]")}>
                  {station.lastPingNote}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
