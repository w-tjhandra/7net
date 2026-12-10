import { useState } from "react";
import { MapPin } from "lucide-react";
import { STATUS_LABEL } from "@/lib/api";
import { DETAIL_PATHS, PROVINCE_PATHS } from "./coverageBoundaries";

const DATASET_PROVINCE_NAMES = {
  "East Java": "Jawa Timur",
  "Central Sulawesi": "Sulawesi Tengah",
};

const normalizeAreaName = (name) =>
  name.replace(/^(kabupaten|kota)\s+/i, "").trim().toLocaleLowerCase("id");

const getStatusColor = (status) => {
  if (status === "aktif" || status === "ftth") return "#FF2E93";
  if (status === "segera") return "#FFC857";
  return "#555078";
};

export const CoverageMap = ({ provinces, focus, onPick }) => {
  const [hover, setHover] = useState(null);
  const selectedProvince = provinces.find((province) => province.name === focus);
  const detail = focus && DETAIL_PATHS[focus];
  const areaStatuses = new Map(
    (selectedProvince?.regencies || []).map((area) => [
      normalizeAreaName(area.name),
      area.status,
    ]),
  );

  return (
    <div className="relative hud-panel signal-map overflow-hidden p-3" data-testid="coverage-map">
      <div className="flex items-center justify-between gap-3 px-2 pb-2 font-hud text-[11px] text-[#C9B8E8]">
        <span>{focus ? `REGIONAL GRID · ${focus.toUpperCase()}` : "NETWORK MAP · COVERAGE GRID"}</span>
        {focus && (
          <button
            type="button"
            className="shrink-0 text-[#00E5D4] hover:underline"
            onClick={() => onPick(null)}
            data-testid="coverage-map-reset"
          >
            ZOOM OUT
          </button>
        )}
      </div>
      <div className="signal-sweep" aria-hidden="true" />
      <svg
        viewBox={detail ? "0 0 1000 600" : "0 0 1000 520"}
        className="relative z-[2] h-auto w-full"
        role="group"
        aria-label={detail ? `Peta batas wilayah ${focus}` : "Peta batas provinsi Indonesia"}
      >
        <defs>
          <filter id="coverage-map-glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id="coverage-map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M32 0H0V32" fill="none" stroke="rgba(0,229,212,0.12)" />
          </pattern>
        </defs>
        <rect width="1000" height={detail ? 600 : 520} fill="url(#coverage-map-grid)" />

        {detail ? (
          <g fillRule="evenodd">
            <path
              d={detail.province}
              fill="#1A0B3B"
              stroke={selectedProvince?.status === "segera" ? "#FFC857" : "#4D4380"}
              strokeWidth="2"
            />
            {detail.regencies.map((area) => {
              const status = areaStatuses.get(normalizeAreaName(area.name));
              const active = status === "aktif" || status === "ftth";
              return (
                <path
                  key={area.name}
                  d={area.path}
                  fill={getStatusColor(status)}
                  fillOpacity={active ? "0.78" : status === "segera" ? "0.48" : "0.16"}
                  stroke={active ? "#00E5D4" : status === "segera" ? "#FFC857" : "#555078"}
                  strokeWidth={active ? "2" : "1"}
                  className={status === "segera" ? "blink" : ""}
                  onMouseEnter={() => setHover({ kind: "area", name: area.name, status })}
                  onMouseLeave={() => setHover(null)}
                  data-testid={`coverage-map-area-${normalizeAreaName(area.name).replace(/\s+/g, "-")}`}
                >
                  <title>
                    {area.name} · {status ? STATUS_LABEL[status] : "Status coverage belum tersedia"}
                  </title>
                </path>
              );
            })}
          </g>
        ) : (
          <g fillRule="evenodd">
            {PROVINCE_PATHS.map((region) => {
              const name = DATASET_PROVINCE_NAMES[region.name];
              const province = provinces.find((item) => item.name === name);
              const interactive = Boolean(province);
              const color = getStatusColor(province?.status);
              const [cx, cy] = region.center;
              return (
                <g
                  key={region.name}
                  className={interactive ? "cursor-pointer" : ""}
                  onClick={interactive ? () => onPick(province.name) : undefined}
                  onMouseEnter={interactive ? () => setHover({ kind: "province", item: province }) : undefined}
                  onMouseLeave={interactive ? () => setHover(null) : undefined}
                  onFocus={interactive ? () => setHover({ kind: "province", item: province }) : undefined}
                  onBlur={interactive ? () => setHover(null) : undefined}
                  onKeyDown={
                    interactive
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onPick(province.name);
                          }
                        }
                      : undefined
                  }
                  tabIndex={interactive ? 0 : undefined}
                  role={interactive ? "button" : undefined}
                  aria-label={interactive ? `${province.name}: ${STATUS_LABEL[province.status]}` : undefined}
                  data-testid={
                    interactive
                      ? `coverage-map-region-${province.name.toLowerCase().replace(/\s+/g, "-")}`
                      : undefined
                  }
                >
                  <path
                    d={region.path}
                    fill="#1A0B3B"
                    fillOpacity="0.78"
                    stroke={interactive ? color : "#33328A"}
                    strokeWidth={interactive ? "2.5" : "1"}
                    filter={interactive ? "url(#coverage-map-glow)" : undefined}
                  >
                    {interactive && (
                      <title>
                        {province.name} · {STATUS_LABEL[province.status]}
                      </title>
                    )}
                  </path>
                  {interactive && (
                    <g aria-hidden="true">
                      <circle cx={cx} cy={cy} r="4" fill="#fff" filter="url(#coverage-map-glow)" />
                      <text
                        x={cx + 9}
                        y={cy - 7}
                        fill="#fff"
                        fontSize="12"
                        fontFamily="Orbitron, sans-serif"
                        fontWeight="700"
                        paintOrder="stroke"
                        stroke="#0B0420"
                        strokeWidth="3"
                      >
                        {province.name.toUpperCase()}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        )}
      </svg>

      <div className="relative z-[2] mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 px-2 text-[10px] text-[#C9B8E8]">
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full bg-[#FF2E93]" />Aktif
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full bg-[#FFC857]" />Segera
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="h-2 w-2 rounded-full border border-[#777296] bg-[#1A0B3B]" />Batas wilayah
        </span>
        {detail && !selectedProvince?.regencies?.length && (
          <span className="basis-full text-[#FFC857]">Detail status per kabupaten/kota belum tersedia.</span>
        )}
        {detail && (
          <span className="basis-full">
            Warna menunjukkan status yang tercatat; area tanpa status belum dapat dipastikan.
          </span>
        )}
      </div>

      {hover && (
        <div className="absolute bottom-14 left-4 z-[3] hud-panel px-3 py-2 text-sm" data-testid="coverage-map-tooltip">
          <MapPin className="mr-1 inline h-4 w-4 text-[#FF2E93]" />
          {hover.kind === "province"
            ? `${hover.item.name} · ${STATUS_LABEL[hover.item.status]} · ${hover.item.regencies?.length || 0} kota/kab`
            : `${hover.name} · ${hover.status ? STATUS_LABEL[hover.status] : "Status coverage belum tersedia"}`}
        </div>
      )}

      <p className="relative z-[2] mt-3 px-2 text-[9px] leading-relaxed text-[#9B8CBF]">
        Batas provinsi:{" "}
        <a
          className="underline hover:text-white"
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap contributors / Wambacher
        </a>{" "}
        via{" "}
        <a
          className="underline hover:text-white"
          href="https://www.geoboundaries.org/"
          target="_blank"
          rel="noreferrer"
        >
          geoBoundaries
        </a>{" "}
        (
        <a
          className="underline hover:text-white"
          href="https://opendatacommons.org/licenses/odbl/1-0/"
          target="_blank"
          rel="noreferrer"
        >
          ODbL 1.0
        </a>
        ). Batas kabupaten/kota: BPS, WFP, OCHA / geoBoundaries ADM2 (2020,{" "}
        <a
          className="underline hover:text-white"
          href="https://creativecommons.org/licenses/by/3.0/igo/"
          target="_blank"
          rel="noreferrer"
        >
          CC BY 3.0 IGO
        </a>
        ).
      </p>
    </div>
  );
};
