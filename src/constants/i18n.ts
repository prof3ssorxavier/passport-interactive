import type { PageIndex } from '@/types/passport';

export type Language = 'pt' | 'es';
export type CrestStoryTopic = 'colibri' | 'tangerine';

export interface PageTranslation {
  readonly index: PageIndex;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
}

export interface PolaroidNote {
  readonly caption: string;
  readonly date: string;
  readonly backNote: readonly string[];
}

export interface Translations {
  readonly langName: string;
  readonly countryName: string;
  readonly countryLine1: string;
  readonly countryLine2: string;
  readonly passportTitle: string;
  readonly passportNoLabel: string;
  readonly inspectButton: string;
  readonly restOnDeskButton: string;
  readonly signButton: string;
  readonly signingActiveButton: string;
  readonly crestStoryButton: string;
  readonly prevButton: string;
  readonly nextButton: string;
  readonly closePassportButton: string;
  readonly pages: readonly PageTranslation[];
  readonly hotspotColibri: string;
  readonly hotspotTangerine: string;
  readonly diegeticHints: {
    readonly openCover: string;
    readonly exploreDesk: string;
    readonly signPrompt: string;
    readonly stampPrompt: string;
    readonly stampLockedHint: string;
    readonly signHereBadge: string;
    readonly redoSignatureBadge: string;
    readonly polaroidFlip: string;
    readonly polaroidClose: string;
    readonly radioPlaying: string;
    readonly radioPaused: string;
  };
  readonly polaroids: readonly [PolaroidNote, PolaroidNote];
  readonly validationStamp: {
    readonly label: string;
    readonly sublabel: string;
  };
  readonly diplomaticLetter: {
    readonly greeting: string;
    readonly lines: readonly string[];
    readonly closing: string;
  };
  readonly signatureModal: {
    readonly title: string;
    readonly subtitle: string;
    readonly marcosSignedLabel: string;
    readonly allisonPromptLabel: string;
    readonly clear: string;
    readonly cancel: string;
    readonly apply: string;
  };
  readonly crestStory: {
    readonly title: string;
    readonly subtitle: string;
    readonly close: string;
    readonly colibri: {
      readonly tab: string;
      readonly heading: string;
      readonly body: string;
    };
    readonly tangerine: {
      readonly tab: string;
      readonly heading: string;
      readonly body: string;
    };
    readonly dateCaption: string;
  };
  readonly textures: {
    readonly sig1Label: string;
    readonly sig2Label: string;
    readonly legalLine1: string;
    readonly legalLine2: string;
    readonly bearer1Label: string;
    readonly bearer2Label: string;
    readonly birthplaceLabel: string;
    readonly nationalityLabel: string;
    readonly nationalityValue: string;
    readonly issueDateLabel: string;
    readonly issueDateValue: string;
    readonly expiryDateLabel: string;
    readonly expiryDateValue: string;
    readonly authorityLabel: string;
    readonly authorityValue: string;
    readonly antiguaCaption: string;
    readonly endorsementsTitle: string;
    readonly notesHeading: string;
    readonly noteJointPassport: string;
    readonly noteIssue: string;
    readonly sdqPageTitle: string;
    readonly sdqCityLabel: string;
    readonly sdqClassLabel: string;
    readonly sdqClassValue: string;
    readonly sdqStatusValue: string;
  };
}

export const I18N: Record<Language, Translations> = {
  pt: {
    langName: 'Português',
    countryName: 'REPÚBLICA DAS TANGERINAS',
    countryLine1: 'REPÚBLICA DAS',
    countryLine2: 'TANGERINAS',
    passportTitle: 'PASSAPORTE',
    passportNoLabel: 'PASSAPORTE Nº',
    inspectButton: 'Inspecionar',
    restOnDeskButton: 'Pousar',
    signButton: 'Assinar',
    signingActiveButton: 'Assinando',
    crestStoryButton: 'Brasão',
    prevButton: 'Anterior',
    nextButton: 'Próxima',
    closePassportButton: 'Fechar passaporte',
    pages: [
      {
        index: 0,
        label: 'Capa Fechada',
        shortLabel: 'Capa',
        description: 'Couro bordô diplomático com brasão em ouro',
      },
      {
        index: 1,
        label: 'Perfil & Assinaturas',
        shortLabel: 'Perfil',
        description: 'Marcos & Allison • MA060826',
      },
      {
        index: 2,
        label: 'Guatemala & Santo Domingo',
        shortLabel: 'Vistos',
        description: 'Antigua Guatemala (Out 2026) • Santo Domingo',
      },
      {
        index: 3,
        label: 'Para Vida — Nota Diplomática',
        shortLabel: 'Carta',
        description: 'Observações oficiais e nota pessoal',
      },
    ],
    hotspotColibri: 'O Colibri',
    hotspotTangerine: 'A Tangerina',
    diegeticHints: {
      openCover: 'Toque na borda da capa para abrir • ou explore os objetos sobre a mesa',
      exploreDesk: 'Clique no rádio para tocar Tangerina, no carimbo ou nas Polaroids',
      signPrompt: 'Allison, toque no campo de assinatura na Página 01 para validar',
      stampPrompt: 'Toque no carimbo de madeira para validar o passaporte',
      stampLockedHint: 'Assine a Página 01 primeiro para destravar o carimbo',
      signHereBadge: 'Assinar aqui',
      redoSignatureBadge: 'Refazer assinatura',
      polaroidFlip: 'Toque na foto para virar e ler o verso',
      polaroidClose: 'Toque fora para devolver à mesa',
      radioPlaying: 'Tocando: Tangerina',
      radioPaused: 'Tocar: Tangerina',
    },
    polaroids: [
      {
        caption: 'Nosso sorriso favorito',
        date: '06.08.2026',
        backNote: [
          'Entre o Brasil e Honduras,',
          'cada quilômetro valeu a pena',
          'só para ver esse sorriso de perto.',
          '— Com todo amor, Marcos',
        ],
      },
      {
        caption: 'Onde o tempo para',
        date: 'Nosso beijo',
        backNote: [
          'Em qualquer lugar do mundo,',
          'basta fechar os olhos e te beijar',
          'para ter certeza de que encontrei',
          'o meu lar na República das Tangerinas.',
        ],
      },
    ],
    validationStamp: {
      label: 'VALIDADO',
      sublabel: '06 AGO 2026 • TNG',
    },
    diplomaticLetter: {
      greeting: 'Meu amor,',
      lines: [
        'Este passaporte não tem data de validade, porque o destino',
        'mais bonito da minha vida é caminhar ao seu lado.',
        '',
        'De Cabo de Santo Agostinho até Honduras, de Antigua até',
        'o nosso novo lar em Santo Domingo, cada carimbo aqui',
        'guarda a certeza de que casa é onde você está.',
        '',
        'Que a nossa República das Tangerinas seja sempre cheia',
        'de doçura na união, leveza como o voo dos colibris e',
        'infinitas novas páginas para preenchermos juntos.',
      ],
      closing: 'Para toda a vida,',
    },
    signatureModal: {
      title: 'Assinatura de Allison',
      subtitle: 'Câmera travada — assine com o dedo ou mouse ao lado da assinatura de Marcos',
      marcosSignedLabel: 'Marcos da Silva Xavier (Assinado)',
      allisonPromptLabel: 'Allison Pamela Ardon Segura — Assine aqui',
      clear: 'Limpar',
      cancel: 'Cancelar',
      apply: 'Confirmar & Carimbar',
    },
    crestStory: {
      title: 'O Brasão da República das Tangerinas',
      subtitle: 'Os símbolos que guardam a nossa história',
      close: 'Fechar',
      colibri: {
        tab: 'Os Colibris',
        heading: 'Dois Colibris em Voo',
        body: 'Os dois colibris simétricos que guardam o escudo representam a leveza, a devoção e a coragem de atravessar fronteiras. Assim como essas pequenas aves capazes de voar longas distâncias guiadas pelo coração, cada viagem entre o Brasil e Honduras nos lembra que o amor encontra sempre o caminho de volta para casa.',
      },
      tangerine: {
        tab: 'A Tangerina',
        heading: 'A Tangerina no Coração do Escudo',
        body: 'No centro do brasão brilha a tangerina — símbolo de calor, doçura e dos pequenos momentos compartilhados que tornam a vida vibrante. Dividida em gomos feitos para serem aproveitados juntos, ela representa a nossa própria "República": um lar feito de afeto, risadas e novas memórias pelo mundo.',
      },
      dateCaption: 'Data comemorativa gravada na faixa: 06.08.2026',
    },
    textures: {
      sig1Label: 'Assinatura do Titular 1 / Bearer 1 Signature',
      sig2Label: 'Assinatura do Titular 2 / Bearer 2 Signature',
      legalLine1: 'Este passaporte deve ser assinado pelos titulares,',
      legalLine2: 'salvo em caso de incapacidade.',
      bearer1Label: 'TITULAR 01 / BEARER 01',
      bearer2Label: 'TITULAR 02 / BEARER 02',
      birthplaceLabel: 'LOCAL DE NASCIMENTO / PLACE OF BIRTH',
      nationalityLabel: 'NACIONALIDADE / NATIONALITY',
      nationalityValue: 'TANGERINENSE • BRA / HND',
      issueDateLabel: 'DATA DE EMISSÃO / DATE OF ISSUE',
      issueDateValue: '06 AGO/AUG 2026',
      expiryDateLabel: 'VÁLIDO ATÉ / DATE OF EXPIRY',
      expiryDateValue: '06 AGO/AUG 2036',
      authorityLabel: 'AUTORIDADE / AUTHORITY',
      authorityValue: 'MIN. DAS TANGERINAS / TNG',
      antiguaCaption: 'Antigua Guatemala • Outubro 2026',
      endorsementsTitle: 'OBSERVAÇÕES / ENDORSEMENTS',
      notesHeading: 'Notas Diplomáticas',
      noteJointPassport: '• Passaporte Conjunto Nº',
      noteIssue: '• Emissão Comemorativa:',
      sdqPageTitle: 'VISTO DE RESIDÊNCIA — SANTO DOMINGO',
      sdqCityLabel: 'CIDADE / CITY',
      sdqClassLabel: 'CATEGORIA / CLASS',
      sdqClassValue: 'RESIDÊNCIA PERMANENTE',
      sdqStatusValue: 'APROVADO • MÚLTIPLAS ENTRADAS',
    },
  },
  es: {
    langName: 'Español',
    countryName: 'REPÚBLICA DE LAS TANGERINAS',
    countryLine1: 'REPÚBLICA DE LAS',
    countryLine2: 'TANGERINAS',
    passportTitle: 'PASAPORTE',
    passportNoLabel: 'PASAPORTE Nº',
    inspectButton: 'Inspeccionar',
    restOnDeskButton: 'Dejar',
    signButton: 'Firmar',
    signingActiveButton: 'Firmando',
    crestStoryButton: 'Escudo',
    prevButton: 'Anterior',
    nextButton: 'Siguiente',
    closePassportButton: 'Cerrar pasaporte',
    pages: [
      {
        index: 0,
        label: 'Portada Cerrada',
        shortLabel: 'Portada',
        description: 'Cuero burdeos diplomático con escudo dorado',
      },
      {
        index: 1,
        label: 'Perfil y Firmas',
        shortLabel: 'Perfil',
        description: 'Marcos y Allison • MA060826',
      },
      {
        index: 2,
        label: 'Guatemala y Santo Domingo',
        shortLabel: 'Visas',
        description: 'Antigua Guatemala (Oct 2026) • Santo Domingo',
      },
      {
        index: 3,
        label: 'Para Vida — Nota Diplomática',
        shortLabel: 'Carta',
        description: 'Observaciones oficiales y nota personal',
      },
    ],
    hotspotColibri: 'El Colibrí',
    hotspotTangerine: 'La Mandarina',
    diegeticHints: {
      openCover: 'Toca el borde de la portada para abrir • o explora los objetos de la mesa',
      exploreDesk: 'Toca la radio para escuchar Tangerina, el sello o las Polaroids',
      signPrompt: 'Allison, toca el espacio de firma en la Página 01 para validar',
      stampPrompt: 'Toca el sello de madera para validar el pasaporte',
      stampLockedHint: 'Firma la Página 01 primero para desbloquear el sello',
      signHereBadge: 'Firmar aquí',
      redoSignatureBadge: 'Rehacer firma',
      polaroidFlip: 'Toca la foto para girarla y leer el reverso',
      polaroidClose: 'Toca fuera para devolverla a la mesa',
      radioPlaying: 'Sonando: Tangerina',
      radioPaused: 'Escuchar: Tangerina',
    },
    polaroids: [
      {
        caption: 'Nuestra sonrisa favorita',
        date: '06.08.2026',
        backNote: [
          'Entre Brasil y Honduras,',
          'cada kilómetro valió la pena',
          'solo por ver esa sonrisa de cerca.',
          '— Con todo mi amor, Marcos',
        ],
      },
      {
        caption: 'Donde el tiempo se detiene',
        date: 'Nuestro beso',
        backNote: [
          'En cualquier lugar del mundo,',
          'basta cerrar los ojos y besarte',
          'para saber que encontré mi hogar',
          'en la República de las Tangerinas.',
        ],
      },
    ],
    validationStamp: {
      label: 'VALIDATED',
      sublabel: '06 AUG 2026 • TNG',
    },
    diplomaticLetter: {
      greeting: 'Mi amor,',
      lines: [
        'Este pasaporte no tiene fecha de caducidad, porque el destino',
        'más hermoso de mi vida es caminar a tu lado.',
        '',
        'Desde Cabo de Santo Agostinho hasta Honduras, de Antigua',
        'hasta nuestro nuevo hogar en Santo Domingo, cada sello aquí',
        'guarda la certeza de que hogar es donde estás tú.',
        '',
        'Que nuestra República de las Tangerinas esté siempre llena',
        'de dulzura en la unión, ligereza como el vuelo de los colibríes',
        'e infinitas páginas nuevas para llenar juntos.',
      ],
      closing: 'Para toda la vida,',
    },
    signatureModal: {
      title: 'Firma de Allison',
      subtitle: 'Cámara bloqueada — firma con tu dedo o ratón junto a la firma de Marcos',
      marcosSignedLabel: 'Marcos da Silva Xavier (Firmado)',
      allisonPromptLabel: 'Allison Pamela Ardon Segura — Firma aquí',
      clear: 'Borrar',
      cancel: 'Cancelar',
      apply: 'Confirmar y Sellar',
    },
    crestStory: {
      title: 'El Escudo de la República de las Tangerinas',
      subtitle: 'Los símbolos que guardan nuestra historia',
      close: 'Cerrar',
      colibri: {
        tab: 'Los Colibríes',
        heading: 'Dos Colibríes en Vuelo',
        body: 'Los dos colibríes simétricos que resguardan el escudo simbolizan la ligereza, la devoción y la valentía de cruzar fronteras. Como estas pequeñas aves capaces de recorrer grandes distancias guiadas por el corazón, cada viaje entre Honduras y Brasil nos recuerda que el amor siempre encuentra el camino de vuelta a casa.',
      },
      tangerine: {
        tab: 'La Tangerina',
        heading: 'La Tangerina en el Corazón del Escudo',
        body: 'En el centro del escudo brilla la tangerina — símbolo de calidez, dulzura y de los pequeños instantes compartidos que llenan la vida de color. Dividida en gajos hechos para disfrutarse juntos, representa nuestra propia "República": un hogar construido con cariño, risas y recuerdos por el mundo.',
      },
      dateCaption: 'Fecha conmemorativa grabada en la cinta: 06.08.2026',
    },
    textures: {
      sig1Label: 'Firma del Titular 1 / Bearer 1 Signature',
      sig2Label: 'Firma del Titular 2 / Bearer 2 Signature',
      legalLine1: 'Este pasaporte debe ser firmado por los titulares,',
      legalLine2: 'salvo en caso de incapacidad.',
      bearer1Label: 'TITULAR 01 / BEARER 01',
      bearer2Label: 'TITULAR 02 / BEARER 02',
      birthplaceLabel: 'LUGAR DE NACIMIENTO / PLACE OF BIRTH',
      nationalityLabel: 'NACIONALIDAD / NATIONALITY',
      nationalityValue: 'TANGERINENSE • BRA / HND',
      issueDateLabel: 'FECHA DE EMISIÓN / DATE OF ISSUE',
      issueDateValue: '06 AGO/AUG 2026',
      expiryDateLabel: 'VÁLIDO HASTA / DATE OF EXPIRY',
      expiryDateValue: '06 AGO/AUG 2036',
      authorityLabel: 'AUTORIDAD / AUTHORITY',
      authorityValue: 'MIN. DE LAS TANGERINAS / TNG',
      antiguaCaption: 'Antigua Guatemala • Octubre 2026',
      endorsementsTitle: 'OBSERVACIONES / ENDORSEMENTS',
      notesHeading: 'Notas Diplomáticas',
      noteJointPassport: '• Pasaporte Conjunto Nº',
      noteIssue: '• Emisión Conmemorativa:',
      sdqPageTitle: 'VISA DE RESIDENCIA — SANTO DOMINGO',
      sdqCityLabel: 'CIUDAD / CITY',
      sdqClassLabel: 'CATEGORÍA / CLASS',
      sdqClassValue: 'RESIDENCIA PERMANENTE',
      sdqStatusValue: 'APROBADO • MÚLTIPLAS ENTRADAS',
    },
  },
};
