interface Release {
  major: number
  date: string
  title: { en: string; de: string }
  notes: {
    en: readonly { label: string; description: string }[]
    de: readonly { label: string; description: string }[]
  }
}

// Keep approved release dates fixed; retain older entries when adding a release.
export const RELEASES = [
  {
    major: 1,
    date: '2026-12-27',
    title: { en: 'Keep your atlas close', de: 'Dein Atlas bleibt bei dir' },
    notes: {
      en: [
        {
          label: 'Backup & restore',
          description: 'Download your game and Continent Training progress as a file, or restore a previous backup. No account needed.',
        },
        {
          label: 'Settings',
          description: 'Language, backups and the field guide now have a shared home.',
        },
        {
          label: 'Direction hints',
          description: 'Capital discovery and Continent Training now use matching, clearer arrows.',
        },
      ],
      de: [
        {
          label: 'Sichern & wiederherstellen',
          description: 'Lade deinen Spiel- und Kontinenttrainingsfortschritt als Datei herunter oder stelle eine frühere Sicherung wieder her. Ohne Konto.',
        },
        {
          label: 'Einstellungen',
          description: 'Sprache, Sicherungen und Reiseführer haben jetzt einen gemeinsamen Platz.',
        },
        {
          label: 'Richtungshinweise',
          description: 'Hauptstadt-Entdeckung und Kontinenttraining verwenden jetzt einheitliche, deutlichere Pfeile.',
        },
      ],
    },
  },
  {
    major: 1,
    date: '2026-12-26',
    title: { en: 'Find the capital', de: 'Finde die Hauptstadt' },
    notes: {
      en: [
        {
          label: 'Capital finder',
          description: 'Find the capital of a supported country to earn its Expert stamp.',
        },
        {
          label: 'UI polish',
          description: 'Minor interface improvements throughout the game.',
        },
      ],
      de: [
        {
          label: 'Hauptstadtsuche',
          description: 'Finde die Hauptstadt eines unterstützten Landes und verdiene den Experten-Stempel.',
        },
        {
          label: 'Feinschliff',
          description: 'Kleine Verbesserungen an der Benutzeroberfläche im ganzen Spiel.',
        },
      ],
    },
  },
  {
    major: 1,
    date: '2026-11-04',
    title: { en: 'More map, less clutter', de: 'Mehr Karte, weniger Drumherum' },
    notes: {
      en: [
        {
          label: 'Training',
          description: 'More room for the map, directional hints after misses and subtler feedback.',
        },
        {
          label: 'UI polish',
          description: 'Improved country cards, map controls and several UI elements and interactions.',
        },
        {
          label: 'Geo-data',
          description: 'Corrected map data.',
        },
      ],
      de: [
        {
          label: 'Training',
          description: 'Mehr Platz für die Karte, Richtungshinweise nach Fehlversuchen und dezenteres Feedback.',
        },
        {
          label: 'Feinschliff',
          description: 'Länderkarten, Kartensteuerung und weitere UI-Elemente und Interaktionen verbessert.',
        },
        {
          label: 'Geodaten',
          description: 'Kartendaten korrigiert.',
        },
      ],
    },
  },
  {
    major: 1,
    date: '2026-11-01',
    title: { en: 'A new way to explore the atlas', de: 'Eine neue Art, den Atlas zu entdecken' },
    notes: {
      en: [
        {
          label: 'Continent Training',
          description: 'Continent Training is now out of Beta. Choose a continent, place its countries at your own pace and resume whenever you like. The Home tile shows your continent progress; training stays separate from packs, stamps, achievements and Daily Tour.',
        },
        {
          label: 'Precise map selection',
          description: 'Hold a map location for 450 ms, slide the crosshair across the magnified view, then release to select. Confirm your choice as usual; quick taps still work.',
        },
        {
          label: 'Home & sharing',
          description: 'Refined the responsive Home tiles and added a QR code to How to play & FAQ for easy sharing.',
        },
      ],
      de: [
        {
          label: 'Kontinenttraining',
          description: 'Das Kontinenttraining ist jetzt aus der Beta. Wähle einen Kontinent, platziere seine Länder in deinem Tempo und setze jederzeit fort. Die Startseiten-Kachel zeigt deinen Fortschritt; das Training bleibt getrennt von Päckchen, Stempeln, Erfolgen und Tagestour.',
        },
        {
          label: 'Präzise Kartenauswahl',
          description: 'Halte eine Stelle auf der Karte 450 ms gedrückt, bewege das Fadenkreuz über die vergrößerte Ansicht und lasse zum Auswählen los. Bestätige wie gewohnt; kurze Tipps funktionieren weiterhin.',
        },
        {
          label: 'Startseite & Teilen',
          description: 'Startseiten-Kacheln für verschiedene Bildschirmgrößen verfeinert und einen QR-Code zum einfachen Teilen in Spielanleitung & FAQ ergänzt.',
        },
      ],
    },
  },
  {
    major: 1,
    date: '2026-10-31',
    title: { en: 'Continent Training enters Beta', de: 'Kontinenttraining startet in die Beta' },
    notes: {
      en: [
        {
          label: 'Training Beta',
          description: 'Choose a continent and place its countries with unlimited attempts and optional geographic clues. Green countries stay placed, and you can leave and resume your training in this browser. No packs, stamps or achievements are involved.',
        },
        {
          label: 'Explorer knowledge',
          description: 'Build a glowing streak bar with consecutive correct placements. A miss resets only the streak; a perfect continent run gets an extra celebration. Finish to train again or close and clear your training.',
        },
        {
          label: 'Maps & guidance',
          description: 'Correctly placed countries show their names when you zoom in, with crowded labels hidden. Added geographic clues to Field notes, a short training guide to the FAQ, and more consistent home-tile hover styling. Daily Tour no longer carries a Beta badge.',
        },
      ],
      de: [
        {
          label: 'Training Beta',
          description: 'Wähle einen Kontinent und platziere seine Länder mit beliebig vielen Versuchen und optionalen geografischen Hinweisen. Grüne Länder bleiben platziert; dein Training kannst du in diesem Browser verlassen und fortsetzen. Ohne Päckchen, Stempel oder Erfolge.',
        },
        {
          label: 'Entdeckerwissen',
          description: 'Fülle mit richtigen Platzierungen in Folge einen leuchtenden Serienbalken. Ein Fehler setzt nur die Serie zurück; ein fehlerfreier Kontinent erhält eine besondere Feier. Nach dem Abschluss kannst du erneut trainieren oder das Training schließen und löschen.',
        },
        {
          label: 'Karten & Anleitung',
          description: 'Richtig platzierte Länder zeigen beim Hineinzoomen ihre Namen; überlappende Beschriftungen bleiben verborgen. Geografische Hinweise in den Feldnotizen, eine kurze Trainingsanleitung in den FAQ und einheitliche Hover-Effekte auf den Startseiten-Kacheln ergänzt. Die Tagestour trägt kein Beta-Abzeichen mehr.',
        },
      ],
    },
  },
  {
    major: 1,
    date: '2026-10-26',
    title: { en: 'Daily tours back on track', de: 'Tagestouren wieder auf Kurs' },
    notes: {
      en: [
        {
          label: 'Tour recovery',
          description: 'Fixed blocked daily tours while preserving collection progress and preventing duplicate rewards.',
        },
      ],
      de: [
        {
          label: 'Tour-Rettung',
          description: 'Blockierte Tagestouren behoben; Sammlungsfortschritt bleibt erhalten und Belohnungen werden nicht doppelt vergeben.',
        },
      ],
    },
  },
  {
    major: 1,
    date: '2026-10-25',
    title: { en: 'TerraDeck goes live', de: 'TerraDeck geht an den Start' },
    notes: {
      en: [
        {
          label: 'Production debut',
          description: 'Our first production release brings together mobile-first map challenges, Visitor and Explorer stamps, and a collection of 168 playable countries. Daily tours and achievements offer more ways to explore. No passport required.',
        },
        {
          label: 'Country content',
          description: 'Expanded and revised card facts and Field notes across the atlas, including new fun facts. Wombat cubes and book-protecting bats made the cut; uncertain facts stayed out.',
        },
        {
          label: 'EN/DE',
          description: 'Updated country texts in both English and German, with matching translations for the new facts and fun facts.',
        },
        {
          label: 'Release history',
          description: 'Added a discreet footer version link and an in-app release archive. Versions use a fixed release date, independent of saved-data versions. No build-date roulette.',
        },
        {
          label: 'Privacy & licences',
          description: 'Expanded privacy information and added downloadable third-party licence notices and country-data sources. The paperwork gets a place in the atlas, too.',
        },
      ],
      de: [
        {
          label: 'Produktionsstart',
          description: 'Unser erster Produktionsrelease vereint mobilfreundliche Kartenaufgaben, Besucher- und Entdecker-Stempel und eine Sammlung mit 168 spielbaren Ländern. Tägliche Touren und Erfolge laden zum Weiterentdecken ein. Reisepass nicht erforderlich.',
        },
        {
          label: 'Länderinhalte',
          description: 'Kartenfakten und Feldnotizen im Atlas erweitert und überarbeitet, inklusive neuer kurioser Fakten. Wombat-Würfel und Bücher beschützende Fledermäuse sind dabei; unsichere Fakten bleiben draußen.',
        },
        {
          label: 'DE/EN',
          description: 'Ländertexte auf Deutsch und Englisch aktualisiert, mit passenden Übersetzungen der neuen Fakten und kuriosen Geschichten.',
        },
        {
          label: 'Release-Verlauf',
          description: 'Dezenten Versionslink in der Fußzeile und einen Release-Verlauf in der App ergänzt. Versionen nutzen ein festes Veröffentlichungsdatum, unabhängig von Spielstand-Versionen. Kein Build-Datum-Roulette.',
        },
        {
          label: 'Datenschutz & Lizenzen',
          description: 'Datenschutzhinweise erweitert sowie Lizenzhinweise Dritter und Länderdaten-Quelldateien zum Herunterladen ergänzt. Auch der Papierkram bekommt seinen Platz im Atlas.',
        },
      ],
    },
  },
] as const satisfies readonly Release[]

export function releaseVersion(release: Pick<Release, 'major' | 'date'>): string {
  return `v${release.major}.${release.date.replace(/-/g, '')}`
}

export const CURRENT_RELEASE = RELEASES[0]
export const APP_VERSION = releaseVersion(CURRENT_RELEASE)
