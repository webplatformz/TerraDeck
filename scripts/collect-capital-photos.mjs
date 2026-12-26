import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const selections = [
  ['ch', 'bern', 'File:Bern Skyline.jpg', 'Anudeepvarada'],
  ['de', 'berlin', 'File:Brandenburger Tor morgens.jpg', 'Thomas Wolf, www.foto-tw.de'],
  ['fr', 'paris', 'File:Eiffel Tower from north Avenue de New York, Aug 2010.jpg', 'Julie Anne Workman'],
  ['at', 'vienna', 'File:Wien - Stephansdom (1).JPG', 'C.Stadler/Bwag'],
  ['it', 'rome', 'File:Colosseum of Rome and Roman forum.jpg', 'Wilfredor'],
  ['es', 'madrid', 'File:Palacio Real de Madrid - 13.jpg', 'Carlos Delgado'],
  ['pt', 'lisbon', 'File:Lisboa837.png', 'Lacobrigo'],
  ['cz', 'prague', 'File:Petřín Tower View IMG 3020.JPG', 'Deror_avi'],
  ['sk', 'bratislava', 'File:20230501.Ansicht von Bratislava.-011.jpg', 'Bybbisch94, Christian Gebhardt'],
  ['hu', 'budapest', 'File:Budapest - Panorama - 03.jpg', 'Xosema'],
  ['pl', 'warsaw', 'File:Castle Square (22346p).jpg', 'Rhododendrites'],
  ['nl', 'amsterdam', 'File:Imagen de los canales concéntricos en Ámsterdam.png', 'Andrés Barrios'],
  ['be', 'brussels', 'File:Brussels view from Mont des Arts, Brussels, Belgium (cropped).jpg', 'Ank Kumar'],
  ['dk', 'copenhagen', 'File:Copenhagen - view from Christiansborg castle.jpg', 'Pudelek'],
  ['se', 'stockholm', 'File:Stockholm gamlastan etc.jpg', 'JZ'],
  ['no', 'oslo', 'File:View from siloen.jpg', "Sean Hayford O'Leary"],
  ['fi', 'helsinki', 'File:Helsinki Lutheran Cathedral (panoraamanäköala)-2 (säätö).jpg', 'Old Pionear'],
  ['ie', 'dublin', 'File:Dublin - aerial - 2025-07-07 01.jpg', '瑞丽江的河水'],
  ['gb', 'london', 'File:London Skyline (125508655).jpeg', 'Ilya Grigorik'],
  ['is', 'reykjavik', 'File:Reykjavík 5545 (cropped).JPG', 'Hedwig Storch'],
  ['ee', 'tallinn', 'File:Tallinna vanalinn 2015.jpg', 'Hiiumaamudeliklubi'],
  ['lv', 'riga', 'File:Vistas desde la iglesia de San Pedro, Riga, Letonia, 2012-08-07, DD 12.JPG', 'Diego Delso'],
  ['lt', 'vilnius', 'File:Gedimino pilis by Augustas Didzgalvis.jpg', 'BigHead'],
  ['gr', 'athens', 'File:Akropolis 2015.jpg', 'Thomas Wolf, www.foto-tw.de'],
  ['si', 'ljubljana', 'File:2021-07-28 Ljubljana-0881.jpg', 'Sieglinde Hankele'],
  ['hr', 'zagreb', 'File:Zagreb (29255640143).jpg', 'Nick Savchenko'],
  ['ba', 'sarajevo', 'File:Sarajevo City Panorama.JPG', 'Julian Nyča'],
  ['rs', 'belgrade', 'File:Belgrade. National Assembly of Serbia building.jpg', 'Bestalex'],
  ['ro', 'bucharest', 'File:Bucharest-Skyline-01.jpg', 'seisdeagosto'],
  ['bg', 'sofia', 'File:Panoramic view over central Sofia and the Vitosha Mountain 2017-10-08.jpg', 'Deensel'],
  ['ua', 'kyiv', 'File:Kyiv (234807751).jpeg', 'Francisco Anzola'],
  ['ma', 'rabat', 'File:Kasbah des Oudaias P1060356.JPG', 'Pline'],
  ['dz', 'algiers', 'File:Argel 3.jpg', 'LBM1948'],
  ['tn', 'tunis', 'File:Panoramique du centre de Tunis (3197369985) (cropped).jpg', 'Citizen59'],
  ['ug', 'kampala', 'File:View from 7th floor on Crane Chambers at Kampala road - panoramio.jpg', 'kousek_cz'],
  ['mr', 'nouakchott', 'File:15-Nouakchott-eH-R0058185.jpg', 'Laminesall96'],
  ['rw', 'kigali', 'File:Kigali2018Cropped.jpg', 'Adrien K'],
  ['zm', 'lusaka', 'File:Downtown Lusaka.JPG', 'Matthew Grollnek'],
  ['zw', 'harare', 'File:Harare skyline.jpg', 'Radozw'],
  ['ml', 'bamako', 'File:Bamako ACI 2000 Aeriel.jpg', 'Mark Fischer'],
  ['bf', 'ouagadougou', 'File:Vue sur le ciel de Ouaga 2000 - Échangeur de Ouaga 2000.jpg', 'Dramane BF'],
  ['ne', 'niamey', 'File:Niamey from grand mosque theatre 2006.jpg', 'Roland Huziaker'],
  ['td', 'ndjamena', 'File:Avenue Alifa Zezerty.jpg', 'Korom10'],
  ['ng', 'abuja', 'File:Hilltop view of Abuja.jpg', 'Umasoyee'],
  ['gh', 'accra', 'File:Accra town.jpg', 'Goldenwabbit'],
  ['tg', 'lome', 'File:Quartier des administrations (Lomé, Togo).jpg', 'SebEsteban'],
  ['et', 'addis-ababa', 'File:AddisView.jpg', 'DaneyWiki'],
  ['ke', 'nairobi', 'File:Nairobi, view from KICC.JPG', 'Daryona'],
  ['am', 'yerevan', 'File:Mount Ararat and the Yerevan skyline in spring (28mm).jpg', 'Սէրուժ Ուրիշեան (Serouj Ourishian)'],
  ['ge', 'tbilisi', 'File:View of Tbilisi from Tabori Church 2023-10-08-2.jpg', 'Alexey Komarov'],
  ['bw', 'gaborone', 'File:Gaborone skyline.JPG', 'Njengabenngugi'],
  ['lu', 'luxembourg', 'File:Luxemburg.jpg', 'Streppel'],
  ['mk', 'skopje', 'File:Stone Bridge Skopje 4.jpg', 'kallerna'],
  ['al', 'tirana', 'File:Tirana from South.jpg', 'Albinfo'],
  ['me', 'podgorica', 'File:P064720-426794 - Panoramic view of Podgorica.jpg', 'Savo Prelevic'],
  ['md', 'chisinau', 'File:Arch of Triumph, Chisinau, Republic of Moldova (51160304626 cropped).jpg', 'Photobank MD'],
  ['by', 'minsk', 'File:Мінск. Сквер па плошчы Незалежнасці.jpg', 'Zedlik'],
  ['af', 'kabul', 'File:Kabul TV Hill view.jpg', 'Sven Dirks, Wien'],
  ['pk', 'islamabad', 'File:King Faisal Mosque.jpg', 'Tahsin Shah'],
  ['in', 'new-delhi', 'File:India Gate Legendary Saga Of Supreme Sacrifice.jpg', 'Navonildutta4'],
  ['np', 'kathmandu', 'File:Kathmandu Avion 01.JPG', 'Royonx'],
  ['bt', 'thimphu', 'File:Thimphu from the south 080907.JPG', 'Christopher Fynn'],
  ['bd', 'dhaka', 'File:Drone view from Kamal Atatürk Avenue.jpg', 'Sifat777'],
  ['cn', 'beijing', 'File:Skyline of Beijing CBD with B-5906 approaching (20211016171955).jpg', 'N509FZ'],
  ['mn', 'ulaanbaatar', 'File:UB downtown.jpg', 'Zazaa Mongolia'],
  ['kr', 'seoul', 'File:덕수궁의 가을.jpg', '라성민'],
  ['vn', 'hanoi', 'File:Hanoi Skyline - NKS.jpg', 'NKSTTSSHNVN'],
  ['la', 'vientiane', 'File:20171118 Vientiane 3220 DxO.jpg', 'Jakub Hałun'],
  ['kh', 'phnom-penh', 'File:Phnom Penh aerial.jpg', 'KY Geologist'],
  ['th', 'bangkok', 'File:Temple of the Emerald of buddha or Wat Phra Kaew (cropped).jpg', 'Preecha.MJ'],
  ['mm', 'naypyidaw', 'File:Naypyidaw -- Water Fountain Garden.JPG', 'Hybernator'],
  ['ir', 'tehran', 'File:North of tehran.jpg', 'Amir Pashaei'],
  ['iq', 'baghdad', 'File:View on Baghdad 2017.jpg', 'MohammadHuzam'],
  ['jo', 'amman', 'File:Amman.jpg', 'David Bjorgen'],
  ['tr', 'ankara', 'File:Ankara (16290014657).jpg', 'Jorge Franganillo'],
  ['sa', 'riyadh', 'File:Riyadh Skyline.jpg', 'B.alotaby'],
  ['om', 'muscat', 'File:Old city of Maskat.jpg', 'Leon petrosyan'],
  ['qa', 'doha', 'File:Doha skyline in the morning (12544910974).jpg', 'Francisco Anzola'],
  ['ae', 'abu-dhabi', 'File:Абу-Даби (Abu Dhabi) - panoramio (1).jpg', 'Валерий Дед'],
  ['az', 'baku', 'File:Baku 004 1953c.jpg', 'Ludvig14'],
  ['uz', 'tashkent', 'File:Tashkent skyline 2019.jpg', 'Guidecity'],
  ['ru', 'moscow', 'File:Moscow Business Center Jun2017.jpg', 'Pasquale Paolo Cardo'],
  ['ca', 'ottawa', 'File:Ottawa Skyline June 2019.jpg', 'Scoutguy5427'],
  ['us', 'washington-dc', 'File:View of United States Capitol from St. Elizabeths Hospital, August 2006.jpg', 'User:Tom'],
  ['br', 'brasilia', 'File:Planalto Central (cropped).jpg', 'Arturdiasr'],
  ['au', 'canberra', 'File:Canberra from Mt Ainslie (5642431515).jpg', 'Tim J Keegan'],
  ['ar', 'buenos-aires', 'File:Vista aérea de la Plaza del Congreso 10.jpg', 'ProtoplasmaKid'],
  ['kz', 'astana', 'File:Trip to Astana (2015-10-24) 01.jpg', 'Денис Гришкин / Mos.ru'],
  ['cd', 'kinshasa', 'File:Vue Kinshasa.jpg', 'Garcia-Pavilion'],
  ['mx', 'mexico-city', 'File:Sobrevuelos CDMX HJ2A5091 (40386338731).jpg', 'Gobierno CDMX'],
  ['sd', 'khartoum', 'File:Elmek Nimir Bridge.jpg', 'Arwa51o'],
  ['ly', 'tripoli', 'File:Marcus Aurelius Arch Tripoli Libya.jpg', 'Daniel and Kate Pett'],
  ['pe', 'lima', 'File:Plaza Mayor de Lima-1.jpg', 'JulioKuLu'],
  ['co', 'bogota', 'File:Centro internacional.JPG', 'Felipe Restrepo Acosta'],
  ['tz', 'dodoma', 'File:Scene at Nyerere Square, Dodoma City.jpg', 'Mangapwani'],
  ['ve', 'caracas', 'File:Caracas desde el ávila.jpg', 'Olga Berrios'],
  ['na', 'windhoek', 'File:Skyline of Windhoek.jpg', 'Damien du Toit'],
  ['mz', 'maputo', 'File:Maputo.jpg', 'Andrew Moir'],
  ['cl', 'santiago', 'File:Santiago de Chile, Desde Cerro San Cristóbal (cropped).jpg', 'Omnespsx'],
  ['cf', 'bangui', 'File:Bangui City Centre.jpg', 'Alllexxxis'],
  ['ss', 'juba', 'File:Juba City.jpg', 'Rigan123'],
  ['mg', 'antananarivo', 'File:Lake Anosy, Central Antananarivo, Capital of Madagascar, Photo by Sascha Grabow.jpg', 'Sascha Grabow, www.saschagrabow.com'],
  ['tm', 'ashgabat', 'File:Neutrality-Road-Ashgabat-2015.JPG', 'Bjørn Christian Tørrissen'],
  ['cm', 'yaounde', 'File:Yaoundé view from central market (2014).JPG', 'Bdx'],
  ['pg', 'port-moresby', 'File:Aerial view of Port Moresby.jpg', 'Mark Matson'],
  ['py', 'asuncion', 'File:Costanera Asunción 1.jpg', 'Roberto Fonseca Feris'],
  ['jp', 'tokyo', 'File:Skyscrapers of Shinjuku 2009 January (revised).jpg', 'Morio'],
  ['ph', 'manila', 'File:Big Manila.jpg', 'Mike Gonzalez (TheCoffee)'],
  ['cg', 'brazzaville', 'File:Quartier OCH.jpg', 'Prével EPOTA'],
  ['ec', 'quito', 'File:FACHADA ASAMBLEA NACIONAL. QUITO, 20 DE FEBRERO 2020. 01.jpg', 'Asamblea Nacional del Ecuador'],
  ['nz', 'wellington', 'File:Cityscape of Wellington.jpg', 'Krzysztof Golik'],
]
const root = new URL('../', import.meta.url)
mkdirSync(new URL('public/capitals/', root), { recursive: true })
mkdirSync(new URL('scripts/capitals/', root), { recursive: true })
const requested = process.argv.slice(2)
for (const id of requested) if (!selections.some(([country]) => country === id)) throw new Error(`Unknown country: ${id}`)
const snapshotPath = new URL('scripts/capitals/photo-sources.json', root)
const records = requested.length ? JSON.parse(readFileSync(snapshotPath, 'utf8'))
  .filter(record => !requested.includes(record.countryId)) : []
for (const [countryId, city, title, creator] of selections.filter(([id]) => !requested.length || requested.includes(id))) {
  const query = new URLSearchParams({
    action: 'query', format: 'json', titles: title, prop: 'imageinfo',
    iiprop: 'url|extmetadata|size|sha1', iiurlwidth: '1280',
  })
  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${query}`)
  if (!response.ok) throw new Error(`${title}: metadata HTTP ${response.status}`)
  const snapshot = await response.json()
  const page = Object.values(snapshot.query?.pages ?? {})[0]
  const info = page?.imageinfo?.[0]
  const licence = info?.extmetadata?.LicenseShortName?.value
  if (!['CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 3.0 de', 'CC BY-SA 4.0', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'CC0'].includes(licence)) {
    throw new Error(`${title}: unexpected licence ${licence}`)
  }
  if (info.extmetadata.Restrictions?.value) throw new Error(`${title}: review restrictions before bundling`)
  const imageResponse = await fetch(info.thumburl.split('?')[0])
  if (!imageResponse.ok) throw new Error(`${title}: image HTTP ${imageResponse.status}`)
  if (!imageResponse.headers.get('content-type')?.startsWith('image/')) throw new Error(`${title}: not an image`)
  const path = new URL(`public/capitals/${city}.jpg`, root)
  writeFileSync(path, Buffer.from(await imageResponse.arrayBuffer()))
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '78', '-Z', '1280', path.pathname], { stdio: 'pipe' })
  records.push({
    countryId, city, title, creator, source: info.descriptionurl,
    licence, licenceUrl: info.extmetadata.LicenseUrl.value,
    originalUrl: info.url.split('?')[0], downloadedUrl: info.thumburl.split('?')[0],
    localPath: `public/capitals/${city}.jpg`,
    changes: 'Wikimedia thumbnail; resized to maximum 1280 pixels and JPEG re-encoded at quality 78 with macOS sips. No crop.',
    sha256: createHash('sha256').update(readFileSync(path)).digest('hex'),
    verifiedAt: new Date().toISOString(),
    commonsMetadata: info,
  })
  console.log(`${city}: ${creator} — ${licence} (${readFileSync(path).length} bytes)`)
}
writeFileSync(snapshotPath, `${JSON.stringify(records, null, 2)}\n`)
