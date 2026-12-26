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
    sq:"Dru i errët, mobilie të ulëta dhe gur. Një kat i qetë dhe i ngrohtë."}, {
    en:["The ground floor of the AS Residence, a multi-family house, pairs darker timber with soft neutral surfaces. A low modular sofa and black leather armchairs set the tone in the living room, while a breakfast bar with built-in wine storage leads into a full-height timber kitchen and the dining table.","In the main bedroom a timber headboard wall runs into the bedside tables and wardrobes; a second bedroom introduces sage green, with a desk for work and music. Bathrooms combine veined stone, ribbed glass and a freestanding bath, and the terrace looks out to the surrounding landscape. These images are architectural visualizations."],
    sq:["Kjo është përdhesa e AS Residence, një shtëpi për disa familje. Këtu kemi përdorur dru të errët dhe ngjyra të buta. Në dhomën e ditës ka një divan të ulët dhe kolltuqe të zeza prej lëkure. Pranë saj janë banaku me vend për shishet e verës, kuzhina prej druri dhe tavolina e ngrënies.","Në dhomën kryesore të gjumit, druri pas shtratit vazhdon deri te dollapët. Dhoma tjetër ka ngjyrë të gjelbër dhe një tavolinë për punë dhe muzikë. Banjat kanë gur, xham dhe vaskë. Nga tarraca shihet natyra përreth. Imazhet janë pamje 3D të projektit."]}),
  residence("as-residence-suteren","AS Residence — Suteren",["02","03","04-05","06-07","08","09","10-11","12","13-14","15","16-17","18","19-20","detail-01","detail-02"],{
    en:"Timber panelling, leather and pale stone bring warmth to a light-filled home that opens onto its own terrace.",
    sq:"Dru, lëkurë dhe gur i çelët. Një banesë e ngrohtë, me shumë dritë dhe me tarracë."}, {
    en:["The suteren level of the AS Residence, a multi-family house, gathers living, dining and kitchen into one bright sequence. A timber-panelled wall frames the sofa, leather lounge chairs face a round black table, and the kitchen pairs pale stone with oak-toned cabinetry.","The bedrooms stay quiet: fitted wardrobes, upholstered headboards and small dressing desks with rounded mirrors. One bathroom is wrapped in light stone around a freestanding bath, another in dark stone with ribbed glass. Outside, the terrace extends the living space towards the hills. These images are architectural visualizations."],
    sq:["Ky është sutereni i AS Residence, një shtëpi për disa familje. Dhoma e ditës, kuzhina dhe tavolina e ngrënies janë në një hapësirë me shumë dritë. Pas divanit është një mur prej druri. Kolltuqet prej lëkure janë përballë një tavoline të zezë të rrumbullakët, kurse kuzhina ka gur të çelët dhe dollapë në ngjyrë lisi.","Dhomat e gjumit janë të qeta, me dollapë në mur dhe tavolina të vogla me pasqyrë. Njëra banjë ka gur të çelët dhe vaskë, tjetra gur të errët dhe xham. Jashtë është tarraca, me pamje nga kodrat. Imazhet janë pamje 3D të projektit."]},"09"),
  residence("bs-residence","BS Residence",["01","02-03","04-05","06","07-08","09","10-11","12","13-14","15","16","17-18","19","detail-01","detail-02","detail-03","detail-04","detail-05","detail-06","detail-07","detail-08","detail-09"],{
    en:"Charcoal cabinetry, graphic art and muted green set a sharper tone against warm, neutral rooms.",
    sq:"Mobilie të errëta, piktura të mëdha dhe pak ngjyrë e gjelbër, në dhoma të ngrohta."}, {
    en:["The BS Residence, a multi-family house, works with stronger contrast. A charcoal sofa and leather lounge chairs sit beside large-scale graphic art, and the kitchen sets dark cabinetry against pale wall units, a light worktop and a slim linear pendant over the dining table. At the entrance, a patterned timber sideboard becomes the centrepiece.","Each bedroom has its own accent, from muted green to deep grey, with built-in wardrobes and a place to work. Bathrooms are lined in softly veined stone, the laundry is fully fitted, and the terrace opens to a wide view over the rooftops and hills. These images are architectural visualizations."],
    sq:["BS Residence është një shtëpi për disa familje, me ngjyra më të forta. Në dhomën e ditës ka një divan gri të errët, kolltuqe prej lëkure dhe piktura të mëdha. Kuzhina ka dollapë të errët dhe të çelët, me një llambë të gjatë mbi tavolinën e ngrënies. Në hyrje bie në sy një komodë prej druri.","Çdo dhomë gjumi ka ngjyrën e vet, nga e gjelbra te grija e errët, me dollapë në mur dhe vend për punë. Banjat janë me gur, lavanderia është e pajisur plotësisht, kurse nga tarraca shihen çatitë dhe kodrat. Imazhet janë pamje 3D të projektit."]}),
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
