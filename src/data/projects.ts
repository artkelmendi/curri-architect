import type { Lang } from "@/lib/i18n";
type Localized = Record<Lang, string>;
export type Slide = { src: string; size: "portrait" | "wide" | "large" };
export type Project = {
  slug: string; title: string; location: string; year: string; area: string;
  category: Localized; scope: Localized; excerpt: Localized;
  description: Record<Lang, string[]>; hero: string; gallery: string[];
  series?: string;
  /** Set when the project comes from a studio post: its cover banner and slides. */
  post?: { cover: string; slides: Slide[] };
};
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const image = (level: string, file: string) => `${basePath}/images/projects/as/${level}/${file}.webp`;
function section(level: string, title: string, hero: string, gallery: string[], excerpt: Localized, description: Record<Lang, string[]>): Project {
  return {slug:`as-${level}`,title,series:"AS",location:"Switzerland",year:"",area:"",
    category:{en:"Residential interiors",sq:"Enterier banimi"},scope:{en:"Interior design · Architectural visualization",sq:"Dizajn enterieri · Vizualizim arkitektonik"},
    excerpt,description,hero:image(level,hero),gallery:gallery.map(file=>image(level,file))};
}
// Studio posts. "04-05" is two carousel slides joined back into one 3:2 render; the rest are single 3:4 slides.
// `large` doubles one portrait so the slides fill the grid without a gap.
function residence(slug: string, title: string, slides: string[], excerpt: Localized, description: Record<Lang, string[]>, large?: string): Project {
  const src = (file: string) => `${basePath}/images/projects/${slug}/${file}.webp`;
  return {slug,title,location:"Switzerland",year:"",area:"",
    category:{en:"Multi-family house",sq:"Shtëpi shumëfamiljare"},scope:{en:"Interior design · Architectural visualization",sq:"Dizajn enterieri · Vizualizim arkitektonik"},
    excerpt,description,hero:src("hero"),gallery:[],
    post:{cover:src("cover"),slides:slides.map(file=>({src:src(file),size:/^\d+-\d+$/.test(file)?"wide":file===large?"large":"portrait"}))}};
}
// The residences replaced the older AS Përdhesë, Suteren and Kati 1 level studies (redirects in vercel.json).
// Kati 2 and Bodrum are the remaining level studies from AS_Renderat.
// Country confirmed by the studio; completion date and area remain unspecified.
export const projects: Project[] = [
  residence("as-residence-perdhese","AS Residence — Përdhesë",["02-03","04-05","06-07","08-09","10","11-12","13","14","15-16","17","18","19-20","detail-01"],{
    en:"Darker timber, low seating and veined stone give the ground floor a calm, grounded character.",
    sq:"Druri më i errët, ulëset e ulëta dhe guri me damarë i japin përdhesës karakter të qetë e të qëndrueshëm."}, {
    en:["The ground floor of the AS Residence, a multi-family house, pairs darker timber with soft neutral surfaces. A low modular sofa and black leather armchairs set the tone in the living room, while a breakfast bar with built-in wine storage leads into a full-height timber kitchen and the dining table.","In the main bedroom a timber headboard wall runs into the bedside tables and wardrobes; a second bedroom introduces sage green, with a desk for work and music. Bathrooms combine veined stone, ribbed glass and a freestanding bath, and the terrace looks out to the surrounding landscape. These images are architectural visualizations."],
    sq:["Përdhesa e AS Residence, një shtëpi shumëfamiljare, ndërthur drurin më të errët me sipërfaqe të buta neutrale. Një divan i ulët modular dhe kolltuqet prej lëkure të zezë i japin tonin dhomës së qëndrimit, ndërsa një banak me vend të integruar për verë të çon drejt kuzhinës prej druri në lartësi të plotë dhe tavolinës së ngrënies.","Në dhomën kryesore të gjumit, paneli prej druri pas shtratit vazhdon te komodinat dhe dollapët; një dhomë e dytë sjell të gjelbrën e sherebelës, me një tavolinë për punë dhe muzikë. Banjat bashkojnë gurin me damarë, xhamin e brinjëzuar dhe një vaskë të lirë, ndërsa tarraca hapet drejt peizazhit përreth. Imazhet janë vizualizime arkitektonike."]}),
  residence("as-residence-suteren","AS Residence — Suteren",["02","03","04-05","06-07","08","09","10-11","12","13-14","15","16-17","18","19-20","detail-01","detail-02"],{
    en:"Timber panelling, leather and pale stone bring warmth to a light-filled home that opens onto its own terrace.",
    sq:"Veshje druri, lëkurë dhe gur i çelët i japin ngrohtësi një banese plot dritë që hapet drejt tarracës së vet."}, {
    en:["The suteren level of the AS Residence, a multi-family house, gathers living, dining and kitchen into one bright sequence. A timber-panelled wall frames the sofa, leather lounge chairs face a round black table, and the kitchen pairs pale stone with oak-toned cabinetry.","The bedrooms stay quiet: fitted wardrobes, upholstered headboards and small dressing desks with rounded mirrors. One bathroom is wrapped in light stone around a freestanding bath, another in dark stone with ribbed glass. Outside, the terrace extends the living space towards the hills. These images are architectural visualizations."],
    sq:["Niveli i suterenit në AS Residence, një shtëpi shumëfamiljare, bashkon qëndrimin, ngrënien dhe kuzhinën në një sekuencë të ndritshme. Një mur i veshur me dru kornizon divanin, kolltuqet prej lëkure vendosen përballë një tavoline të rrumbullakët të zezë, ndërsa kuzhina ndërthur gurin e çelët me mobilie në ton lisi.","Dhomat e gjumit mbeten të qeta: dollapë të integruar, koka shtretërish të veshura dhe tavolina të vogla me pasqyra të rrumbullakosura. Njëra banjë është e veshur me gur të çelët rreth një vaske të lirë, tjetra me gur të errët dhe xham të brinjëzuar. Jashtë, tarraca e zgjat hapësirën e jetesës drejt kodrave. Imazhet janë vizualizime arkitektonike."]},"09"),
  residence("bs-residence","BS Residence",["01","02-03","04-05","06","07-08","09","10-11","12","13-14","15","16","17-18","19","detail-01","detail-02","detail-03","detail-04","detail-05","detail-06","detail-07","detail-08","detail-09"],{
    en:"Charcoal cabinetry, graphic art and muted green set a sharper tone against warm, neutral rooms.",
    sq:"Mobiliet në antracit, arti grafik dhe e gjelbra e shuar krijojnë kontrast me dhomat e ngrohta neutrale."}, {
    en:["The BS Residence, a multi-family house, works with stronger contrast. A charcoal sofa and leather lounge chairs sit beside large-scale graphic art, and the kitchen sets dark cabinetry against pale wall units, a light worktop and a slim linear pendant over the dining table. At the entrance, a patterned timber sideboard becomes the centrepiece.","Each bedroom has its own accent, from muted green to deep grey, with built-in wardrobes and a place to work. Bathrooms are lined in softly veined stone, the laundry is fully fitted, and the terrace opens to a wide view over the rooftops and hills. These images are architectural visualizations."],
    sq:["BS Residence, një shtëpi shumëfamiljare, punon me kontrast më të fortë. Një divan në antracit dhe kolltuqe prej lëkure vendosen pranë artit grafik në format të madh, ndërsa kuzhina vë mobiliet e errëta përballë elementeve të çelëta të murit, një sipërfaqeje të çelët pune dhe një ndriçuesi të hollë linear mbi tavolinën e ngrënies. Në hyrje, një komodë druri me vizatim natyral bëhet pika qendrore.","Çdo dhomë gjumi ka theksin e vet, nga e gjelbra e shuar te grija e thellë, me dollapë të integruar dhe një vend pune. Banjat janë të veshura me gur me damarë të butë, lavanderia është plotësisht e pajisur, ndërsa tarraca hapet drejt një pamjeje të gjerë mbi çatitë dhe kodrat. Imazhet janë vizualizime arkitektonike."]}),
  section("kati-2","AS — Kati 2","02",["03","07","08","12","14","17","20","21","26","27"],{
    en:"Cream upholstery, pale timber and integrated lighting shape a bright, continuous residential interior.",
    sq:"Ulëset krem, druri i çelët dhe ndriçimi i integruar formojnë një enterier banimi të ndritshëm e të lidhur."}, {
    en:["The second-floor study takes a lighter approach to the AS interiors. Cream seating, timber flooring and full-height curtains tie the living room to the dining area and kitchen. Integrated shelving and warm linear lighting give the joinery depth without visual clutter.","Private rooms combine generous wardrobes with small dressing and work areas. Bathrooms retain the pale material palette, while the terrace provides a clear view of the surrounding landscape. The series documents an interior design proposal rather than verified built photography."],
    sq:["Studimi i katit të dytë sjell një qasje më të çelët në enterieret AS. Ulëset krem, dyshemeja prej druri dhe perdet në lartësi të plotë lidhin qëndrimin me ngrënien dhe kuzhinën. Raftet e integruara dhe ndriçimi linear i ngrohtë u japin thellësi mobilieve pa ngarkesë vizuale.","Hapësirat private ndërthurin dollapë të gjerë me kënde veshjeje dhe pune. Banjat ruajnë paletën e çelët, ndërsa tarraca hap pamjen drejt peizazhit përreth. Seria dokumenton një propozim të dizajnit të enterierit, jo fotografi të verifikuara të realizimit."]}),
  section("bodrum","AS — Bodrum","03",["02-clean"],{
    en:"A considered utility level where storage, laundry and everyday tasks are given a clear place.",
    sq:"Një nivel funksional ku ruajtja, lavanderia dhe detyrat e përditshme kanë vend të qartë."}, {
    en:["The basement study gives practical spaces the same design attention as the living areas. A modular shelving wall groups household storage into a clear system, while the laundry setting combines a sink, suspended drying rails and a dedicated work surface.","A restrained neutral palette keeps these compact rooms visually calm. Their value lies in organisation and usability: spaces designed to support the daily life of the wider AS residential scheme."],
    sq:["Studimi i bodrumit u jep hapësirave praktike të njëjtën vëmendje si zonave të jetesës. Një mur me rafte modulare organizon ruajtjen shtëpiake, ndërsa lavanderia ndërthur lavamanin, shinat e varura për tharje dhe një sipërfaqe të dedikuar pune.","Një paletë e përmbajtur neutrale i mban këto dhoma kompakte vizualisht të qeta. Vlera e tyre qëndron në organizim dhe përdorshmëri: hapësira që mbështesin jetën e përditshme të skemës së banimit AS."]}),
];
export function getProject(slug:string){return projects.find(project=>project.slug===slug);}
export function getAdjacentProjects(slug:string){const index=projects.findIndex(project=>project.slug===slug);return {prev:projects[(index-1+projects.length)%projects.length],next:projects[(index+1)%projects.length]};}
