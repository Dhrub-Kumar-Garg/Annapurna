import type {
  ClusterInfo,
  EvidenceRecord,
  PlotState,
  PostFrostState,
  WeatherSummary,
} from '../types/api'

export interface PmfbyPrintPacketProps {
  cluster: ClusterInfo | null | undefined
  selectedPlot: PlotState | null
  weatherSummary: WeatherSummary | null | undefined
  postFrost: PostFrostState | null | undefined
  evidenceRecords: EvidenceRecord[]
}

export function PmfbyPrintPacket({
  cluster,
  selectedPlot,
  weatherSummary,
  postFrost,
  evidenceRecords,
}: PmfbyPrintPacketProps) {
  const latestEvidence =
    evidenceRecords.find((r) => r.plot_id === selectedPlot?.id) ??
    evidenceRecords[0] ??
    null

  const generatedSourceIso =
    latestEvidence?.captured_at ??
    cluster?.evaluated_at ??
    postFrost?.frost_event_iso ??
    '2026-12-16T04:00:00+05:30'

  const generatedAt = new Date(generatedSourceIso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <article
      aria-label="Printable PMFBY Frost Damage Packet"
      className="print-only bg-white p-2 text-slate-950"
    >
      {/* Formal Header */}
      <header className="border-b-2 border-slate-900 pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Pradhan Mantri Fasal Bima Yojana (PMFBY) — Field Evidence Dossier
            </p>
            <h1 className="mt-0.5 text-lg font-extrabold text-slate-950">
              PalaGuard — 72-Hour Frost Damage &amp; PMFBY Intimation Packet
            </h1>
          </div>
          <div className="text-right text-[11px]">
            <div className="font-bold">Cluster: {cluster?.id ?? 'bharatpur-01'}</div>
            <div>Generated: {generatedAt}</div>
          </div>
        </div>
      </header>

      {/* Farmer & Plot Details */}
      <section className="mt-3 rounded border border-slate-400 p-3">
        <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wide text-slate-800">
          1. Farmer &amp; Topographic Plot Details (Copernicus GLO-90 DEM)
        </h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
          <div>
            <span className="font-bold">Farmer Name:</span>{' '}
            {selectedPlot
              ? `${selectedPlot.farmer_name_hi} (${selectedPlot.farmer_name_en})`
              : '—'}
          </div>
          <div>
            <span className="font-bold">Village Cluster:</span>{' '}
            {cluster
              ? `${cluster.name_hi} / ${cluster.name_en}`
              : 'कुम्हेर क्लस्टर, भरतपुर / Kumher Cluster, Bharatpur'}
          </div>
          <div>
            <span className="font-bold">Plot ID &amp; Crop:</span>{' '}
            {selectedPlot
              ? `${selectedPlot.id} — ${selectedPlot.crop_label_hi} / ${selectedPlot.crop_label_en}`
              : '—'}
          </div>
          <div>
            <span className="font-bold">Plot GPS (Lat, Lon):</span>{' '}
            {latestEvidence
              ? `${latestEvidence.lat.toFixed(5)}, ${latestEvidence.lon.toFixed(5)}`
              : selectedPlot
                ? `${selectedPlot.lat.toFixed(5)}, ${selectedPlot.lon.toFixed(5)}`
                : '27.21520, 77.50300'}
          </div>
          <div>
            <span className="font-bold">Elevation (90 m DEM):</span>{' '}
            {selectedPlot ? `${selectedPlot.elevation_m.toFixed(1)} m` : '—'}
          </div>
          <div>
            <span className="font-bold">Terrain Position Index (TPI):</span>{' '}
            {selectedPlot
              ? `${selectedPlot.tpi_m > 0 ? `+${selectedPlot.tpi_m.toFixed(1)}` : selectedPlot.tpi_m.toFixed(1)} m`
              : '—'}
          </div>
        </div>
      </section>

      {/* Meteorological Evidence Box */}
      <section className="mt-3 rounded border border-slate-400 p-3">
        <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wide text-slate-800">
          2. Meteorological &amp; Radiative Canopy Frost Evidence
        </h2>
        <div className="grid grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
          <div>
            <span className="font-bold">Station 2m Air Temp:</span>{' '}
            {weatherSummary
              ? `${weatherSummary.standard_app_temp_c.toFixed(1)}°C`
              : '4.0°C'}
          </div>
          <div>
            <span className="font-bold">Est. Canopy Min Temp:</span>{' '}
            {selectedPlot
              ? `${selectedPlot.min_canopy_c.toFixed(1)}°C`
              : `${weatherSummary?.lowest_canopy_c.toFixed(1) ?? '-0.7'}°C`}
          </div>
          <div>
            <span className="font-bold">Risk Tier:</span>{' '}
            {selectedPlot?.risk_level ?? 'RED'}
          </div>
          <div>
            <span className="font-bold">Low Cloud Cover:</span>{' '}
            {weatherSummary
              ? `${weatherSummary.cloud_cover_low_pct.toFixed(0)}%`
              : '4%'}
          </div>
          <div>
            <span className="font-bold">10m Wind Speed:</span>{' '}
            {weatherSummary
              ? `${weatherSummary.wind_speed_10m_kmh.toFixed(1)} km/h`
              : '2.1 km/h'}
          </div>
          <div>
            <span className="font-bold">2m Dew Point:</span>{' '}
            {weatherSummary
              ? `${weatherSummary.dew_point_2m_c.toFixed(1)}°C`
              : '-0.9°C'}
          </div>
          <div className="col-span-2">
            <span className="font-bold">Telemetry Source:</span>{' '}
            {weatherSummary?.source ?? 'Open-Meteo + Copernicus TPI'}
          </div>
          <div>
            <span className="font-bold">Frost Event Time:</span>{' '}
            {postFrost?.frost_event_iso ?? '2026-12-16T04:00:00+05:30'}
          </div>
        </div>
      </section>

      {/* Geotagged Field Photo Box */}
      <section className="mt-3 rounded border border-slate-400 p-3">
        <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wide text-slate-800">
          3. Geotagged Field Damage Photograph
        </h2>
        {latestEvidence ? (
          <div className="flex items-start gap-4 text-xs">
            <img
              src={latestEvidence.photo_url}
              alt="Geotagged crop frost damage"
              className="max-h-44 max-w-[240px] rounded border border-slate-400 object-contain"
            />
            <div className="space-y-1">
              <div>
                <span className="font-bold">Evidence ID:</span>{' '}
                {latestEvidence.evidence_id}
              </div>
              <div>
                <span className="font-bold">Captured At:</span>{' '}
                {latestEvidence.captured_at}
              </div>
              <div>
                <span className="font-bold">GPS Coordinates:</span>{' '}
                {latestEvidence.lat.toFixed(5)}, {latestEvidence.lon.toFixed(5)}
              </div>
              <div>
                <span className="font-bold">Recorded Canopy / 2m Air:</span>{' '}
                {latestEvidence.recorded_canopy_c}°C /{' '}
                {latestEvidence.recorded_station_c}°C
              </div>
              <div>
                <span className="font-bold">PMFBY 72h Deadline:</span>{' '}
                {latestEvidence.pmfby_deadline_iso}
              </div>
              <div>
                <span className="font-bold">Farmer Notes:</span>{' '}
                {latestEvidence.notes}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex h-24 items-center justify-center rounded border border-dashed border-slate-400 text-xs text-slate-600">
            No geotagged photograph attached yet — capture via PalaGuard Damage tab before submitting to CSC / surveyor.
          </div>
        )}
      </section>

      {/* Written Insurer Verification Checklist */}
      <section className="mt-3 rounded border border-slate-400 p-3">
        <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wide text-slate-800">
          4. Written Insurer Verification &amp; Protocol Checklist
        </h2>
        <ul className="space-y-1.5 text-xs">
          <li>
            [ ] Reported on Crop Insurance App / pmfby.gov.in / 14447 within 72 hours
            (Ref / Docket #: ________________________)
          </li>
          <li>
            [ ] Requested written confirmation from insurer on state-notified localized
            frost peril vs. area-yield shortfall coverage in district
          </li>
          <li>
            [ ] 7-day no-pruning protocol acknowledged (do not cut scorched outer leaves
            until frost window clears and field survey completes)
          </li>
        </ul>
      </section>

      {/* Formal Sign-Off Footer */}
      <footer className="mt-4 flex items-end justify-between border-t border-slate-300 pt-3 text-[11px] text-slate-700">
        <div>
          <div>
            <span className="font-bold">PMFBY Helpline:</span>{' '}
            {postFrost?.helpline_primary ?? '14447'} |{' '}
            <span className="font-bold">Secondary Toll-Free:</span>{' '}
            {postFrost?.helpline_secondary ?? '1800-200-7710'}
          </div>
          <div>Generated offline-ready by PalaGuard — पाला सुरक्षा</div>
        </div>
        <div className="text-right">
          <div className="mb-4 border-b border-slate-500 w-44" />
          <div>Farmer / CSC Operator Signature</div>
        </div>
      </footer>
    </article>
  )
}
