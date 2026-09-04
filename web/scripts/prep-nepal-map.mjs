// One-off prep script: raw district GeoJSON -> static SVG paths for the app.
// Run manually: node scripts/prep-nepal-map.mjs
// Output is checked in (src/lib/nepal-map/districts.generated.ts); this script
// and its d3-geo/topojson devDependencies are never imported by the app itself.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { geoMercator, geoPath } from "d3-geo";
import { topology } from "topojson-server";
import { presimplify, simplify } from "topojson-simplify";
import { feature } from "topojson-client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(
  readFileSync(path.join(__dirname, "data/nepal-districts.raw.geojson"), "utf8")
);

// Slugify "Nawalparasi East" -> "nawalparasi-east"
function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

// The official 2020 boundary dataset uses each split district's newer standalone
// name (Nawalpur / Parasi) instead of the "Nawalparasi East/West" naming this app's
// facts data already uses — normalize so slugs stay stable.
const DISTRICT_NAME_OVERRIDES = {
  Nawalpur: "Nawalparasi East",
  Parasi: "Nawalparasi West",
};

// Preserve shared borders between adjacent districts while simplifying, via topojson.
const topo = topology({ districts: raw });
const presimplified = presimplify(topo);
const simplified = simplify(presimplified, 0.00006);
const simplifiedGeo = feature(simplified, simplified.objects.districts);

const WIDTH = 800;
const HEIGHT = 500;
const projection = geoMercator().fitSize([WIDTH, HEIGHT], simplifiedGeo);
const pathGen = geoPath(projection);

const DISTRICT_PATHS = simplifiedGeo.features.map((f) => {
  const nameEn = DISTRICT_NAME_OVERRIDES[f.properties.DIST_EN] ?? f.properties.DIST_EN;
  const province = Number(f.properties.ADM1_EN);
  const d = pathGen(f);
  const centroid = pathGen.centroid(f);
  return {
    slug: slugify(nameEn),
    nameEn,
    province,
    d,
    centroid: [Math.round(centroid[0] * 100) / 100, Math.round(centroid[1] * 100) / 100],
  };
});

DISTRICT_PATHS.sort((a, b) => a.nameEn.localeCompare(b.nameEn));

// Nepal's major Himalayan peaks — [lat, lon], reprojected into the same SVG
// space as the districts. The 8 eight-thousanders plus the next tier of
// well-known named peaks across every range from far-west to far-east, so
// the "Peaks" layer reads as the whole Himalaya, not just the tallest 8.
const PEAKS_RAW = [
  // Eight-thousanders
  { slug: "everest", nameEn: "Mount Everest", lat: 27.9881, lon: 86.925, elevationM: 8849 },
  { slug: "kanchenjunga", nameEn: "Kanchenjunga", lat: 27.7025, lon: 88.1475, elevationM: 8586 },
  { slug: "lhotse", nameEn: "Lhotse", lat: 27.9617, lon: 86.9333, elevationM: 8516 },
  { slug: "makalu", nameEn: "Makalu", lat: 27.8897, lon: 87.0889, elevationM: 8485 },
  { slug: "cho-oyu", nameEn: "Cho Oyu", lat: 28.0942, lon: 86.6608, elevationM: 8188 },
  { slug: "dhaulagiri", nameEn: "Dhaulagiri", lat: 28.6967, lon: 83.4931, elevationM: 8167 },
  { slug: "manaslu", nameEn: "Manaslu", lat: 28.5497, lon: 84.5597, elevationM: 8163 },
  { slug: "annapurna", nameEn: "Annapurna I", lat: 28.596, lon: 83.8203, elevationM: 8091 },
  // Far west (Api-Saipal / Kanjiroba Himal)
  { slug: "api", nameEn: "Api", lat: 30.0128, lon: 80.9375, elevationM: 7132 },
  { slug: "saipal", nameEn: "Saipal", lat: 29.9411, lon: 81.2417, elevationM: 7031 },
  { slug: "kanjiroba", nameEn: "Kanjiroba", lat: 29.3667, lon: 82.5833, elevationM: 6883 },
  // Dhaulagiri massif neighbours
  { slug: "churen-himal", nameEn: "Churen Himal", lat: 28.9078, lon: 83.1461, elevationM: 7371 },
  { slug: "putha-hiunchuli", nameEn: "Putha Hiunchuli", lat: 28.9236, lon: 83.1656, elevationM: 7246 },
  // Annapurna massif
  { slug: "annapurna-2", nameEn: "Annapurna II", lat: 28.5333, lon: 84.1225, elevationM: 7937 },
  { slug: "annapurna-3", nameEn: "Annapurna III", lat: 28.5883, lon: 83.9736, elevationM: 7555 },
  { slug: "annapurna-4", nameEn: "Annapurna IV", lat: 28.5722, lon: 83.9917, elevationM: 7525 },
  { slug: "annapurna-south", nameEn: "Annapurna South", lat: 28.5342, lon: 83.8197, elevationM: 7219 },
  { slug: "machapuchare", nameEn: "Machapuchare", lat: 28.4981, lon: 83.9469, elevationM: 6993 },
  { slug: "nilgiri", nameEn: "Nilgiri", lat: 28.7167, lon: 83.8, elevationM: 7061 },
  { slug: "tilicho", nameEn: "Tilicho Peak", lat: 28.6667, lon: 83.7833, elevationM: 7134 },
  { slug: "tukuche", nameEn: "Tukuche Peak", lat: 28.7, lon: 83.6167, elevationM: 6920 },
  { slug: "himlung", nameEn: "Himlung Himal", lat: 28.65, lon: 84.35, elevationM: 7126 },
  { slug: "kang-guru", nameEn: "Kang Guru", lat: 28.6667, lon: 84.35, elevationM: 6981 },
  // Manaslu / Ganesh region
  { slug: "himalchuli", nameEn: "Himalchuli", lat: 28.4406, lon: 84.635, elevationM: 7893 },
  { slug: "ngadi-chuli", nameEn: "Ngadi Chuli", lat: 28.4964, lon: 84.6167, elevationM: 7871 },
  { slug: "ganesh-himal", nameEn: "Ganesh Himal", lat: 28.3833, lon: 85.1333, elevationM: 7422 },
  // Langtang / Rolwaling
  { slug: "langtang-lirung", nameEn: "Langtang Lirung", lat: 28.2597, lon: 85.6947, elevationM: 7227 },
  { slug: "dorje-lakpa", nameEn: "Dorje Lakpa", lat: 28.1667, lon: 85.8333, elevationM: 6966 },
  { slug: "gaurishankar", nameEn: "Gaurishankar", lat: 27.9214, lon: 86.3439, elevationM: 7181 },
  { slug: "numbur", nameEn: "Numbur", lat: 27.8167, lon: 86.3333, elevationM: 6959 },
  // Khumbu
  { slug: "nuptse", nameEn: "Nuptse", lat: 27.9614, lon: 86.8825, elevationM: 7861 },
  { slug: "gyachung-kang", nameEn: "Gyachung Kang", lat: 27.9611, lon: 86.7469, elevationM: 7952 },
  { slug: "pumori", nameEn: "Pumori", lat: 27.9581, lon: 86.8386, elevationM: 7161 },
  { slug: "ama-dablam", nameEn: "Ama Dablam", lat: 27.8617, lon: 86.8617, elevationM: 6812 },
  { slug: "cholatse", nameEn: "Cholatse", lat: 27.9139, lon: 86.7267, elevationM: 6440 },
  // Makalu-Barun / far east
  { slug: "baruntse", nameEn: "Baruntse", lat: 27.8564, lon: 86.9536, elevationM: 7129 },
  { slug: "chamlang", nameEn: "Chamlang", lat: 27.8481, lon: 87.1131, elevationM: 7319 },
  { slug: "jannu", nameEn: "Jannu", lat: 27.7139, lon: 88.0489, elevationM: 7710 },
];

const PEAK_MARKERS = PEAKS_RAW.map((p) => {
  const [x, y] = projection([p.lon, p.lat]);
  return {
    slug: p.slug,
    nameEn: p.nameEn,
    elevationM: p.elevationM,
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
  };
});

const out = `// GENERATED by scripts/prep-nepal-map.mjs — do not edit by hand.
// Static SVG geometry for the Nepal map. Bilingual names + GK facts live in
// the \`nepal_facts\` DB table (admin-editable), joined by \`slug\`.

export type DistrictPath = {
  slug: string;
  nameEn: string;
  province: number;
  d: string;
  centroid: [number, number];
};

export type PeakMarker = {
  slug: string;
  nameEn: string;
  elevationM: number;
  x: number;
  y: number;
};

export const NEPAL_MAP_VIEWBOX = "0 0 ${WIDTH} ${HEIGHT}";

export const DISTRICT_PATHS: DistrictPath[] = ${JSON.stringify(DISTRICT_PATHS, null, 2)};

export const PEAK_MARKERS: PeakMarker[] = ${JSON.stringify(PEAK_MARKERS, null, 2)};
`;

const outPath = path.join(__dirname, "../src/lib/nepal-map/districts.generated.ts");
writeFileSync(outPath, out);
console.log(`Wrote ${DISTRICT_PATHS.length} districts + ${PEAK_MARKERS.length} peaks to ${outPath}`);
console.log("Slugs:", DISTRICT_PATHS.map((d) => d.slug).join(", "));
