import type { CountryId } from '../domain/types'
import additionalCapitals from './capital-additions.json'

export interface CapitalContent {
  readonly countryId: CountryId
  readonly name: { readonly en: string; readonly de: string }
  readonly coordinates: readonly [longitude: number, latitude: number]
  readonly photo: string
  readonly photoAlt: { readonly en: string; readonly de: string }
  readonly photoCaption: { readonly en: string; readonly de: string }
  readonly photographer: string
  readonly attribution: string
  readonly source: string
  readonly licence: string
  readonly licenceUrl: string
  readonly population: { readonly value: number; readonly year: number }
  readonly facts: { readonly en: readonly string[]; readonly de: readonly string[] }
  readonly coordinateSource: string
}

/** Editorial facts and asset provenance: scripts/capitals/README.md. */
export const CAPITALS: readonly CapitalContent[] = [
  {
    countryId: 'ch',
    name: { en: 'Bern', de: 'Bern' },
    coordinates: [7.44743, 46.94798],
    photo: '/capitals/bern.jpg',
    photoAlt: {
      en: 'Bern skyline with the Federal Palace dome, a church tower and the Alps in the background.',
      de: 'Berner Skyline mit der Kuppel des Bundeshauses, einem Kirchturm und den Alpen im Hintergrund.',
    },
    photoCaption: { en: 'Bern skyline and the Alps', de: 'Berner Skyline und Alpen' },
    photographer: 'Anudeepvarada',
    attribution: 'Bern Skyline — Anudeepvarada / Wikimedia Commons — CC BY-SA 4.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Bern_Skyline.jpg',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    population: { value: 136988, year: 2023 },
    facts: {
      en: ['Switzerland’s federal city and seat of government.', 'Old town · on a bend in the Aare'],
      de: ['Bundesstadt und Regierungssitz der Schweiz.', 'Altstadt · in einer Aareschleife'],
    },
    coordinateSource: 'https://www.wikidata.org/wiki/Q70#P625',
  },
  {
    countryId: 'de',
    name: { en: 'Berlin', de: 'Berlin' },
    coordinates: [13.38333, 52.51667],
    photo: '/capitals/berlin.jpg',
    photoAlt: {
      en: 'The Brandenburg Gate in Berlin, with its columns and quadriga, in morning light.',
      de: 'Das Brandenburger Tor in Berlin mit seinen Säulen und der Quadriga im Morgenlicht.',
    },
    photoCaption: { en: 'Brandenburg Gate', de: 'Brandenburger Tor' },
    photographer: 'Thomas Wolf, www.foto-tw.de',
    attribution: 'Brandenburger Tor morgens — Thomas Wolf, www.foto-tw.de / Wikimedia Commons — CC BY-SA 3.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Brandenburger_Tor_morgens.jpg',
    licence: 'CC BY-SA 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    population: { value: 3700577, year: 2025 },
    facts: {
      en: ['River · Spree', 'Brandenburg Gate · built 1788–1791'],
      de: ['Fluss · Spree', 'Brandenburger Tor · erbaut 1788–1791'],
    },
    coordinateSource: 'https://www.wikidata.org/wiki/Q64#P625',
  },
  {
    countryId: 'fr',
    name: { en: 'Paris', de: 'Paris' },
    coordinates: [2.35222, 48.85667],
    photo: '/capitals/paris.jpg',
    photoAlt: {
      en: 'The Eiffel Tower in daylight, viewed across the Seine with boats in the foreground.',
      de: 'Der Eiffelturm bei Tageslicht, über die Seine hinweg gesehen, mit Booten im Vordergrund.',
    },
    photoCaption: { en: 'Eiffel Tower and the Seine', de: 'Eiffelturm und Seine' },
    photographer: 'Julie Anne Workman',
    attribution: 'Eiffel Tower from north Avenue de New York, Aug 2010 — Julie Anne Workman / Wikimedia Commons — CC BY-SA 3.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Eiffel_Tower_from_north_Avenue_de_New_York,_Aug_2010.jpg',
    licence: 'CC BY-SA 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    population: { value: 2089752, year: 2025 },
    facts: {
      en: ['River · Seine', 'Historic Seine banks · UNESCO World Heritage'],
      de: ['Fluss · Seine', 'Historische Seineufer · UNESCO-Welterbe'],
    },
    coordinateSource: 'https://www.wikidata.org/wiki/Q90#P625',
  },
  {
    countryId: 'at',
    name: { en: 'Vienna', de: 'Wien' },
    coordinates: [16.3725, 48.20833],
    photo: '/capitals/vienna.jpg',
    photoAlt: {
      en: 'St Stephen’s Cathedral in Vienna, with its patterned roof and tall south tower above the square.',
      de: 'Der Wiener Stephansdom mit seinem gemusterten Dach und dem hohen Südturm über dem Platz.',
    },
    photoCaption: { en: 'St Stephen’s Cathedral', de: 'Stephansdom' },
    photographer: 'C.Stadler/Bwag',
    attribution: 'Wien - Stephansdom (1) — C.Stadler/Bwag / Wikimedia Commons — CC BY-SA 4.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Wien_-_Stephansdom_(1).JPG',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    population: { value: 2028289, year: 2025 },
    facts: {
      en: ['River · Danube', 'Historic centre · UNESCO World Heritage'],
      de: ['Fluss · Donau', 'Historisches Zentrum · UNESCO-Welterbe'],
    },
    coordinateSource: 'https://www.wikidata.org/wiki/Q1741#P625',
  },
  {
    countryId: 'it',
    name: { en: 'Rome', de: 'Rom' },
    coordinates: [12.48278, 41.89306],
    photo: '/capitals/rome.jpg',
    photoAlt: {
      en: 'The Colosseum in Rome, seen beyond ancient ruins and trees.',
      de: 'Das Kolosseum in Rom, hinter antiken Ruinen und Bäumen gesehen.',
    },
    photoCaption: { en: 'The Colosseum and Roman Forum', de: 'Kolosseum und Forum Romanum' },
    photographer: 'Wilfredor',
    attribution: 'Colosseum of Rome and Roman forum — Wilfredor / Wikimedia Commons — CC0 1.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Colosseum_of_Rome_and_Roman_forum.jpg',
    licence: 'CC0 1.0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    population: { value: 2743851, year: 2026 },
    facts: {
      en: ['River · Tiber', 'Colosseum · built in the first century CE'],
      de: ['Fluss · Tiber', 'Kolosseum · erbaut im ersten Jahrhundert n. Chr.'],
    },
    coordinateSource: 'https://www.wikidata.org/wiki/Q220#P625',
  },
  {
    countryId: 'es',
    name: { en: 'Madrid', de: 'Madrid' },
    coordinates: [-3.70333, 40.41694],
    photo: '/capitals/madrid.jpg',
    photoAlt: {
      en: 'The Royal Palace of Madrid facing a broad paved square under a blue sky.',
      de: 'Der Königspalast von Madrid an einem breiten gepflasterten Platz unter blauem Himmel.',
    },
    photoCaption: { en: 'Royal Palace of Madrid', de: 'Königspalast von Madrid' },
    photographer: 'Carlos Delgado',
    attribution: 'Palacio Real de Madrid - 13 — Carlos Delgado / Wikimedia Commons — CC BY-SA 3.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Palacio_Real_de_Madrid_-_13.jpg',
    licence: 'CC BY-SA 3.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    population: { value: 3506730, year: 2025 },
    facts: {
      en: ['River · Manzanares', 'Philip II moved his court here in 1561.'],
      de: ['Fluss · Manzanares', 'Philipp II. verlegte seinen Hof 1561 hierher.'],
    },
    coordinateSource: 'https://www.wikidata.org/wiki/Q2807#P625',
  },
  {
    countryId: 'pt',
    name: { en: 'Lisbon', de: 'Lissabon' },
    coordinates: [-9.139016, 38.708042],
    photo: '/capitals/lisbon.jpg',
    photoAlt: { en: 'Lisbon buildings along the Tagus estuary.', de: 'Lissabonner Gebäude am Tejo-Ästuar.' },
    photoCaption: { en: 'Lisbon and the Tagus', de: 'Lissabon und der Tejo' },
    photographer: 'Lacobrigo',
    attribution: 'Lisboa837 — Lacobrigo / Wikimedia Commons — CC BY-SA 4.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Lisboa837.png',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    population: { value: 545796, year: 2021 },
    facts: { en: ['River · Tagus', 'Portugal’s capital stands beside the Tagus estuary.'],
      de: ['Fluss · Tejo', 'Portugals Hauptstadt liegt am Tejo-Ästuar.'] },
    coordinateSource: 'https://www.wikidata.org/wiki/Q597#P625',
  },
  {
    countryId: 'cz',
    name: { en: 'Prague', de: 'Prag' },
    coordinates: [14.42138889, 50.0875],
    photo: '/capitals/prague.jpg',
    photoAlt: { en: 'Prague rooftops and bridges across the Vltava.', de: 'Prager Dächer und Brücken über die Moldau.' },
    photoCaption: { en: 'Prague and the Vltava', de: 'Prag und die Moldau' },
    photographer: 'Deror_avi',
    attribution: 'Petřín Tower View IMG 3020 — Deror_avi / Wikimedia Commons — CC BY-SA 4.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Pet%C5%99%C3%ADn_Tower_View_IMG_3020.JPG',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    population: { value: 1397880, year: 2025 },
    facts: { en: ['River · Vltava', 'Charles Bridge connects the banks of the Vltava.'],
      de: ['Fluss · Moldau', 'Die Karlsbrücke verbindet die Ufer der Moldau.'] },
    coordinateSource: 'https://www.wikidata.org/wiki/Q1085#P625',
  },
  {
    countryId: 'sk',
    name: { en: 'Bratislava', de: 'Bratislava' },
    coordinates: [17.1093063, 48.1516988],
    photo: '/capitals/bratislava.jpg',
    photoAlt: { en: 'Bratislava riverbank with trees and a church tower.', de: 'Bratislavas Flussufer mit Bäumen und einem Kirchturm.' },
    photoCaption: { en: 'Bratislava riverbank', de: 'Bratislavas Flussufer' },
    photographer: 'Bybbisch94, Christian Gebhardt',
    attribution: 'Ansicht von Bratislava — Bybbisch94, Christian Gebhardt / Wikimedia Commons — CC BY-SA 4.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:20230501.Ansicht_von_Bratislava.-011.jpg',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    population: { value: 480902, year: 2025 },
    facts: { en: ['River · Danube', 'Bratislava lies near Austria and Hungary.'],
      de: ['Fluss · Donau', 'Bratislava liegt nahe Österreich und Ungarn.'] },
    coordinateSource: 'https://www.wikidata.org/wiki/Q1780#P625',
  },
  {
    countryId: 'hu',
    name: { en: 'Budapest', de: 'Budapest' },
    coordinates: [19.04083333, 47.49833333],
    photo: '/capitals/budapest.jpg',
    photoAlt: { en: 'Budapest skyline and Chain Bridge across the Danube.', de: 'Budapester Skyline und Kettenbrücke über die Donau.' },
    photoCaption: { en: 'Budapest and the Chain Bridge', de: 'Budapest und die Kettenbrücke' },
    photographer: 'Xosema',
    attribution: 'Budapest - Panorama - 03 — Xosema / Wikimedia Commons — CC BY-SA 4.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Budapest_-_Panorama_-_03.jpg',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    population: { value: 1685209, year: 2025 },
    facts: { en: ['River · Danube', 'Buda and Pest joined as one city in 1873.'],
      de: ['Fluss · Donau', 'Buda und Pest wurden 1873 zu einer Stadt vereinigt.'] },
    coordinateSource: 'https://www.wikidata.org/wiki/Q1781#P625',
  },
  {
    countryId: 'pl',
    name: { en: 'Warsaw', de: 'Warschau' },
    coordinates: [21.01111111, 52.23],
    photo: '/capitals/warsaw.jpg',
    photoAlt: { en: 'Warsaw’s Castle Square and Royal Castle.', de: 'Warschauer Schlossplatz und Königsschloss.' },
    photoCaption: { en: 'Castle Square, Warsaw', de: 'Warschauer Schlossplatz' },
    photographer: 'Rhododendrites',
    attribution: 'Castle Square (22346p) — Rhododendrites / Wikimedia Commons — CC BY-SA 4.0. Resized and JPEG re-encoded.',
    source: 'https://commons.wikimedia.org/wiki/File:Castle_Square_(22346p).jpg',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    population: { value: 1860281, year: 2021 },
    facts: { en: ['River · Vistula', 'Warsaw’s reconstructed Old Town is a UNESCO World Heritage site.'],
      de: ['Fluss · Weichsel', 'Warschaus wiederaufgebaute Altstadt gehört zum UNESCO-Welterbe.'] },
    coordinateSource: 'https://www.wikidata.org/wiki/Q270#P625',
  },
  ...additionalCapitals.map(capital => {
    const [longitude, latitude] = capital.coordinates
    if (capital.coordinates.length !== 2 || longitude === undefined || latitude === undefined) {
      throw new Error(`Invalid capital coordinates: ${capital.countryId}`)
    }
    return { ...capital, coordinates: [longitude, latitude] as const }
  }),
]

export function capitalForCountry(id: CountryId): CapitalContent | undefined {
  return CAPITALS.find(capital => capital.countryId === id)
}
