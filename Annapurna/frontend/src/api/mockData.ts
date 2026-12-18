import type {
  AgentTraceStep,
  AgrometAdvisory,
  AppMode,
  AssignedSlot,
  EvidenceListResponse,
  EvidenceRecord,
  EvidenceRequestBody,
  EvidenceResponse,
  PlotState,
  PostFrostState,
  PumpId,
  PumpSlot,
  RiskLevel,
  SlotRequestBody,
  SlotStatus,
  VillageState,
  WeatherSummary,
} from '../types/api'

export const TIMELINE_HOURS: string[] = [
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
  '22:00',
  '23:00',
  '00:00',
  '01:00',
  '02:00',
  '03:00',
  '04:00',
  '05:00',
  '06:00',
  '07:00',
]

const FEEDER_SLOTS: Array<{ start: string; end: string }> = [
  { start: '14:15', end: '15:00' },
  { start: '15:00', end: '15:45' },
  { start: '15:45', end: '16:30' },
  { start: '16:30', end: '17:15' },
  { start: '17:15', end: '18:00' },
]

interface PlotSeed {
  id: string
  farmer_name_en: string
  farmer_name_hi: string
  crop: 'mustard' | 'potato' | 'tomato' | 'gram' | 'wheat'
  crop_label_en: string
  crop_label_hi: string
  sensitivity_weight: number
  lat: number
  lon: number
  elevation_m: number
  tpi_m: number
  soil_moisture: number
  svg_polygon: string
  svg_centroid: [number, number]
  frost_hourly_c: number[]
  live_hourly_c: number[]
  frost_priority: number
  live_priority: number
}

const BHARATPUR_PLOT_SEEDS: PlotSeed[] = [
  {
    id: 'plot-1',
    farmer_name_en: 'Ramesh Chaudhary',
    farmer_name_hi: 'रमेश चौधरी',
    crop: 'mustard',
    crop_label_en: 'Mustard (Pusa Bold)',
    crop_label_hi: 'सरसों (पूसा बोल्ड)',
    sensitivity_weight: 1.35,
    lat: 27.2144,
    lon: 77.5028,
    elevation_m: 175.6,
    tpi_m: -2.4,
    soil_moisture: 0.21,
    // Central-West Frost Basin (non-overlapping inside 600x420 viewBox)
    svg_polygon: '172,146 294,138 298,224 182,230',
    svg_centroid: [236, 184],
    frost_hourly_c: [
      16.5, 15.0, 13.6, 12.3, 11.2, 8.8, 6.6, 4.9, 3.5, 2.2, 1.1, 0.3, -0.2,
      -0.5, -0.7, -0.5, 0.4, 2.5,
    ],
    live_hourly_c: [
      18.4, 17.3, 16.3, 15.3, 14.4, 12.6, 10.9, 9.4, 8.1, 7.0, 6.1, 5.3, 4.7,
      4.3, 4.1, 4.3, 5.2, 7.1,
    ],
    frost_priority: 98,
    live_priority: 34,
  },
  {
    id: 'plot-2',
    farmer_name_en: 'Savita Devi',
    farmer_name_hi: 'सविता देवी',
    crop: 'potato',
    crop_label_en: 'Potato (Kufri Jyoti)',
    crop_label_hi: 'आलू (कुफरी ज्योति)',
    sensitivity_weight: 1.45,
    lat: 27.2142,
    lon: 77.5014,
    elevation_m: 175.9,
    tpi_m: -2.1,
    soil_moisture: 0.24,
    // Central-East Frost Basin
    svg_polygon: '308,138 420,148 408,236 312,226',
    svg_centroid: [362, 186],
    frost_hourly_c: [
      16.5, 15.1, 13.8, 12.6, 11.5, 9.1, 6.9, 5.2, 3.8, 2.5, 1.4, 0.6, 0.1,
      -0.2, -0.4, -0.2, 0.7, 2.8,
    ],
    live_hourly_c: [
      18.5, 17.5, 16.5, 15.6, 14.7, 12.9, 11.2, 9.7, 8.4, 7.3, 6.4, 5.6, 5.0,
      4.6, 4.4, 4.6, 5.5, 7.4,
    ],
    frost_priority: 96,
    live_priority: 32,
  },
  {
    id: 'plot-3',
    farmer_name_en: 'Harish Jat',
    farmer_name_hi: 'हरीश जाट',
    crop: 'potato',
    crop_label_en: 'Potato (Kufri Bahar)',
    crop_label_hi: 'आलू (कुफरी बहार)',
    sensitivity_weight: 1.45,
    lat: 27.2143,
    lon: 77.5043,
    elevation_m: 176.2,
    tpi_m: -1.8,
    soil_moisture: 0.23,
    // Lower Central Frost Basin
    svg_polygon: '180,244 298,238 406,248 418,296 296,302 164,294',
    svg_centroid: [292, 272],
    frost_hourly_c: [
      16.5, 15.2, 14.0, 12.8, 11.8, 9.4, 7.2, 5.5, 4.1, 2.8, 1.7, 0.9, 0.4,
      0.1, -0.1, 0.1, 1.0, 3.1,
    ],
    live_hourly_c: [
      18.6, 17.6, 16.7, 15.8, 15.0, 13.2, 11.5, 10.0, 8.7, 7.6, 6.7, 5.9, 5.3,
      4.9, 4.7, 4.9, 5.8, 7.7,
    ],
    frost_priority: 93,
    live_priority: 30,
  },
  {
    id: 'plot-4',
    farmer_name_en: 'Mukesh Sharma',
    farmer_name_hi: 'मुकेश शर्मा',
    crop: 'mustard',
    crop_label_en: 'Mustard (RH-749)',
    crop_label_hi: 'सरसों (RH-749)',
    sensitivity_weight: 1.35,
    lat: 27.2153,
    lon: 77.5012,
    elevation_m: 176.9,
    tpi_m: -1.1,
    soil_moisture: 0.26,
    // West Mid-Slope
    svg_polygon: '32,134 156,144 168,262 146,296 30,278',
    svg_centroid: [104, 214],
    frost_hourly_c: [
      16.6, 15.4, 14.3, 13.2, 12.3, 10.0, 7.9, 6.2, 4.8, 3.5, 2.4, 1.6, 1.1,
      0.8, 0.7, 0.9, 1.8, 3.8,
    ],
    live_hourly_c: [
      18.8, 17.9, 17.1, 16.3, 15.5, 13.7, 12.0, 10.5, 9.2, 8.1, 7.2, 6.4, 5.8,
      5.4, 5.2, 5.4, 6.3, 8.2,
    ],
    frost_priority: 79,
    live_priority: 26,
  },
  {
    id: 'plot-5',
    farmer_name_en: 'Sunita Verma',
    farmer_name_hi: 'सुनीता वर्मा',
    crop: 'tomato',
    crop_label_en: 'Tomato (Pusa Ruby)',
    crop_label_hi: 'टमाटर (पूसा रूबी)',
    sensitivity_weight: 1.5,
    lat: 27.2155,
    lon: 77.5029,
    elevation_m: 177.2,
    tpi_m: -0.8,
    soil_moisture: 0.27,
    // East Mid-Slope
    svg_polygon: '434,148 568,142 570,274 446,290 420,256',
    svg_centroid: [496, 216],
    frost_hourly_c: [
      16.7, 15.6, 14.5, 13.5, 12.6, 10.3, 8.2, 6.6, 5.2, 3.9, 2.8, 2.0, 1.5,
      1.2, 1.1, 1.3, 2.2, 4.2,
    ],
    live_hourly_c: [
      18.9, 18.1, 17.3, 16.5, 15.8, 14.0, 12.3, 10.8, 9.5, 8.4, 7.5, 6.7, 6.1,
      5.7, 5.5, 5.7, 6.6, 8.5,
    ],
    frost_priority: 76,
    live_priority: 25,
  },
  {
    id: 'plot-6',
    farmer_name_en: 'Brijesh Meena',
    farmer_name_hi: 'बृजेश मीणा',
    crop: 'gram',
    crop_label_en: 'Gram (Chana)',
    crop_label_hi: 'चना (देसी)',
    sensitivity_weight: 1.2,
    lat: 27.2154,
    lon: 77.5045,
    elevation_m: 178.3,
    tpi_m: 0.3,
    soil_moisture: 0.28,
    // South Mid-Slope Bench
    svg_polygon: '42,294 148,312 296,318 436,312 564,292 556,390 44,390',
    svg_centroid: [298, 352],
    frost_hourly_c: [
      16.8, 15.8, 14.8, 13.9, 13.1, 10.9, 8.9, 7.3, 5.9, 4.6, 3.5, 2.7, 2.2,
      1.9, 1.8, 2.0, 2.9, 4.9,
    ],
    live_hourly_c: [
      19.1, 18.4, 17.7, 17.0, 16.3, 14.5, 12.8, 11.3, 10.0, 8.9, 8.0, 7.2, 6.6,
      6.2, 6.0, 6.2, 7.1, 9.0,
    ],
    frost_priority: 61,
    live_priority: 21,
  },
  {
    id: 'plot-7',
    farmer_name_en: 'Devendra Singh',
    farmer_name_hi: 'देवेंद्र सिंह',
    crop: 'wheat',
    crop_label_en: 'Wheat (HD-2967)',
    crop_label_hi: 'गेहूं (HD-2967)',
    sensitivity_weight: 0.85,
    lat: 27.2165,
    lon: 77.5018,
    elevation_m: 179.4,
    tpi_m: 1.4,
    soil_moisture: 0.31,
    // Upper-West Ridge
    svg_polygon: '32,34 274,28 292,118 148,132 36,120',
    svg_centroid: [158, 84],
    frost_hourly_c: [
      16.9, 16.0, 15.2, 14.4, 13.7, 11.6, 9.6, 8.0, 6.6, 5.3, 4.2, 3.4, 2.9,
      2.6, 2.5, 2.7, 3.6, 5.6,
    ],
    live_hourly_c: [
      19.3, 18.6, 18.0, 17.4, 16.8, 15.0, 13.3, 11.8, 10.5, 9.4, 8.5, 7.7, 7.1,
      6.7, 6.5, 6.7, 7.6, 9.5,
    ],
    frost_priority: 32,
    live_priority: 18,
  },
  {
    id: 'plot-8',
    farmer_name_en: 'Kamla Devi',
    farmer_name_hi: 'कमला देवी',
    crop: 'wheat',
    crop_label_en: 'Wheat (PBW-550)',
    crop_label_hi: 'गेहूं (PBW-550)',
    sensitivity_weight: 0.85,
    lat: 27.2166,
    lon: 77.504,
    elevation_m: 179.9,
    tpi_m: 1.9,
    soil_moisture: 0.32,
    // Upper-East Ridge
    svg_polygon: '290,28 564,34 568,128 430,136 308,118',
    svg_centroid: [430, 84],
    frost_hourly_c: [
      17.0, 16.2, 15.4, 14.6, 14.0, 11.9, 10.0, 8.4, 7.0, 5.7, 4.6, 3.8, 3.3,
      3.0, 2.9, 3.1, 4.0, 6.0,
    ],
    live_hourly_c: [
      19.5, 18.9, 18.3, 17.7, 17.2, 15.4, 13.7, 12.2, 10.9, 9.8, 8.9, 8.1, 7.5,
      7.1, 6.9, 7.1, 8.0, 9.9,
    ],
    frost_priority: 26,
    live_priority: 16,
  },
]

interface InternalSlot {
  slot_id: string
  plot_id: string
  pump_id: PumpId
  start: string
  end: string
  duration_min: number
  status: SlotStatus
  note_en: string
  note_hi: string
}

const DEFAULT_FROST_SLOTS: InternalSlot[] = [
  {
    slot_id: 'slot-plot-1',
    plot_id: 'plot-1',
    pump_id: 'pump-1',
    start: '17:15',
    end: '18:00',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'Deepest frost basin (-2.4m TPI) locked into final pre-sunset thermal window.',
    note_hi: 'सबसे गहरे पाला गड्ढे (-2.4m) के लिए सूरज ढलने से ठीक पहले की बारी पक्की।',
  },
  {
    slot_id: 'slot-plot-2',
    plot_id: 'plot-2',
    pump_id: 'pump-2',
    start: '17:15',
    end: '18:00',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'Frost-sensitive potato pocket (-2.1m TPI) assigned sunset heat-buffer slot.',
    note_hi: 'नाज़ुक आलू के निचले खेत (-2.1m) को शाम की गरम सिंचाई बारी मिली।',
  },
  {
    slot_id: 'slot-plot-4',
    plot_id: 'plot-4',
    pump_id: 'pump-1',
    start: '16:30',
    end: '17:15',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'Mid-slope mustard crop scheduled ahead of evening inversion.',
    note_hi: 'मध्यम ढलान की सरसों को शाम के पाले से पहले सिंचाई बारी दी गई।',
  },
  {
    slot_id: 'slot-plot-7',
    plot_id: 'plot-7',
    pump_id: 'pump-2',
    start: '16:30',
    end: '17:15',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'Upper-ridge wheat routine slot; can yield to frost-critical plots on demand.',
    note_hi: 'ऊपरी टीले के गेहूँ की नियमित बारी — पाला संकट आने पर बदली जा सकती है।',
  },
  {
    slot_id: 'slot-plot-3',
    plot_id: 'plot-3',
    pump_id: 'pump-1',
    start: '15:45',
    end: '16:30',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'Potato basin slot; eligible for 16:30 promotion when conflict check runs.',
    note_hi: 'आलू खेत की शुरुआती बारी — 4:30 के टकराव में उच्च प्राथमिकता के योग्य।',
  },
  {
    slot_id: 'slot-plot-5',
    plot_id: 'plot-5',
    pump_id: 'pump-2',
    start: '15:45',
    end: '16:30',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'East mid-slope tomato pre-cooling moisture buffer.',
    note_hi: 'पूर्वी ढलान पर टमाटर की नमी बचाए रखने की बारी।',
  },
  {
    slot_id: 'slot-plot-6',
    plot_id: 'plot-6',
    pump_id: 'pump-1',
    start: '15:00',
    end: '15:45',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'Southern bench gram field scheduled mid-afternoon.',
    note_hi: 'दक्षिणी मेड़ पर चने की दोपहर बाद की सिंचाई बारी।',
  },
  {
    slot_id: 'slot-plot-8',
    plot_id: 'plot-8',
    pump_id: 'pump-1',
    start: '14:15',
    end: '15:00',
    duration_min: 45,
    status: 'CONFIRMED',
    note_en: 'Upper-east wheat ridge irrigated early in feeder window.',
    note_hi: 'ऊपरी टीले के गेहूँ को बिजली समय की शुरुआत में बारी मिली।',
  },
]

const DEFAULT_TRACE: AgentTraceStep[] = [
  {
    step: 1,
    tool: 'score_village_frost_pockets',
    summary_en: 'Ingested Bharatpur 2m air forecast (4.0°C, 4% low cloud, 2.1 km/h wind) & Copernicus 90m TPI; flagged -2.4m basin at -0.7°C.',
    summary_hi: 'भरतपुर मौसम (4.0°C हवा, 4% बादल, 2.1 किमी/घं) व 90m TPI से -2.4m गड्ढे में -0.7°C पाला चिह्नित किया।',
    duration_ms: 148,
  },
  {
    step: 2,
    tool: 'allocate_borewell_slots',
    summary_en: 'Allocated 2-pump 14:00–18:00 3-phase feeder queue prioritizing low-lying mustard & potato fields.',
    summary_hi: 'दोपहर 2–6 बजे की 3-फेज़ बिजली में 2 पंपों की बारी सबसे संवेदनशील सरसों व आलू खेतों को दी।',
    duration_ms: 176,
  },
  {
    step: 3,
    tool: 'generate_agromet_guardrails',
    summary_en: 'Generated crop-specific afternoon irrigation & FAO no-smoke DO/DON’T advisories in Hindi & English.',
    summary_hi: 'फसल के अनुसार दोपहर सिंचाई व FAO धुआं-रोक सलाह हिन्दी और अंग्रेज़ी में तैयार की।',
    duration_ms: 112,
  },
]

const LIVE_TRACE: AgentTraceStep[] = [
  {
    step: 1,
    tool: 'score_village_frost_pockets',
    summary_en: 'Live Bharatpur check: 2m air 6.4°C, 28% cloud cover, wind 6.8 km/h; lowest basin canopy stays at +4.1°C.',
    summary_hi: 'लाइव मौसम जाँच: हवा 6.4°C, 28% बादल, 6.8 किमी/घं हवा — निचले खेत में भी पारा +4.1°C सुरक्षित।',
    duration_ms: 124,
  },
  {
    step: 2,
    tool: 'generate_agromet_guardrails',
    summary_en: 'Issued routine winter irrigation & aphid-scouting advisory across all 8 plots.',
    summary_hi: 'सभी 8 खेतों के लिए सामान्य सिंचाई व माहू निगरानी सलाह जारी की।',
    duration_ms: 94,
  },
]

const POST_FROST_TRACE: AgentTraceStep[] = [
  {
    step: 1,
    tool: 'score_village_frost_pockets',
    summary_en: 'Verified sub-zero basin frost event (-0.7°C at 04:00 IST) with 54h left in 72h PMFBY window.',
    summary_hi: 'सुबह 4 बजे पाले की पुष्टि (-0.7°C); 72 घंटे की PMFBY दावा सीमा में 54 घंटे शेष हैं।',
    duration_ms: 132,
  },
  {
    step: 2,
    tool: 'trigger_post_frost_protocol',
    summary_en: 'Enabled 7-day no-prune recovery lock, PMFBY 14447 checklist, and fungal blight scouting alerts.',
    summary_hi: '7-दिन फसल न काटने की सुरक्षा चेतावनी, PMFBY 14447 निर्देश और झुलसा रोग निगरानी सक्रिय की।',
    duration_ms: 118,
  },
]

const EVIDENCE_STORAGE_KEY = 'palaguard_damage_evidence'

interface MockClusterRuntime {
  slots: InternalSlot[]
  traceByMode: Partial<Record<AppMode, AgentTraceStep[]>>
}

const clusterStore = new Map<string, MockClusterRuntime>()
const memoryEvidenceStore = new Map<string, EvidenceRecord[]>()

function cloneSlots(slots: InternalSlot[]): InternalSlot[] {
  return slots.map((slot) => ({ ...slot }))
}

function getClusterRuntime(clusterId: string): MockClusterRuntime {
  const existing = clusterStore.get(clusterId)
  if (existing) {
    return existing
  }
  const created: MockClusterRuntime = {
    slots: cloneSlots(DEFAULT_FROST_SLOTS),
    traceByMode: {},
  }
  clusterStore.set(clusterId, created)
  return created
}

function classifyRisk(minCanopyC: number): RiskLevel {
  if (minCanopyC <= 0.5) return 'RED'
  if (minCanopyC <= 2.0) return 'AMBER'
  return 'GREEN'
}

function buildAgrometAdvisory(
  plot: PlotState,
  mode: AppMode,
): AgrometAdvisory {
  if (mode === 'post_frost') {
    return {
      plot_id: plot.id,
      headline_hi: `${plot.farmer_name_hi} (${plot.crop_label_hi}): पाला के बाद 7 दिन कटाई रोकें और बीमा फोटो दर्ज करें`,
      headline_en: `${plot.farmer_name_en} (${plot.crop_label_en}): Hold pruning for 7 days & log PMFBY evidence`,
      do_list: [
        {
          hi: 'क्षतिग्रस्त खेत की अलग-अलग कोण से 3–4 जियो-टैग फोटो 72 घंटे के भीतर सेव करें।',
          en: 'Capture 3–4 geo-tagged photos of scorched leaves and pods within the 72-hour PMFBY window.',
        },
        {
          hi: 'सुबह की धूप निकलने के बाद हल्की सिंचाई व फफूंद-नाशी (मैन्कोज़ेब 2 ग्रा/लीटर) का छिड़काव करें।',
          en: 'Provide light morning irrigation and protective fungicide spray (Mancozeb 2g/L) to prevent blight.',
        },
        {
          hi: '14447 (कृषि रक्षक) पर कॉल करके लिखित दावा संदर्भ संख्या नोट कर लें।',
          en: 'Call 14447 (Krishi Rakshak) and keep your PMFBY intimation reference number handy.',
        },
      ],
      dont_list: [
        {
          hi: '7 दिन तक जली हुई पत्तियां या टहनियां न काटें और न ही खेत की जुताई करें।',
          en: 'Do NOT prune, uproot, or plough frost-damaged plants for at least 7 days.',
        },
        {
          hi: 'बीमा सर्वे पूरा होने से पहले फसल अवशेष को जलाएं या मवेशियों को न चराएं।',
          en: 'Do not clear or burn crop residue before the official field loss inspection.',
        },
      ],
      spray_guidance: {
        hi:
          plot.crop === 'potato'
            ? 'आलू में पछेती झुलसा से बचाव के लिए सिमॉक्सानिल + मैन्कोज़ेब (2.5 ग्राम/लीटर पानी) का छिड़काव करें।'
            : 'पौधे को तनाव से उबारने हेतु 1% घुलनशील NPK (19:19:19) या 0.2% घुलनशील सल्फर का हल्का छिड़काव करें।',
        en:
          plot.crop === 'potato'
            ? 'Spray Cymoxanil + Mancozeb (2.5g/L) within 48 hours to block post-frost potato late blight.'
            : 'Apply a light foliar spray of 1% water-soluble NPK (19:19:19) or 0.2% wettable sulphur for recovery.',
      },
    }
  }

  if (mode === 'live') {
    return {
      plot_id: plot.id,
      headline_hi: `${plot.farmer_name_hi} (${plot.crop_label_hi}): आज पाला का खतरा नहीं — सामान्य देखभाल जारी रखें`,
      headline_en: `${plot.farmer_name_en} (${plot.crop_label_en}): Safe canopy conditions tonight`,
      do_list: [
        {
          hi: 'मिट्टी की नमी बनाए रखने के लिए अपनी सामान्य बोरवेल बारी के अनुसार सिंचाई करें।',
          en: 'Continue normal soil moisture schedule according to your assigned feeder turn.',
        },
        {
          hi: 'साफ मौसम में सुबह-शाम निचले हिस्सों में चेपा/माहू कीट की निगरानी करते रहें।',
          en: 'Scout lower-basin borders for early aphids during mild winter mornings.',
        },
      ],
      dont_list: [
        {
          hi: 'बिना जरूरत के अधिक पानी खेत में न भरें — जलभराव से जड़ें सड़ सकती हैं।',
          en: 'Avoid over-flooding fields unnecessarily to protect root aeration.',
        },
      ],
      spray_guidance: {
        hi: 'फिलहाल किसी पाला-रोधी रसायन छिड़काव की आवश्यकता नहीं है।',
        en: 'No anti-frost foliar spray is needed under current mild temperatures.',
      },
    }
  }

  // simulate_frost crop-specific advisories
  if (plot.crop === 'mustard') {
    return {
      plot_id: plot.id,
      headline_hi: `${plot.farmer_name_hi} (सरसों): पत्तियों पर ${plot.min_canopy_c}°C — दोपहर हल्की सिंचाई व गंधक छिड़काव करें`,
      headline_en: `${plot.farmer_name_en} (Mustard): Canopy dropping to ${plot.min_canopy_c}°C — irrigate lightly this afternoon`,
      do_list: [
        {
          hi: 'दोपहर में ही 2–3 सेमी हल्की सिंचाई करें ताकि सूरज ढलने तक पत्तियां सूखी रहें और मिट्टी रात की ऊष्मा रोके।',
          en: 'Run light 2–3 cm afternoon irrigation only so leaves dry before dusk and soil stores heat.',
        },
        {
          hi: 'सुबह धूप चढ़ने पर (9–10 बजे) छोटे पौधों से सुरक्षा कवर हटा दें ताकि हवा व धूप मिल सके।',
          en: 'Remove nursery or tender-crop covers mid-morning once sunlight warms the canopy.',
        },
      ],
      dont_list: [
        {
          hi: 'खेत की मेड़ पर धुआं (पराली/कचरा) न जलाएं — FAO के अनुसार धुआं पाले से बचाव नहीं करता, उल्टे फसल को तनाव देता है।',
          en: 'No dhuan / residue smoke burning (FAO): smoke offers negligible frost protection and stresses crops.',
        },
        {
          hi: 'शाम को खेत की गुड़ाई या मिट्टी ढीली न करें — खुली भुरभुरी मिट्टी रात में तेज़ी से ठंडी होती है।',
          en: 'No hoeing or loosening soil before dusk — disturbed dry soil loses heat faster.',
        },
        {
          hi: 'पत्तियों से सटाकर प्लास्टिक या पॉलीथीन न ढकें — ठंडी पन्नी से छुई पत्तियां तुरंत गल जाती हैं।',
          en: 'No plastic touching leaves — use bamboo hoops so cold sheeting never contacts foliage.',
        },
      ],
      spray_guidance: {
        hi: 'सरसों व चने में 0.1% गंधक अम्ल (1 मिली/लीटर पानी) या 500 ppm थिओयूरिया (0.5 ग्राम/लीटर) का हल्का छिड़काव पाले से लगभग 2°C तक सुरक्षा देता है।',
        en: 'Spray 0.1% sulphuric acid (1 ml/L) or 500 ppm thiourea (0.5 g/L) in the afternoon for mustard/gram to improve frost tolerance by ~2°C.',
      },
    }
  }

  if (plot.crop === 'potato') {
    return {
      plot_id: plot.id,
      headline_hi: `${plot.farmer_name_hi} (आलू): गड्ढे में पारा ${plot.min_canopy_c}°C — दोपहर में मेड़ों के बीच हल्का पानी छोड़ें`,
      headline_en: `${plot.farmer_name_en} (Potato): Basin dipping to ${plot.min_canopy_c}°C — furrow-irrigate in afternoon`,
      do_list: [
        {
          hi: 'दोपहर में नालियों (कूड़ों) में आधे स्तर तक हल्का पानी दें — शाम होने से पहले पत्तियां पूरी तरह सूखी रहें।',
          en: 'Light afternoon furrow irrigation only so foliage stays dry before dusk while moist soil buffers heat.',
        },
        {
          hi: 'सुबह 9:30 बजे के बाद पुआल/कवर हल्का हटा दें ताकि धूप से पत्तियां गर्माहट ले सकें।',
          en: 'Remove temporary night covers mid-morning so sunlight dries dew and warms leaves.',
        },
      ],
      dont_list: [
        {
          hi: 'धुआं (पराली/टायर/कचरा) न जलाएं — FAO दिशानिर्देश के अनुसार धुआं पाले का कारगर उपाय नहीं है।',
          en: 'No dhuan / residue smoke burning (FAO): ineffective against radiation frost and harmful to air/crops.',
        },
        {
          hi: 'पाला चेतावनी वाली शाम को गुड़ाई या मिट्टी चढ़ाने (मिट्टी ढीली करने) का काम न करें।',
          en: 'No hoeing or loosening soil on a frost evening — dry disturbed soil cools rapidly.',
        },
        {
          hi: 'प्लास्टिक शीट सीधे आलू की पत्तियों पर न डालें — कम से कम 15 सेमी ऊंचे खूंटों का सहारा रखें।',
          en: 'No plastic touching leaves — keep frost cloth or film suspended above foliage on stakes.',
        },
      ],
      spray_guidance: {
        hi: 'शाम से पहले 500 ppm थिओयूरिया या 0.2% मैन्कोज़ेब + घुलनशील सल्फर का हल्का छिड़काव पाला व झुलसा से बचाता है।',
        en: 'Apply preventive 500 ppm thiourea or 0.2% Mancozeb + wettable sulphur in early afternoon before cooling sets in.',
      },
    }
  }

  if (plot.crop === 'tomato') {
    return {
      plot_id: plot.id,
      headline_hi: `${plot.farmer_name_hi} (टमाटर): पत्तियां ${plot.min_canopy_c}°C तक ठंडी — बांस की कमान से ढकें व दोपहर सिंचाई करें`,
      headline_en: `${plot.farmer_name_en} (Tomato): Canopy near ${plot.min_canopy_c}°C — tent rows & irrigate afternoon`,
      do_list: [
        {
          hi: 'दोपहर बाद जड़ों के पास हल्की सिंचाई करें ताकि शाम तक पत्तियां सूखी रहें।',
          en: 'Run light afternoon root-zone irrigation so foliage is dry before dusk.',
        },
        {
          hi: 'सुबह 9–10 बजे नर्सरी का कवर खोल दें ताकि फफूंद न लगे और धूप मिले।',
          en: 'Remove nursery covers mid-morning to prevent humidity buildup and warm plants.',
        },
      ],
      dont_list: [
        {
          hi: 'खेत में धुआं या फसल अवशेष न जलाएं (FAO सलाह) — इससे टमाटर के फूल झड़ सकते हैं।',
          en: 'No dhuan / residue smoke burning (FAO) — smoke will not stop radiative cooling and harms blossoms.',
        },
        {
          hi: 'जड़ों के पास मिट्टी की गुड़ाई या खुदाई न करें।',
          en: 'No hoeing or loosening soil around tomato beds on frost nights.',
        },
        {
          hi: 'पॉलीथीन को टमाटर की पत्तियों से सटाकर न रखें — छूने वाली पत्तियां बर्फ से जल जाती हैं।',
          en: 'No plastic touching leaves — support poly covers on arches above plant tops.',
        },
      ],
      spray_guidance: {
        hi: '0.1% गंधक अम्ल या 500 ppm थिओयूरिया का हल्का छिड़काव फूल व छोटे फलों को पाले से बचाता है।',
        en: 'Use 0.1% sulphuric acid or 500 ppm thiourea spray in mid-afternoon to protect tomato blossoms.',
      },
    }
  }

  if (plot.crop === 'gram') {
    return {
      plot_id: plot.id,
      headline_hi: `${plot.farmer_name_hi} (चना): मध्यम पाला खतरा (${plot.min_canopy_c}°C) — दोपहर हल्की नमी व गंधक छिड़काव करें`,
      headline_en: `${plot.farmer_name_en} (Gram): Moderate frost watch (${plot.min_canopy_c}°C) — afternoon moisture & spray`,
      do_list: [
        {
          hi: 'दोपहर में ही हल्की सिंचाई दें ताकि शाम तक पत्तियों पर पानी न रहे।',
          en: 'Apply light afternoon irrigation only so leaves dry completely before dusk.',
        },
        {
          hi: 'सुबह धूप निकलने पर मेड़ और फसल में नमी की स्थिति जांचें।',
          en: 'Check pod canopy mid-morning once sun clears night dew.',
        },
      ],
      dont_list: [
        {
          hi: 'मेड़ पर धुआं / कचरा न जलाएं (FAO सलाह)।',
          en: 'No dhuan / residue smoke burning (FAO guideline).',
        },
        {
          hi: 'खेत की गुड़ाई या मिट्टी ढीली न करें।',
          en: 'No hoeing or loosening soil ahead of a frost night.',
        },
        {
          hi: 'छोटी नर्सरी/मेड़ पर पत्तियों से सटा प्लास्टिक न बिछाएं।',
          en: 'No plastic touching leaves on covered test strips.',
        },
      ],
      spray_guidance: {
        hi: 'सरसों व चने के लिए 0.1% गंधक अम्ल (1 मिली/लीटर) या 500 ppm थिओयूरिया का छिड़काव फली लगने पर पाले से बचाता है।',
        en: '0.1% sulphuric acid (1 ml/L) or 500 ppm thiourea spray helps protect flowering gram/mustard from night chill.',
      },
    }
  }

  // Wheat (upper ridge, safe)
  return {
    plot_id: plot.id,
    headline_hi: `${plot.farmer_name_hi} (गेहूँ): ऊंचे टीले पर खेत सुरक्षित (${plot.min_canopy_c}°C) — निचले खेतों को बारी में मदद`,
    headline_en: `${plot.farmer_name_en} (Wheat): Upper ridge safe (${plot.min_canopy_c}°C) — daytime feeder flexible`,
    do_list: [
      {
        hi: 'ऊपरी टीले पर ठंडी हवा नीचे बह जाती है; अपनी दोपहर की शुरुआती सिंचाई बारी का उपयोग करें और शाम से पहले पत्तियां सूखी रखें।',
        en: 'Cold air drains off your upper ridge; use early afternoon slots so low basins get dusk turns and leaves stay dry.',
      },
      {
        hi: 'सुबह धूप में सामान्य फसल वृद्धि की निगरानी करें।',
        en: 'Inspect tillering health mid-morning under sunlight.',
      },
    ],
    dont_list: [
      {
        hi: 'पड़ोसी खेतों में धुआं / पराली न जलाएं (FAO सलाह) — इससे धुंध व नुकसान बढ़ता है।',
        en: 'No dhuan / residue smoke burning (FAO) — ineffective and worsens local air quality.',
      },
      {
        hi: 'पाला रात से पहले अनावश्यक गुड़ाई करके मिट्टी ढीली न करें।',
        en: 'No hoeing or loosening soil before cold clear nights.',
      },
      {
        hi: 'किसी भी पौधे पर सीधे पत्तियों से सटा प्लास्टिक न ढकें।',
        en: 'No plastic touching leaves on nearby vegetable borders.',
      },
    ],
    spray_guidance: {
      hi: 'गेहूँ के लिए अतिरिक्त पाला-रोधी छिड़काव की आवश्यकता नहीं; सरसों/चने के खेतों में ही 0.1% गंधक अम्ल या 500 ppm थिओयूरिया उपयोगी है।',
      en: 'No frost spray required for upper-ridge wheat; reserve 0.1% sulphuric acid / 500 ppm thiourea for mustard & gram pockets.',
    },
  }
}

function buildWeatherSummary(mode: AppMode): WeatherSummary {
  if (mode === 'live') {
    return {
      standard_app_temp_c: 6.4,
      standard_app_label_en: 'Open-Meteo 2m Air: Mild Winter Night (No Frost)',
      standard_app_label_hi: 'मौसम ऐप (2m हवा): सामान्य सर्दी — पाला नहीं',
      lowest_canopy_c: 4.1,
      cloud_cover_low_pct: 28,
      wind_speed_10m_kmh: 6.8,
      dew_point_2m_c: 3.2,
      soil_temp_0cm_c: 6.9,
      soil_moisture_0_to_1cm: 0.27,
      source: 'Annapurna Mock Microclimate Engine (Open-Meteo + TPI)',
    }
  }

  return {
    standard_app_temp_c: 4.0,
    standard_app_label_en: 'Standard Weather App says 4.0°C (Safe)',
    standard_app_label_hi: 'मौसम ऐप 4.0°C (सुरक्षित) दिखा रहा है',
    lowest_canopy_c: -0.7,
    cloud_cover_low_pct: 4,
    wind_speed_10m_kmh: 2.1,
    dew_point_2m_c: -0.9,
    soil_temp_0cm_c: 1.8,
    soil_moisture_0_to_1cm: 0.21,
    source: 'Annapurna Mock Microclimate Engine (Open-Meteo + Copernicus TPI)',
  }
}

function buildPostFrostState(mode: AppMode): PostFrostState {
  const active = mode === 'post_frost'
  return {
    active,
    frost_event_iso: '2026-12-16T04:00:00+05:30',
    days_since_frost: active ? 1 : 0,
    prune_lock_days_remaining: active ? 6 : 6,
    pmfby_hours_remaining: active ? 68 : 72,
    helpline_primary: '14447',
    helpline_secondary: '1800-200-7710',
    scouting_alerts: [
      {
        crop: 'mustard',
        pest_en: 'Aphids (Chepa / Mahu)',
        pest_hi: 'सरसों में माहू (चेपा)',
        action_en: 'Inspect yellow buds daily for 5 days after cold stress.',
        action_hi: 'ठंड के बाद लगातार 5 दिन तक पीली कलियों की रोज़ जाँच करें।',
      },
      {
        crop: 'potato',
        pest_en: 'Late Blight (Potato / Tomato)',
        pest_hi: 'आलू / टमाटर में पछेती झुलसा',
        action_en:
          'Inspect lower leaves for dark water-soaked spots; spray protective fungicide if seen.',
        action_hi:
          'निचली पत्तियों पर काले पानी-से धब्बे देखें; लक्षण दिखने पर तुरंत फफूंद-नाशी छिड़कें।',
      },
    ],
    peril_notice_hi:
      '72 घंटे के भीतर Crop Insurance App, pmfby.gov.in या 14447 पर नुकसान की सूचना दें। बीमा कंपनी से लिखित में पूछें कि आपके जिले में पाला (Frost) राज्य-अधिसूचित स्थानीय आपदा (Localized Peril) में शामिल है या केवल क्षेत्र-उपज कमी (Area-Yield Shortfall) के अंतर्गत आता है।',
    peril_notice_en:
      'Report within 72 hours via the Crop Insurance App, pmfby.gov.in, or 14447, and request written confirmation from your insurer on whether frost is a state-notified localized peril vs. area-yield shortfall in your district.',
  }
}

function buildPlotsAndSlots(
  runtime: MockClusterRuntime,
  mode: AppMode,
): { plots: PlotState[]; pump_slots: PumpSlot[] } {
  const slotByPlot = new Map<string, InternalSlot>()
  for (const s of runtime.slots) {
    slotByPlot.set(s.plot_id, s)
  }

  const plots: PlotState[] = BHARATPUR_PLOT_SEEDS.map((seed) => {
    const hourly =
      mode === 'live' ? [...seed.live_hourly_c] : [...seed.frost_hourly_c]
    const minCanopy = Math.min(...hourly)
    const riskLevel = classifyRisk(minCanopy)
    const priorityScore =
      mode === 'live' ? seed.live_priority : seed.frost_priority
    const matchedSlot = slotByPlot.get(seed.id)
    const assignedSlot: AssignedSlot | null = matchedSlot
      ? {
          slot_id: matchedSlot.slot_id,
          pump_id: matchedSlot.pump_id,
          start: matchedSlot.start,
          end: matchedSlot.end,
          duration_min: matchedSlot.duration_min,
          status: matchedSlot.status,
          note_en: matchedSlot.note_en,
          note_hi: matchedSlot.note_hi,
        }
      : null

    return {
      id: seed.id,
      farmer_name_en: seed.farmer_name_en,
      farmer_name_hi: seed.farmer_name_hi,
      crop: seed.crop,
      crop_label_en: seed.crop_label_en,
      crop_label_hi: seed.crop_label_hi,
      sensitivity_weight: seed.sensitivity_weight,
      lat: seed.lat,
      lon: seed.lon,
      elevation_m: seed.elevation_m,
      tpi_m: seed.tpi_m,
      soil_moisture: seed.soil_moisture,
      min_canopy_c: minCanopy,
      risk_level: riskLevel,
      priority_score: priorityScore,
      hourly_canopy_c: hourly,
      svg_polygon: seed.svg_polygon,
      svg_centroid: [...seed.svg_centroid] as [number, number],
      assigned_slot: assignedSlot,
    }
  })

  const plotMap = new Map(plots.map((p) => [p.id, p]))
  const pump_slots: PumpSlot[] = runtime.slots
    .map((s) => {
      const p = plotMap.get(s.plot_id)
      if (!p) return null
      return {
        slot_id: s.slot_id,
        plot_id: p.id,
        farmer_name_en: p.farmer_name_en,
        farmer_name_hi: p.farmer_name_hi,
        crop: p.crop,
        pump_id: s.pump_id,
        start: s.start,
        end: s.end,
        duration_min: s.duration_min,
        status: s.status,
        priority_score: p.priority_score,
        note_en: s.note_en,
        note_hi: s.note_hi,
      }
    })
    .filter((item): item is PumpSlot => item !== null)
    .sort((a, b) => {
      if (a.start !== b.start) return b.start.localeCompare(a.start)
      return a.pump_id.localeCompare(b.pump_id)
    })

  return { plots, pump_slots }
}

export function getMockVillageState(
  clusterId: string = 'bharatpur-01',
  mode: AppMode = 'simulate_frost',
  plotId?: string,
): VillageState {
  const runtime = getClusterRuntime(clusterId)
  const { plots, pump_slots } = buildPlotsAndSlots(runtime, mode)
  const selectedPlot = plots.find((p) => p.id === plotId) ?? plots[0]

  const baseTrace =
    runtime.traceByMode[mode] ??
    (mode === 'live'
      ? LIVE_TRACE
      : mode === 'post_frost'
        ? POST_FROST_TRACE
        : DEFAULT_TRACE)

  return {
    cluster: {
      id: clusterId,
      name_en: 'Kumher Cluster, Bharatpur',
      name_hi: 'कुम्हेर क्लस्टर, भरतपुर',
      district: 'Bharatpur, Rajasthan',
      feeder_window: {
        start: '14:00',
        end: '18:00',
      },
      max_concurrent_pumps: 2,
      mode,
      evaluated_at: new Date().toISOString(),
    },
    weather_summary: buildWeatherSummary(mode),
    timeline_hours: [...TIMELINE_HOURS],
    plots,
    pump_slots,
    agromet_advisory: buildAgrometAdvisory(selectedPlot, mode),
    agent_trace: baseTrace.map((step) => ({ ...step })),
    post_frost: buildPostFrostState(mode),
  }
}

export function resetMockVillageState(
  clusterId: string = 'bharatpur-01',
  mode: AppMode = 'simulate_frost',
  plotId?: string,
): VillageState {
  clusterStore.set(clusterId, {
    slots: cloneSlots(DEFAULT_FROST_SLOTS),
    traceByMode: {},
  })
  return getMockVillageState(clusterId, mode, plotId)
}

function findFreePumpAtTime(
  slots: InternalSlot[],
  start: string,
  ignorePlotId?: string,
): PumpId | null {
  const taken = new Set(
    slots
      .filter(
        (s) =>
          s.status !== 'CANCELLED' &&
          s.start === start &&
          s.plot_id !== ignorePlotId,
      )
      .map((s) => s.pump_id),
  )
  if (!taken.has('pump-1')) return 'pump-1'
  if (!taken.has('pump-2')) return 'pump-2'
  return null
}

function findBestAlternativeSlot(
  slots: InternalSlot[],
  excludeStart: string,
  ignorePlotId?: string,
): { start: string; end: string; pump_id: PumpId } | null {
  // Prefer 15:00-15:45 first so displaced plots cleanly fill the open afternoon pump-2 window
  const preferredOrder = [
    ...FEEDER_SLOTS.filter((w) => w.start === '15:00'),
    ...FEEDER_SLOTS.filter(
      (w) => w.start !== '15:00' && w.start !== excludeStart,
    ),
  ]

  for (const window of preferredOrder) {
    // Check pump-2 first for clean parallel load balancing, then pump-1
    const taken = new Set(
      slots
        .filter(
          (s) =>
            s.status !== 'CANCELLED' &&
            s.start === window.start &&
            s.plot_id !== ignorePlotId,
        )
        .map((s) => s.pump_id),
    )
    if (!taken.has('pump-2')) {
      return { start: window.start, end: window.end, pump_id: 'pump-2' }
    }
    if (!taken.has('pump-1')) {
      return { start: window.start, end: window.end, pump_id: 'pump-1' }
    }
  }
  return null
}

export function resolveMockSlotConflict(
  clusterId: string = 'bharatpur-01',
  body: SlotRequestBody,
): VillageState {
  const mode: AppMode = body.mode ?? 'simulate_frost'
  const runtime = getClusterRuntime(clusterId)
  const { plots } = buildPlotsAndSlots(runtime, mode)
  const plotById = new Map(plots.map((p) => [p.id, p]))

  const requester = plotById.get(body.plot_id)
  if (!requester) {
    return getMockVillageState(clusterId, mode)
  }

  const targetWindow =
    FEEDER_SLOTS.find((w) => w.start === body.requested_start) ??
    FEEDER_SLOTS.find((w) => w.start === '16:30')!

  const requesterSlot = runtime.slots.find((s) => s.plot_id === requester.id)

  if (body.action === 'cancel') {
    if (requesterSlot) {
      requesterSlot.status = 'CANCELLED'
      requesterSlot.note_en = 'Slot cancelled by farmer request.'
      requesterSlot.note_hi = 'किसान के अनुरोध पर यह बोरवेल बारी रद्द की गई।'
      runtime.traceByMode[mode] = [
        {
          step: 1,
          tool: 'cancel_borewell_slot',
          summary_en: `Cancelled ${requester.id} slot (${requesterSlot.start}–${requesterSlot.end} on ${requesterSlot.pump_id}).`,
          summary_hi: `${requester.farmer_name_hi} की ${requesterSlot.start}–${requesterSlot.end} की बारी रद्द कर दी गई।`,
          duration_ms: 68,
        },
      ]
    }
    return getMockVillageState(clusterId, mode, requester.id)
  }

  const freePump = findFreePumpAtTime(
    runtime.slots,
    targetWindow.start,
    requester.id,
  )

  if (freePump) {
    if (requesterSlot) {
      requesterSlot.pump_id = freePump
      requesterSlot.start = targetWindow.start
      requesterSlot.end = targetWindow.end
      requesterSlot.status = 'CONFIRMED'
      requesterSlot.note_en = `Confirmed in open ${targetWindow.start}–${targetWindow.end} window on ${requesterSlot.pump_id}.`
      requesterSlot.note_hi = `${targetWindow.start}–${targetWindow.end} की खाली बारी में पंप तय हुआ।`
    } else {
      runtime.slots.push({
        slot_id: `slot-${requester.id}`,
        plot_id: requester.id,
        pump_id: freePump,
        start: targetWindow.start,
        end: targetWindow.end,
        duration_min: 45,
        status: 'CONFIRMED',
        note_en: `Assigned to open ${targetWindow.start}–${targetWindow.end} feeder slot.`,
        note_hi: `खाली समय ${targetWindow.start}–${targetWindow.end} में बारी मिली।`,
      })
    }

    runtime.traceByMode[mode] = [
      {
        step: 1,
        tool: 'check_feeder_capacity',
        summary_en: `Found free capacity on ${freePump} at ${targetWindow.start}–${targetWindow.end}; no displacement needed.`,
        summary_hi: `${targetWindow.start}–${targetWindow.end} में खाली पंप मिला — किसी की बारी बदलनी नहीं पड़ी।`,
        duration_ms: 96,
      },
    ]

    return getMockVillageState(clusterId, mode, requester.id)
  }

  // Both pumps at targetWindow are busy -> compare priority scores
  const competingSlots = runtime.slots.filter(
    (s) =>
      s.status !== 'CANCELLED' &&
      s.start === targetWindow.start &&
      s.plot_id !== requester.id,
  )

  const sortedByLowestPriority = [...competingSlots].sort((a, b) => {
    const scoreA = plotById.get(a.plot_id)?.priority_score ?? 0
    const scoreB = plotById.get(b.plot_id)?.priority_score ?? 0
    return scoreA - scoreB
  })

  const lowestHolderSlot = sortedByLowestPriority[0]
  const lowestHolderPlot = lowestHolderSlot
    ? plotById.get(lowestHolderSlot.plot_id)
    : undefined

  if (
    lowestHolderSlot &&
    lowestHolderPlot &&
    requester.priority_score > lowestHolderPlot.priority_score
  ) {
    const takenPump = lowestHolderSlot.pump_id
    const altWindow = findBestAlternativeSlot(
      runtime.slots,
      targetWindow.start,
      lowestHolderPlot.id,
    )

    if (altWindow) {
      lowestHolderSlot.pump_id = altWindow.pump_id
      lowestHolderSlot.start = altWindow.start
      lowestHolderSlot.end = altWindow.end
      lowestHolderSlot.status = 'SHIFTED'
      lowestHolderSlot.note_en = `Shifted to ${altWindow.start}–${altWindow.end} (${altWindow.pump_id}) so higher-risk ${requester.crop_label_en} (${requester.id}) could take ${targetWindow.start}.`
      lowestHolderSlot.note_hi = `अधिक पाला खतरे वाले ${requester.farmer_name_hi} (${requester.crop_label_hi}) को ${targetWindow.start} बारी देने हेतु ${altWindow.start}–${altWindow.end} पर शिफ्ट किया गया।`
    } else {
      lowestHolderSlot.status = 'CANCELLED'
      lowestHolderSlot.note_en = `Deferred for higher frost-priority ${requester.id}.`
      lowestHolderSlot.note_hi = `अधिक पाला खतरे वाले खेत को प्राथमिकता देने हेतु बारी रोकी गई।`
    }

    if (requesterSlot) {
      requesterSlot.pump_id = takenPump
      requesterSlot.start = targetWindow.start
      requesterSlot.end = targetWindow.end
      requesterSlot.status = 'CONFIRMED'
      requesterSlot.note_en = `Promoted to ${targetWindow.start}–${targetWindow.end} on ${takenPump} (priority ${requester.priority_score} > ${lowestHolderPlot.priority_score}).`
      requesterSlot.note_hi = `पाला जोखिम (अंक ${requester.priority_score} > ${lowestHolderPlot.priority_score}) के आधार पर ${targetWindow.start}–${targetWindow.end} की बारी पक्की।`
    } else {
      runtime.slots.push({
        slot_id: `slot-${requester.id}`,
        plot_id: requester.id,
        pump_id: takenPump,
        start: targetWindow.start,
        end: targetWindow.end,
        duration_min: 45,
        status: 'CONFIRMED',
        note_en: `Promoted to ${targetWindow.start}–${targetWindow.end} on ${takenPump} (priority ${requester.priority_score} > ${lowestHolderPlot.priority_score}).`,
        note_hi: `पाला जोखिम (अंक ${requester.priority_score} > ${lowestHolderPlot.priority_score}) के आधार पर ${targetWindow.start}–${targetWindow.end} की बारी पक्की।`,
      })
    }

    runtime.traceByMode[mode] = [
      {
        step: 1,
        tool: 'inspect_feeder_collision',
        summary_en: `Detected 2-pump limit at ${targetWindow.start}–${targetWindow.end}: pump-1 (${competingSlots[0]?.plot_id ?? 'plot-4'}) and pump-2 (${lowestHolderPlot.id}).`,
        summary_hi: `${targetWindow.start}–${targetWindow.end} पर दोनों पंप व्यस्त मिले — एक साथ अधिकतम 2 पंप की सीमा।`,
        duration_ms: 134,
      },
      {
        step: 2,
        tool: 'score_frost_priority',
        summary_en: `Compared ${requester.id} (${requester.crop}, min ${requester.min_canopy_c}°C, score ${requester.priority_score}) vs ${lowestHolderPlot.id} (${lowestHolderPlot.crop}, min ${lowestHolderPlot.min_canopy_c}°C, score ${lowestHolderPlot.priority_score}).`,
        summary_hi: `${requester.farmer_name_hi} (${requester.crop_label_hi}, अंक ${requester.priority_score}) बनाम ${lowestHolderPlot.farmer_name_hi} (${lowestHolderPlot.crop_label_hi}, अंक ${lowestHolderPlot.priority_score}) की तुलना की।`,
        duration_ms: 188,
      },
      {
        step: 3,
        tool: 'reallocate_borewell_slots',
        summary_en: `Displaced ${lowestHolderPlot.id} to ${altWindow ? `${altWindow.start}–${altWindow.end} (${altWindow.pump_id}, SHIFTED)` : 'standby'}; promoted ${requester.id} to ${targetWindow.start}–${targetWindow.end} (${takenPump}, CONFIRMED).`,
        summary_hi: `${lowestHolderPlot.farmer_name_hi} (${lowestHolderPlot.crop_label_hi}) को ${altWindow ? `${altWindow.start}–${altWindow.end}` : 'प्रतीक्षा'} पर शिफ्ट कर ${requester.farmer_name_hi} को ${targetWindow.start} की गरम बारी दी।`,
        duration_ms: 162,
      },
      {
        step: 4,
        tool: 'dispatch_bilingual_update',
        summary_en: `Updated village queue & prepared Hindi/English farmer voice notification.`,
        summary_hi: `पूरे गांव की बोरवेल सूची अपडेट की और हिन्दी व अंग्रेज़ी में सूचना तैयार की।`,
        duration_ms: 115,
      },
    ]
  } else {
    // Requester does not outrank existing holders -> assign nearest open slot
    const fallbackWindow = findBestAlternativeSlot(
      runtime.slots,
      targetWindow.start,
      requester.id,
    )
    if (requesterSlot && fallbackWindow) {
      requesterSlot.pump_id = fallbackWindow.pump_id
      requesterSlot.start = fallbackWindow.start
      requesterSlot.end = fallbackWindow.end
      requesterSlot.status = 'SHIFTED'
      requesterSlot.note_en = `Assigned nearest open slot ${fallbackWindow.start}–${fallbackWindow.end}; ${targetWindow.start} reserved for higher-risk crops.`
      requesterSlot.note_hi = `${targetWindow.start} अधिक खतरे वाली फसलों के लिए सुरक्षित है, अतः नजदीकी ${fallbackWindow.start}–${fallbackWindow.end} बारी दी गई।`
    }
    runtime.traceByMode[mode] = [
      {
        step: 1,
        tool: 'score_frost_priority',
        summary_en: `Preserved ${targetWindow.start} slots for higher frost-risk plots; allocated ${fallbackWindow?.start ?? 'existing'} turn to ${requester.id}.`,
        summary_hi: `${targetWindow.start} पर अधिक पाला खतरे वाले खेतों की बारी बरकरार रखी।`,
        duration_ms: 142,
      },
    ]
  }

  return getMockVillageState(clusterId, mode, requester.id)
}

function readEvidenceFromStorage(): EvidenceRecord[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return []
    const raw = window.localStorage.getItem(EVIDENCE_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as EvidenceRecord[]) : []
  } catch {
    return []
  }
}

function writeEvidenceToStorage(records: EvidenceRecord[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Graceful no-op when browser storage quota is exceeded by large images
  }
}

function getAllEvidenceForCluster(clusterId: string): EvidenceRecord[] {
  const fromMemory = memoryEvidenceStore.get(clusterId) ?? []
  const fromStorage = readEvidenceFromStorage().filter(
    (r) => r.cluster_id === clusterId,
  )

  const mergedMap = new Map<string, EvidenceRecord>()
  for (const item of fromStorage) mergedMap.set(item.evidence_id, item)
  for (const item of fromMemory) mergedMap.set(item.evidence_id, item)

  return Array.from(mergedMap.values()).sort((a, b) =>
    b.captured_at.localeCompare(a.captured_at),
  )
}

export function saveMockDamageEvidence(
  body: EvidenceRequestBody,
): EvidenceResponse {
  const seed = BHARATPUR_PLOT_SEEDS.find((p) => p.id === body.plot_id)
  const capturedAt = body.captured_at || new Date().toISOString()
  const parsedCapturedMs = new Date(capturedAt).getTime()
  const baseTimeMs = Number.isNaN(parsedCapturedMs) ? Date.now() : parsedCapturedMs
  const deadlineMs = baseTimeMs + 72 * 60 * 60 * 1000
  const recordedCanopy = seed ? Math.min(...seed.frost_hourly_c) : -0.7
  const recordedStation = 4.0

  const record: EvidenceRecord = {
    evidence_id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cluster_id: body.cluster_id,
    plot_id: body.plot_id,
    lat: body.lat ?? seed?.lat ?? 27.2144,
    lon: body.lon ?? seed?.lon ?? 77.5028,
    captured_at: capturedAt,
    notes: body.notes.trim() || 'पाले से पत्ती व फली झुलसने का प्रमाण',
    photo_url: body.image_base64,
    pmfby_deadline_iso: new Date(deadlineMs).toISOString(),
    recorded_canopy_c: recordedCanopy,
    recorded_station_c: recordedStation,
    storage: 'local_mock',
  }

  const existingMemory = memoryEvidenceStore.get(body.cluster_id) ?? []
  memoryEvidenceStore.set(body.cluster_id, [record, ...existingMemory])

  const allStorage = readEvidenceFromStorage()
  writeEvidenceToStorage([record, ...allStorage])

  return {
    evidence_id: record.evidence_id,
    photo_url: record.photo_url,
    pmfby_deadline_iso: record.pmfby_deadline_iso,
    recorded_canopy_c: record.recorded_canopy_c,
    recorded_station_c: record.recorded_station_c,
    saved: true,
  }
}

export function listMockDamageEvidence(
  clusterId: string,
): EvidenceListResponse {
  return {
    items: getAllEvidenceForCluster(clusterId),
  }
}
