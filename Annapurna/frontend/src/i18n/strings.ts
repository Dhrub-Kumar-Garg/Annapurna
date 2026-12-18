import type { AppMode, Lang, RiskLevel, SlotStatus } from '../types/api'

export interface UiStrings {
  brand: {
    title: string
    subtitle: string
    clusterFallback: string
    selectedPlot: string
  }
  tabs: {
    home: string
    homeSub: string
    tonight: string
    tonightSub: string
    water: string
    waterSub: string
    damage: string
    damageSub: string
    community: string
    communitySub: string
    radar: string
    map: string
    borewell: string
    advisory: string
    claim: string
  }
  topBar: {
    simulateFrostBtn: string
    morningAfterBtn: string
    coordinatorView: string
    farmerView: string
    splitView: string
    splitBadge: string
    offlineBadge: string
  }
  modes: Record<AppMode, { label: string; short: string; hint: string }>
  risk: Record<RiskLevel, { label: string; short: string; badge: string }>
  slotStatus: Record<SlotStatus, string>
  banners: {
    hiddenFrostTitle: string
    hiddenFrostBody: string
    safeNightTitle: string
    safeNightBody: string
    postFrostTitle: string
    postFrostBody: string
    offlineTitle: string
    offlineBody: string
  }
  controls: {
    languageToggle: string
    listenAudio: string
    stopAudio: string
    audioLoading: string
    simulateConflict: string
    conflictRunning: string
    resetDemo: string
    refresh: string
    selectPlot: string
    viewOnMap: string
    downloadPdf: string
    uploadPhoto: string
    submitEvidence: string
  }
  radar: {
    phoneAppLabel: string
    fieldCanopyLabel: string
    inversionGapLabel: string
    windLabel: string
    cloudLabel: string
    dewPointLabel: string
    soilTempLabel: string
    moistureLabel: string
    curveTitle: string
    curveSubtitle: string
    frostThresholdLabel: string
    nadirLabel: string
  }
  map: {
    title: string
    subtitle: string
    legendTitle: string
    legendRed: string
    legendAmber: string
    legendGreen: string
    basinLabel: string
    ridgeLabel: string
    elevationLabel: string
    tpiLabel: string
    moistureLabel: string
    sensitivityLabel: string
    assignedPumpLabel: string
    noSlotLabel: string
    tooltipTapHint: string
  }
  borewell: {
    title: string
    subtitle: string
    feederWindowLabel: string
    pump1Label: string
    pump2Label: string
    maxConcurrentLabel: string
    priorityLabel: string
    conflictSuccessNote: string
    traceTitle: string
    traceSubtitle: string
    durationUnit: string
    emptySlot: string
  }
  tonight: {
    beforeAppTitle: string
    beforeAppRisk: string
    afterPalaTitle: string
    basinLow: string
    basinMid: string
    basinHigh: string
    voiceBtn: string
    voiceStopBtn: string
    voiceSourcePolly: string
    voiceSourceBrowser: string
    reservedSlotTitle: string
    viewWaterSlotBtn: string
    noSlotAssigned: string
    doBadge: string
    dontBadge: string
    faoTag: string
    sprayNoteTitle: string
  }
  waterTab: {
    arcTitle: string
    arcSubtitle: string
    sunsetLabel: string
    duskZoneLabel: string
    noActiveTurn: string
    ticketDuration: string
    speakSlotBtn: string
    confirmSlotBtn: string
    confirmedToast: string
    request430Btn: string
    already430Note: string
    releaseSlotBtn: string
    resetQueueBtn: string
    queueTitle: string
    queueSubtitle: string
    whyHerePrefix: string
  }
  villageMap: {
    title: string
    subtitle: string
    lowBasinZone: string
    upperRidgeZone: string
    pumpHouseLabel: string
    standardAppRef: string
    bandSafe: string
    bandCool: string
    bandWarn: string
    bandFrost: string
    playLabel: string
    pauseLabel: string
    markerStart: string
    markerSunset: string
    markerMidnight: string
    markerPeakFrost: string
    markerMorning: string
  }
  borewellTimeline: {
    title: string
    feederBadge: string
    conflictBtn: string
    conflictRunningBtn: string
    resetBtn: string
    pump1: string
    pump2: string
    sunsetTag: string
    shiftedTag: string
    confirmedTag: string
    priorityPrefix: string
    inspectHint: string
    conflictCalloutTitle: string
  }
  agentTrace: {
    header: string
    liveBadge: string
    runningLabel: string
    totalLabel: string
  }
  telemetry: {
    title: string
    weatherGridTitle: string
    demTitle: string
    depressionLabel: string
    ridgeLabel: string
    formulaFootnote: string
    coordsLabel: string
    elevationLabel: string
    tpiLabel: string
    soilMoistureLabel: string
    sensitivityLabel: string
    priorityLabel: string
  }
  desktopShell: {
    phoneCaption: string
    magnifierHint: string
    magnifierTitle: string
    magnificationLabel: string
    magnifierResetHint: string
    judgePlotsTitle: string
    judgePlotsHint: string
    backToMapBtn: string
    damageWorkspaceTitle: string
    damageWorkspaceDesc: string
    printPacketBtn: string
  }
  damageTab: {
    pruneTitle: string
    pruneDaysSuffix: string
    pruneReason: string
    listenClaimBtn: string
    scoutingTitle: string
    scoutingSubtitle: string
    claimShieldTitle: string
    hoursRemainingSuffix: string
    callPrimaryBtn: string
    secondaryHelplineLabel: string
    captureSectionTitle: string
    captureLead: string
    captureStep1: string
    captureStep2: string
    captureStep3: string
    captureTargetLabel: string
    capturePhotoBtn: string
    retakePhotoBtn: string
    gpsCapturing: string
    gpsFallbackTag: string
    gpsLiveTag: string
    noteLabel: string
    notePlaceholder: string
    saveEvidenceBtn: string
    savingEvidenceBtn: string
    evidenceSavedSuccess: string
    exportPdfBtn: string
    galleryTitle: string
    noPhotosYet: string
    canopyTempTag: string
    deadlineTag: string
  }
  pwa: {
    offlineStrip: string
    installBtn: string
    installHint: string
    offlineDownloaded: string
    expandSidebar: string
    collapseSidebar: string
    updateReadyBtn: string
    dismissLabel: string
    liveAwsBadge: string
    localMockBadge: string
    strandsLoading: string
  }
  advisory: {
    title: string
    doTitle: string
    dontTitle: string
    sprayTitle: string
    scoutingTitle: string
    scoutingEmpty: string
  }
  pmfby: {
    title: string
    subtitle: string
    hoursRemainingLabel: string
    pruneLockLabel: string
    pruneLockWarning: string
    helplinePrimaryLabel: string
    helplineSecondaryLabel: string
    perilNoticeTitle: string
    formTitle: string
    farmerNameLabel: string
    khasraLabel: string
    khasraPlaceholder: string
    cropLabel: string
    captionLabel: string
    captionPlaceholder: string
    photoLabel: string
    photoHint: string
    savedEvidenceTitle: string
    noEvidenceYet: string
    printHeader: string
    printSubheader: string
    timestampLabel: string
    gpsLabel: string
  }
  offline: {
    onlineBadge: string
    offlineBadge: string
    lastSavedPrefix: string
    cachedBadge: string
    localEvidenceNote: string
  }
  community: {
    title: string
    subtitle: string
    broadcastTag: string
    postingAsLabel: string
    mobileLabel: string
    mobilePlaceholder: string
    messageLabel: string
    messagePlaceholder: string
    postBtn: string
    mobileRequired: string
    messageRequired: string
    roleCoordinator: string
    roleFarmer: string
    feedTitle: string
  }
}

export const STRINGS: Record<Lang, UiStrings> = {
  hi: {
    brand: {
      title: 'अन्नपूर्णा (Annapurna)',
      subtitle: 'खेत के गड्ढे व साझा बोरवेल पाला बचाव प्रणाली',
      clusterFallback: 'कुम्हेर क्लस्टर, भरतपुर',
      selectedPlot: 'चुना गया खेत',
    },
    tabs: {
      home: 'होम',
      homeSub: 'नक्शा व बोरवेल',
      tonight: 'आज रात',
      tonightSub: 'Tonight',
      water: 'सिंचाई स्लॉट',
      waterSub: 'Water Slot',
      damage: 'नुकसान व PMFBY',
      damageSub: 'Damage',
      community: 'समुदाय',
      communitySub: 'Community',
      radar: 'पाला रडार',
      map: 'खेत नक्शा',
      borewell: 'बोरवेल बारी',
      advisory: 'सलाह',
      claim: 'बीमा दावा',
    },
    topBar: {
      simulateFrostBtn: 'पाला सिमुलेट करें',
      morningAfterBtn: 'पाले के बाद',
      coordinatorView: 'Coordinator',
      farmerView: 'Farmer Phone',
      splitView: 'Split Demo',
      splitBadge: 'Judge View',
      offlineBadge: 'ऑफ़लाइन — पिछला पूर्वानुमान सुरक्षित',
    },
    modes: {
      live: {
        label: 'आज का लाइव मौसम',
        short: 'लाइव',
        hint: 'आज रात सामान्य सर्दी — सभी खेत सुरक्षित',
      },
      simulate_frost: {
        label: 'पाला अभ्यास (डेमो)',
        short: 'पाला खतरा',
        hint: 'साफ आसमान व 4°C मौसम ऐप पर भी गड्ढे वाले खेत में पाला',
      },
      post_frost: {
        label: 'पाला के बाद (72 घंटे)',
        short: 'नुकसान / बीमा',
        hint: 'पाला गिरने के बाद फसल जाँच व PMFBY दावा सहायता',
      },
    },
    risk: {
      RED: {
        label: 'गंभीर पाला खतरा',
        short: 'गंभीर खतरा',
        badge: 'तुरंत सिंचाई जरूरी',
      },
      AMBER: {
        label: 'मध्यम पाला खतरा',
        short: 'सतर्क रहें',
        badge: 'निगरानी रखें',
      },
      GREEN: {
        label: 'खेत सुरक्षित',
        short: 'सुरक्षित',
        badge: 'कम खतरा',
      },
    },
    slotStatus: {
      CONFIRMED: 'बारी पक्की',
      SHIFTED: 'समय बदला',
      CANCELLED: 'रद्द',
    },
    banners: {
      hiddenFrostTitle: 'सावधान: मौसम ऐप से 4.7°C ज़्यादा ठंड निचले खेत में!',
      hiddenFrostBody:
        'फोन का मौसम ऐप 4.0°C दिखा रहा है, लेकिन साफ आसमान और शांत हवा के कारण निचली सरसों व आलू की पत्तियों पर पारा -0.7°C तक गिर रहा है।',
      safeNightTitle: 'आज रात पाला पड़ने का खतरा नहीं है',
      safeNightBody:
        'निचले खेतों में भी पत्तियों का तापमान 4°C से ऊपर है। नियमित सिंचाई और फसल निगरानी जारी रखें।',
      postFrostTitle: 'पाला बीत चुका है — पहले नुकसान दर्ज करें, फसल न काटें!',
      postFrostBody:
        '7 दिन तक जली हुई टहनियां न काटें और 72 घंटे के भीतर 14447 या नीचे दिए फॉर्म से फोटो सहित PMFBY सूचना भेजें।',
      offlineTitle: 'इंटरनेट बंद है — पिछला सेव किया डेटा दिख रहा है',
      offlineBody:
        'नेटवर्क न होने पर भी आपका आखिरी सेव डेटा और फोटो यहीं सुरक्षित हैं। नेटवर्क आते ही भेजें।',
    },
    controls: {
      languageToggle: 'English',
      listenAudio: 'आवाज़ में सुनें',
      stopAudio: 'रोकें',
      audioLoading: 'आवाज़ तैयार हो रही है...',
      simulateConflict: 'शाम 4:30 की टकराहट जांचें',
      conflictRunning: 'AI बारी तय कर रहा है...',
      resetDemo: 'डेमो रीसेट करें',
      refresh: 'ताज़ा करें',
      selectPlot: 'खेत चुनें',
      viewOnMap: 'नक्शे पर देखें',
      downloadPdf: 'PMFBY दावा PDF प्रिंट / सेव करें',
      uploadPhoto: 'फसल नुकसान की फोटो चुनें',
      submitEvidence: 'फोटो सबूत सेव करें',
    },
    radar: {
      phoneAppLabel: 'फोन मौसम ऐप (2m हवा)',
      fieldCanopyLabel: 'खेत की पत्ती पर असली ठंड',
      inversionGapLabel: 'गड्ढे का ठंडा अंतर',
      windLabel: 'हवा की रफ्तार',
      cloudLabel: 'निचले बादल',
      dewPointLabel: 'ओस बिंदु',
      soilTempLabel: 'मिट्टी का तापमान',
      moistureLabel: 'मिट्टी की नमी',
      curveTitle: '18 घंटे का पत्ती तापमान अनुमान (दोपहर 2 बजे – सुबह 7 बजे)',
      curveSubtitle: 'हल्की सिंचाई से मिट्टी की गर्मी बाहर आकर पत्तियों को पाले से बचाती है',
      frostThresholdLabel: 'पाला सीमा (0°C)',
      nadirLabel: 'सुबह सबसे कम तापमान',
    },
    map: {
      title: 'भरतपुर क्लस्टर खेत व ढलान नक्शा',
      subtitle: 'ठंडी हवा ढलान से बहकर बीच के निचले गड्ढों में जमा होती है',
      legendTitle: 'खतरे का रंग',
      legendRed: 'गंभीर (≤ 0.5°C)',
      legendAmber: 'मध्यम (0.6 – 2.0°C)',
      legendGreen: 'सुरक्षित (> 2.0°C)',
      basinLabel: 'निचला गड्ढा (ठंडी हवा का कुंड)',
      ridgeLabel: 'ऊंची टीला / मेड़ भूमि',
      elevationLabel: 'ऊंचाई',
      tpiLabel: 'ढलान अंतर (TPI)',
      moistureLabel: 'मिट्टी नमी',
      sensitivityLabel: 'फसल संवेदनशीलता',
      assignedPumpLabel: 'मिली बोरवेल बारी',
      noSlotLabel: 'अभी कोई बारी नहीं',
      tooltipTapHint: 'पूरी सलाह देखने के लिए किसी भी खेत पर टैप करें',
    },
    borewell: {
      title: 'साझा बोरवेल व 3-फेज़ बिजली बारी',
      subtitle: 'एक साथ अधिकतम 2 पंप चल सकते हैं — सबसे ज़्यादा पाले वाले खेत को पहली प्राथमिकता',
      feederWindowLabel: '3-फेज़ बिजली समय',
      pump1Label: 'बोरवेल पंप 1',
      pump2Label: 'बोरवेल पंप 2',
      maxConcurrentLabel: 'अधिकतम 2 पंप एक साथ',
      priorityLabel: 'प्राथमिकता अंक',
      conflictSuccessNote:
        'हरीश (आलू, पाला खतरा) को 16:30 की गरम बारी मिली; देवेंद्र (गेहूँ, सुरक्षित) को 15:00 पर शिफ्ट किया गया।',
      traceTitle: 'AI निर्णय चरण (बोरवेल समन्वय)',
      traceSubtitle: 'खेत की गहराई, फसल नाजुकता और तापमान देखकर निष्पक्ष फैसला',
      durationUnit: 'मिसे',
      emptySlot: 'खाली स्लॉट',
    },
    tonight: {
      beforeAppTitle: 'सामान्य मौसम ऐप',
      beforeAppRisk: 'कम जोखिम / Low Risk',
      afterPalaTitle: 'Annapurna (ज़मीनी पाला)',
      basinLow: 'निचला खेत',
      basinMid: 'मध्यम ढलान',
      basinHigh: 'ऊपरी टीला',
      voiceBtn: 'सलाह सुनें',
      voiceStopBtn: 'आवाज़ रोकें',
      voiceSourcePolly: 'Polly Neural',
      voiceSourceBrowser: 'Offline Voice',
      reservedSlotTitle: 'आपकी पक्की बोरवेल सिंचाई बारी',
      viewWaterSlotBtn: 'सिंचाई समय देखें',
      noSlotAssigned: 'अभी कोई बारी तय नहीं — स्लॉट देखें',
      doBadge: 'करें (DO)',
      dontBadge: 'न करें (DON’T)',
      faoTag: 'FAO सलाह',
      sprayNoteTitle: 'कृषि मौसम छिड़काव सलाह',
    },
    waterTab: {
      arcTitle: 'सूरज ढलने से पहले सिंचाई समय-चक्र',
      arcSubtitle: '3-फेज़ बिजली (2:00 – 6:00 PM) • पत्तियां सूखने के लिए सूर्यास्त से पहले सिंचाई पूरी करें',
      sunsetLabel: 'सूर्यास्त 5:35 PM',
      duskZoneLabel: 'गोधूलि / ठंड शुरू',
      noActiveTurn: 'आज कोई सक्रिय बारी नहीं',
      ticketDuration: '45 मिनट • हल्की सिंचाई',
      speakSlotBtn: 'समय सुनें',
      confirmSlotBtn: 'मेरा स्लॉट पक्का है',
      confirmedToast: 'आपकी सिंचाई बारी पक्की दर्ज हो गई है — पंप पर समय से पहुंचें।',
      request430Btn: 'समय बदलें / 4:30 PM मांगें',
      already430Note: '4:30 PM की बारी पहले से आपके पास है',
      releaseSlotBtn: 'आज स्लॉट छोड़ें (पड़ोसी को दें)',
      resetQueueBtn: 'बारी सूची रीसेट करें',
      queueTitle: 'गांव की बोरवेल बारी (पड़ोसी सूची)',
      queueSubtitle: 'निचले पाला गड्ढे वाले आलू व सरसों को शाम की प्राथमिकता, ऊंचे गेहूँ को दोपहर की बारी',
      whyHerePrefix: 'खेत स्थिति:',
    },
    villageMap: {
      title: 'गाँव की ज़मीनी ढलान व पाला फैलाव मानचित्र',
      subtitle: 'समय स्लाइडर चलाएं — देखें ठंडी हवा पहले निचले गड्ढे में कैसे भरती है',
      lowBasinZone: 'निचला पाला-बेसिन • Low Basin',
      upperRidgeZone: 'ऊँची ढलान • Upper Ridge',
      pumpHouseLabel: 'बोरवेल • 2 पंप',
      standardAppRef: 'मौसम ऐप:',
      bandSafe: '> 5°C सुरक्षित',
      bandCool: '2–5°C ठंडा',
      bandWarn: '0.5–2°C सतर्क',
      bandFrost: '≤ 0.5°C पाला',
      playLabel: 'चलाएं',
      pauseLabel: 'रोकें',
      markerStart: 'शाम शुरुआत',
      markerSunset: 'सूर्यास्त 5:35 PM',
      markerMidnight: 'मध्यरात्रि 12 AM',
      markerPeakFrost: 'चरम पाला 4–5 AM',
      markerMorning: 'सुबह धूप',
    },
    borewellTimeline: {
      title: 'साझा बोरवेल समय-सारणी (2 PM – 6 PM)',
      feederBadge: '3-फेज़ फीडर • 2 पंप',
      conflictBtn: '4:30 PM टकराव सिमुलेट करें',
      conflictRunningBtn: 'टकराव सुलझ रहा है...',
      resetBtn: 'रीसेट',
      pump1: 'पंप 1',
      pump2: 'पंप 2',
      sunsetTag: 'सूर्यास्त 17:35',
      shiftedTag: 'बदला गया',
      confirmedTag: 'पक्का',
      priorityPrefix: 'प्राथमिकता अंक:',
      inspectHint: 'किसी भी स्लॉट पर क्लिक करके खेत चुनें और कारण देखें',
      conflictCalloutTitle: 'टकराव समाधान निर्णय',
    },
    agentTrace: {
      header: 'AWS Strands Agents • Amazon Bedrock (Nova Lite)',
      liveBadge: 'लाइव एजेंट पाइपलाइन',
      runningLabel: 'चल रहा है...',
      totalLabel: 'कुल समय',
    },
    telemetry: {
      title: 'लाइव मौसम व 90m Copernicus TPI टेलीमेट्री',
      weatherGridTitle: 'Open-Meteo मौसम पैरामीटर',
      demTitle: 'चुने हुए खेत का Copernicus DEM GLO-90 विवरण',
      depressionLabel: 'निचला गड्ढा (-3m)',
      ridgeLabel: 'ऊँचा टीला (+3m)',
      formulaFootnote:
        'भौतिकी सूत्र: T_canopy एक भू-ढलान समायोजित विकिरण पाला जोखिम सूचकांक है जो IMD व साफ-शांत रात के कृषि-मौसम मानकों पर कैलिब्रेट किया गया है।',
      coordsLabel: 'निर्देशांक (Lat, Lon)',
      elevationLabel: 'ऊँचाई (elevation_m)',
      tpiLabel: 'ढलान सूचकांक (tpi_m)',
      soilMoistureLabel: 'मिट्टी नमी (soil_moisture)',
      sensitivityLabel: 'फसल संवेदनशीलता (sensitivity_weight)',
      priorityLabel: 'प्राथमिकता अंक (priority_score)',
    },
    desktopShell: {
      phoneCaption: 'Farmer View (360px Android PWA)',
      magnifierHint: 'घुमाएँ और बड़ा देखें',
      magnifierTitle: 'स्क्रीन आवर्धक',
      magnificationLabel: 'आवर्धन स्तर',
      magnifierResetHint: 'वापस रखने के लिए क्लिक करें',
      judgePlotsTitle: 'जज त्वरित खेत चयन',
      judgePlotsHint: 'फोन स्क्रीन में तुरंत पाला व बोरवेल स्थिति बदलने के लिए कोई भी खेत चुनें',
      backToMapBtn: 'मानचित्र और बोरवेल कतार पर लौटें',
      damageWorkspaceTitle: 'PMFBY फसल नुकसान और दावा कार्यक्षेत्र',
      damageWorkspaceDesc: '72-घंटे PMFBY जियो-टैग फोटो प्रमाण, 7-दिन प्रूनिंग रोक और प्रिंट करने योग्य A4 पैकेट।',
      printPacketBtn: 'PMFBY PDF प्रिंट / सेव करें',
    },
    damageTab: {
      pruneTitle: '7-दिन कटाई रोक (प्रूनिंग लॉक)',
      pruneDaysSuffix: 'दिन शेष — अभी कटाई-छंटाई न करें',
      pruneReason: 'पाले से झुलसी बाहरी पत्तियां निचले तनों को दूसरी ठंडी रात से बचाती हैं, इसलिए अभी कटाई न करें।',
      listenClaimBtn: 'बीमा नियम सुनें',
      scoutingTitle: 'पाला के बाद कीट व रोग जाँच सूची',
      scoutingSubtitle: 'अगले 5 दिन रोज़ सुबह निचली पत्तियों और कलियों की जाँच करें',
      claimShieldTitle: '72-घंटे PMFBY बीमा सुरक्षा व नियम',
      hoursRemainingSuffix: 'घंटे शेष',
      callPrimaryBtn: '14447 — PMFBY हेल्पलाइन कॉल करें',
      secondaryHelplineLabel: 'वैकल्पिक टोल-फ्री हेल्पलाइन:',
      captureSectionTitle: '72-घंटे PMFBY जियो-टैग फोटो प्रमाण',
      captureLead: 'फसल बीमा सर्वेक्षक को पाले से झुलसी फसल का समय, GPS और तापमान प्रमाण दिखाने के लिए फोटो जोड़ें।',
      captureStep1: '1. झुलसी पत्तियों/फलियों की साफ फोटो खींचें',
      captureStep2: '2. खेत का GPS व पत्ती तापमान अपने आप जुड़ेगा',
      captureStep3: '3. क्लाउड में सेव कर PMFBY PDF में लगाएं',
      captureTargetLabel: 'प्रविष्टि हेतु चुना गया खेत',
      capturePhotoBtn: 'कैमरा / फोटो चुनें (नुकसान खींचें)',
      retakePhotoBtn: 'दूसरी फोटो बदलें',
      gpsCapturing: 'GPS लोकेशन ली जा रही है...',
      gpsFallbackTag: 'खेत GPS (भरतपुर बैकअप)',
      gpsLiveTag: 'लाइव डिवाइस GPS',
      noteLabel: 'संक्षिप्त नुकसान विवरण (वैकल्पिक)',
      notePlaceholder: 'जैसे: निचले गड्ढे में सरसों की फलियां और पत्तियां काली पड़ीं',
      saveEvidenceBtn: 'प्रमाण सुरक्षित करें',
      savingEvidenceBtn: 'सेव हो रहा है...',
      evidenceSavedSuccess: 'जियो-टैग फोटो प्रमाण सुरक्षित सेव हो गया है!',
      exportPdfBtn: 'PMFBY PDF डाउनलोड / प्रिंट करें',
      galleryTitle: 'सुरक्षित फोटो प्रमाण गैलरी',
      noPhotosYet: 'अभी कोई फोटो सेव नहीं की गई है। ऊपर से फोटो खींचकर जोड़ें।',
      canopyTempTag: 'पत्ती तापमान:',
      deadlineTag: 'PMFBY अंतिम समय:',
    },
    pwa: {
      offlineStrip: 'ऑफ़लाइन मोड — पिछला पाला पूर्वानुमान सुरक्षित है',
      installBtn: 'होम स्क्रीन पर जोड़ें',
      installHint: 'ऑफ़लाइन अलर्ट के लिए Annapurna को होम स्क्रीन पर जोड़ें',
      offlineDownloaded: 'ऑफ़लाइन अलर्ट फ़ाइल डाउनलोड हो गई!',
      expandSidebar: 'मेनू खोलें',
      collapseSidebar: 'मेनू समेटें',
      updateReadyBtn: 'नया अपडेट तैयार — ताज़ा करें',
      dismissLabel: 'बंद करें',
      liveAwsBadge: 'Live AWS (ap-south-1)',
      localMockBadge: 'Local Mock',
      strandsLoading: 'AWS Strands Agent विश्लेषण कर रहा है...',
    },
    advisory: {
      title: 'आपकी फसल के लिए आज की सलाह',
      doTitle: 'ये ज़रूर करें',
      dontTitle: 'ये गलती न करें',
      sprayTitle: 'हल्का छिड़काव और सल्फर सलाह',
      scoutingTitle: 'पाला के बाद कीट व रोग निगरानी',
      scoutingEmpty: 'पाला बीतने के बाद ही फसल रोग की चेतावनी यहां दिखेगी।',
    },
    pmfby: {
      title: 'PMFBY फसल बीमा व पाला नुकसान पैकेट',
      subtitle: '72 घंटे की समय-सीमा के अंदर जियो-टैग फोटो और खसरा विवरण तैयार करें',
      hoursRemainingLabel: 'बीमा सूचना के बचे घंटे',
      pruneLockLabel: 'कटाई रोक (प्रूनिंग लॉक)',
      pruneLockWarning:
        '7 दिन तक पाले से झुलसी फसल की कटाई या जुताई न करें — अगली ठंडी रात में निचले तने के बचाव व सर्वे के लिए फसल खड़ी रहना जरूरी है।',
      helplinePrimaryLabel: 'PMFBY कृषि रक्षक हेल्पलाइन',
      helplineSecondaryLabel: 'किसान कॉल सेंटर (मुफ्त)',
      perilNoticeTitle: 'बीमा नियम सूचना',
      formTitle: 'नुकसान प्रमाण जोड़ें',
      farmerNameLabel: 'किसान का नाम',
      khasraLabel: 'खसरा / गाटा संख्या',
      khasraPlaceholder: 'जैसे: 142/2',
      cropLabel: 'फसल',
      captionLabel: 'नुकसान का विवरण',
      captionPlaceholder: 'जैसे: निचले हिस्से की पत्तियां और फलियां पाले से काली पड़ीं',
      photoLabel: 'खेत की फोटो',
      photoHint: 'कैमरा या गैलरी से फोटो चुनें (लोकल ऑफ़लाइन सेव सपोर्ट)',
      savedEvidenceTitle: 'जुड़े हुए फोटो सबूत',
      noEvidenceYet: 'अभी कोई फोटो नहीं जोड़ी गई है। ऊपर से नुकसान की फोटो अपलोड करें।',
      printHeader: 'प्रधानमंत्री फसल बीमा योजना (PMFBY) — स्थानीय पाला नुकसान रिपोर्ट',
      printSubheader: 'Annapurna क्लस्टर प्रमाणित क्षेत्रीय रिपोर्ट',
      timestampLabel: 'दर्ज समय',
      gpsLabel: 'खेत लोकेशन (GPS)',
    },
    offline: {
      onlineBadge: 'ऑनलाइन',
      offlineBadge: 'ऑफ़लाइन मोड',
      lastSavedPrefix: 'आखिरी अपडेट:',
      cachedBadge: 'सेव डेटा',
      localEvidenceNote: 'डिवाइस में सेव (लोकल स्टोरेज)',
    },
    community: {
      title: 'गाँव प्रसारण संदेश (Community)',
      subtitle: 'समन्वयक व किसान सभी के साथ सूचना, सिंचाई समय या सहायता संदेश साझा करें (केवल प्रसारण — कोई उत्तर या वोट नहीं)',
      broadcastTag: 'प्रसारण चैनल',
      postingAsLabel: 'पोस्टकर्ता',
      mobileLabel: 'मोबाइल नंबर',
      mobilePlaceholder: 'जैसे: 9829011223',
      messageLabel: 'संदेश लिखें',
      messagePlaceholder: 'उदाहरण: आज शाम 4 बजे पंप-1 क्षेत्र में हल्की सिंचाई शुरू होगी, या अतिरिक्त सिंचाई सहायता उपलब्ध है...',
      postBtn: 'संदेश साझा करें',
      mobileRequired: 'कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।',
      messageRequired: 'कृपया पोस्ट करने के लिए कुछ संदेश लिखें।',
      roleCoordinator: 'समन्वयक',
      roleFarmer: 'किसान',
      feedTitle: 'ताज़ा गाँव प्रसारण',
    },
  },
  en: {
    brand: {
      title: 'Annapurna — अन्नपूर्णा',
      subtitle: 'Hyperlocal Frost-Pocket & Shared Borewell Scheduler',
      clusterFallback: 'Kumher Cluster, Bharatpur',
      selectedPlot: 'Selected Plot',
    },
    tabs: {
      home: 'Home',
      homeSub: 'Map & Borewell',
      tonight: 'Tonight',
      tonightSub: 'आज रात',
      water: 'Water Slot',
      waterSub: 'सिंचाई स्लॉट',
      damage: 'Damage',
      damageSub: 'नुकसान व PMFBY',
      community: 'Community',
      communitySub: 'समुदाय',
      radar: 'Frost Radar',
      map: 'Plot Map',
      borewell: 'Borewell Queue',
      advisory: 'Advisory',
      claim: 'PMFBY Claim',
    },
    topBar: {
      simulateFrostBtn: 'Simulate Frost',
      morningAfterBtn: 'Morning After',
      coordinatorView: 'Coordinator',
      farmerView: 'Farmer Phone',
      splitView: 'Split Demo',
      splitBadge: 'Judge View',
      offlineBadge: 'Offline — Cached Forecast Safe',
    },
    modes: {
      live: {
        label: 'Live Weather',
        short: 'Live',
        hint: 'Mild winter night — all plots above frost threshold',
      },
      simulate_frost: {
        label: 'Simulate Frost',
        short: 'Frost Alert',
        hint: 'Clear sky inversion drops low-lying canopy below 0°C despite 4°C app forecast',
      },
      post_frost: {
        label: 'Post-Frost (72h)',
        short: 'Post-Frost',
        hint: 'Damage documentation, 14-day no-prune guard & PMFBY packet',
      },
    },
    risk: {
      RED: {
        label: 'Severe Frost Risk',
        short: 'Severe Risk',
        badge: 'Irrigate Immediately',
      },
      AMBER: {
        label: 'Moderate Frost Risk',
        short: 'Moderate Risk',
        badge: 'Monitor Closely',
      },
      GREEN: {
        label: 'Field Safe',
        short: 'Safe',
        badge: 'Low Risk',
      },
    },
    slotStatus: {
      CONFIRMED: 'Confirmed',
      SHIFTED: 'Shifted',
      CANCELLED: 'Cancelled',
    },
    banners: {
      hiddenFrostTitle: 'Hidden Frost Pocket: Canopy is 4.7°C colder than weather apps!',
      hiddenFrostBody:
        'Standard 2m weather apps read 4.0°C, but calm wind and clear skies cause radiative pooling down to -0.7°C in low-lying mustard & potato basins.',
      safeNightTitle: 'No radiation frost expected tonight',
      safeNightBody:
        'Canopy temperatures across all 8 Bharatpur plots stay safely above 4°C. Maintain normal schedule.',
      postFrostTitle: 'Post-Frost Window Active — Do NOT prune for 7 days!',
      postFrostBody:
        'Log geo-tagged damage photos within the 72-hour PMFBY window and call 14447 before disturbing damaged shoots.',
      offlineTitle: 'Offline — showing last saved village state',
      offlineBody:
        'Your cached forecast, borewell schedule, and field evidence stay accessible offline.',
    },
    controls: {
      languageToggle: 'हिन्दी',
      listenAudio: 'Listen in Voice',
      stopAudio: 'Stop',
      audioLoading: 'Preparing voice...',
      simulateConflict: 'Simulate 4:30 PM Conflict',
      conflictRunning: 'Resolving slot conflict...',
      resetDemo: 'Reset Demo',
      refresh: 'Refresh',
      selectPlot: 'Select Plot',
      viewOnMap: 'View on Map',
      downloadPdf: 'Print / Save PMFBY PDF Packet',
      uploadPhoto: 'Select Crop Damage Photo',
      submitEvidence: 'Save Evidence Photo',
    },
    radar: {
      phoneAppLabel: 'Phone Weather App (2m Air)',
      fieldCanopyLabel: 'Lowest Field Canopy',
      inversionGapLabel: 'Basin Cooling Gap',
      windLabel: 'Wind Speed',
      cloudLabel: 'Low Cloud Cover',
      dewPointLabel: 'Dew Point',
      soilTempLabel: 'Surface Soil Temp',
      moistureLabel: 'Soil Moisture',
      curveTitle: '18-Hour Canopy Cooling Curve (14:00 – 07:00 IST)',
      curveSubtitle: 'Light pre-sunset irrigation releases soil latent heat to buffer freezing leaves',
      frostThresholdLabel: 'Frost Threshold (0°C)',
      nadirLabel: 'Pre-Dawn Minimum',
    },
    map: {
      title: 'Bharatpur Topographic Micro-Climate Map',
      subtitle: 'Dense cold air drains off upper wheat ridges into central mustard & potato pockets',
      legendTitle: 'Risk Tier',
      legendRed: 'Severe (≤ 0.5°C)',
      legendAmber: 'Moderate (0.6 – 2.0°C)',
      legendGreen: 'Safe (> 2.0°C)',
      basinLabel: 'Central Frost Basin',
      ridgeLabel: 'Upper Ridge',
      elevationLabel: 'Elevation',
      tpiLabel: 'Terrain Index (TPI)',
      moistureLabel: 'Soil Moisture',
      sensitivityLabel: 'Crop Sensitivity',
      assignedPumpLabel: 'Assigned Borewell Slot',
      noSlotLabel: 'No Slot Assigned',
      tooltipTapHint: 'Tap any plot polygon to inspect canopy curve & advisory',
    },
    borewell: {
      title: 'Shared Borewell & 3-Phase Feeder Queue',
      subtitle: 'Max 2 pumps concurrent — frost-critical basins get priority near sunset',
      feederWindowLabel: '3-Phase Feeder Window',
      pump1Label: 'Borewell Pump 1',
      pump2Label: 'Borewell Pump 2',
      maxConcurrentLabel: 'Max 2 concurrent pumps',
      priorityLabel: 'Priority Score',
      conflictSuccessNote:
        'Harish (Potato, RED) promoted to 16:30 thermal window; Devendra (Wheat, GREEN) shifted cleanly to 15:00.',
      traceTitle: 'AI Arbitration Trace',
      traceSubtitle: 'Transparent step-by-step tool evaluation across terrain, crop & grid limits',
      durationUnit: 'ms',
      emptySlot: 'Open Slot',
    },
    tonight: {
      beforeAppTitle: 'Standard Weather App',
      beforeAppRisk: 'कम जोखिम / Low Risk',
      afterPalaTitle: 'Annapurna (Canopy Frost)',
      basinLow: 'Low Basin',
      basinMid: 'Mid-Slope',
      basinHigh: 'Upper Ridge',
      voiceBtn: 'Listen Advice',
      voiceStopBtn: 'Stop Voice',
      voiceSourcePolly: 'Polly Neural',
      voiceSourceBrowser: 'Offline Voice',
      reservedSlotTitle: 'Your Reserved 45-Min Borewell Window',
      viewWaterSlotBtn: 'View Water Slot',
      noSlotAssigned: 'No slot assigned yet — check schedule',
      doBadge: 'DO (करें)',
      dontBadge: 'DON’T (न करें)',
      faoTag: 'FAO Note',
      sprayNoteTitle: 'Agromet Spray Note',
    },
    waterTab: {
      arcTitle: 'Pre-Sunset Irrigation Sun-Arc',
      arcSubtitle: '3-Phase Feeder (2:00 – 6:00 PM) • Finish watering early so leaves dry before freezing',
      sunsetLabel: 'Sunset 5:35 PM',
      duskZoneLabel: 'Dusk / Freeze Onset',
      noActiveTurn: 'No active slot today',
      ticketDuration: '45 min • Light Irrigation',
      speakSlotBtn: 'Speak Slot',
      confirmSlotBtn: 'Confirm My Slot',
      confirmedToast: 'Turn confirmed! Keep your pump valve ready at the scheduled start time.',
      request430Btn: 'Request 4:30 PM Slot',
      already430Note: 'You already hold the 4:30 PM window',
      releaseSlotBtn: 'Release Slot for Neighbor',
      resetQueueBtn: 'Reset Queue',
      queueTitle: 'Shared Borewell Neighbor Queue',
      queueSubtitle: 'Low-lying frost-prone potato & mustard get sunset priority; upper wheat shifts earlier',
      whyHerePrefix: 'Terrain:',
    },
    villageMap: {
      title: 'Village Terrain & Frost Spread Map',
      subtitle: 'Scrub the 18-hour timeline to watch cold air drain from the upper ridge into the central frost basin',
      lowBasinZone: 'Low Frost Basin • निचला बेसिन',
      upperRidgeZone: 'Upper Ridge • ऊँची ढलान',
      pumpHouseLabel: 'Borewell • 2 Pumps',
      standardAppRef: 'Weather App:',
      bandSafe: '> 5°C Safe',
      bandCool: '2–5°C Cool',
      bandWarn: '0.5–2°C Amber',
      bandFrost: '≤ 0.5°C Frost',
      playLabel: 'Play',
      pauseLabel: 'Pause',
      markerStart: 'Start (Dusk)',
      markerSunset: 'Sunset 5:35 PM',
      markerMidnight: 'Midnight 12 AM',
      markerPeakFrost: 'Peak Frost 4–5 AM',
      markerMorning: 'Morning Sun',
    },
    borewellTimeline: {
      title: 'Shared Borewell Queue (2 PM – 6 PM)',
      feederBadge: '3-Phase Feeder • 2 Pumps',
      conflictBtn: 'Simulate 4:30 PM Conflict',
      conflictRunningBtn: 'Resolving Conflict...',
      resetBtn: 'Reset',
      pump1: 'Pump 1',
      pump2: 'Pump 2',
      sunsetTag: 'Sunset 17:35',
      shiftedTag: 'SHIFTED',
      confirmedTag: 'CONFIRMED',
      priorityPrefix: 'Priority:',
      inspectHint: 'Click any slot block to select plot and inspect allocation note',
      conflictCalloutTitle: 'Live Conflict Resolution',
    },
    agentTrace: {
      header: 'AWS Strands Agents • Amazon Bedrock (Nova Lite)',
      liveBadge: 'Live Tool Pipeline',
      runningLabel: 'Running...',
      totalLabel: 'Total',
    },
    telemetry: {
      title: 'Live Open-Meteo + 90m Copernicus TPI Inspector',
      weatherGridTitle: 'Open-Meteo Microclimate Grid',
      demTitle: 'Selected Plot Copernicus DEM GLO-90 Breakdown',
      depressionLabel: 'Basin (-3m)',
      ridgeLabel: 'Ridge (+3m)',
      formulaFootnote:
        'Physics Note: T_canopy is a terrain-adjusted radiative frost risk index calibrated to IMD / agromet clear-calm night thresholds.',
      coordsLabel: 'Coordinates (lat, lon)',
      elevationLabel: 'Elevation (elevation_m)',
      tpiLabel: 'Terrain Index (tpi_m)',
      soilMoistureLabel: 'Soil Moisture (soil_moisture)',
      sensitivityLabel: 'Crop Sensitivity (sensitivity_weight)',
      priorityLabel: 'Priority Score (priority_score)',
    },
    desktopShell: {
      phoneCaption: 'Farmer View (360px Android PWA)',
      magnifierHint: 'move & magnify',
      magnifierTitle: 'Screen Magnifier',
      magnificationLabel: 'Magnification',
      magnifierResetHint: 'Click slot to return lens',
      judgePlotsTitle: 'Judge Quick Plot Switcher',
      judgePlotsHint: 'Tap any plot to preview its canopy risk & borewell slot inside the 360px phone',
      backToMapBtn: 'Back to Map & Borewell Queue',
      damageWorkspaceTitle: 'PMFBY Damage & Claim Workspace',
      damageWorkspaceDesc: '72-hour geo-tagged frost loss evidence, 7-day no-prune safety guard, and printable A4 packet.',
      printPacketBtn: 'Print / Save PMFBY Packet',
    },
    damageTab: {
      pruneTitle: '7-Day No-Pruning Safety Lock',
      pruneDaysSuffix: 'Days Remaining — Do NOT Prune Yet',
      pruneReason: 'Scorched outer leaves insulate lower stems against a second frost night—hold off pruning.',
      listenClaimBtn: 'Listen Claim Rules',
      scoutingTitle: 'Post-Frost Pest & Disease Scouting Checklist',
      scoutingSubtitle: 'Inspect buds and lower foliage daily for 5 days following frost thaw',
      claimShieldTitle: '72-Hour PMFBY Claim Shield & Peril Notice',
      hoursRemainingSuffix: 'Hours Remaining',
      callPrimaryBtn: '14447 — Call PMFBY Helpline',
      secondaryHelplineLabel: 'Secondary Toll-Free Helpline:',
      captureSectionTitle: 'Geotagged Crop-Loss Proof for PMFBY Claim',
      captureLead: 'Document frost-scorched pods or foliage within 72 hours so surveyors accept timestamped GPS and microclimate temperature proof.',
      captureStep1: '1. Snap scorched leaves/pods in daylight',
      captureStep2: '2. GPS & nadir canopy temp auto-attach',
      captureStep3: '3. Save to AWS & embed into PMFBY PDF',
      captureTargetLabel: 'Logging claim proof for',
      capturePhotoBtn: 'Capture / Select Damage Photo',
      retakePhotoBtn: 'Change / Retake Photo',
      gpsCapturing: 'Fetching GPS coordinates...',
      gpsFallbackTag: 'Plot GPS (Bharatpur Fallback)',
      gpsLiveTag: 'Live Device GPS',
      noteLabel: 'Short Damage Note (Optional)',
      notePlaceholder: 'e.g. Blackened mustard pods and scorched lower basin leaves',
      saveEvidenceBtn: 'Save Evidence to AWS',
      savingEvidenceBtn: 'Saving Evidence...',
      evidenceSavedSuccess: 'Geotagged photo evidence saved successfully!',
      exportPdfBtn: 'Export Printable PMFBY PDF',
      galleryTitle: 'Saved Evidence Gallery',
      noPhotosYet: 'No damage photos saved yet. Capture or upload a field photo above.',
      canopyTempTag: 'Recorded Canopy:',
      deadlineTag: 'PMFBY Deadline:',
    },
    pwa: {
      offlineStrip: 'Offline Mode — Last Forecast Saved',
      installBtn: 'Install App',
      installHint: 'Add Annapurna to your home screen for offline alerts',
      offlineDownloaded: 'Offline alert summary downloaded!',
      expandSidebar: 'Expand menu',
      collapseSidebar: 'Collapse menu',
      updateReadyBtn: 'Update Ready — Reload',
      dismissLabel: 'Dismiss',
      liveAwsBadge: 'Live AWS (ap-south-1)',
      localMockBadge: 'Local Mock',
      strandsLoading: 'AWS Strands Agent evaluating...',
    },
    advisory: {
      title: 'Crop-Specific Agromet Advisory',
      doTitle: "Do's",
      dontTitle: "Don'ts",
      sprayTitle: 'Protective Spray & Sulphur Guidance',
      scoutingTitle: 'Post-Frost Pest & Disease Scouting',
      scoutingEmpty: 'Post-frost disease scouting alerts appear when a frost event is logged.',
    },
    pmfby: {
      title: 'PMFBY Insurance & Damage Evidence Packet',
      subtitle: 'Prepare geo-tagged crop loss proof within the mandatory 72-hour reporting window',
      hoursRemainingLabel: 'PMFBY Hours Remaining',
      pruneLockLabel: 'No-Prune Safety Lock',
      pruneLockWarning:
        'Wait 7 days before pruning or ploughing frost-scorched shoots so scorched outer leaves insulate lower stems and loss assessors can inspect.',
      helplinePrimaryLabel: 'PMFBY Krishi Rakshak Helpline',
      helplineSecondaryLabel: 'Kisan Call Centre (Toll-Free)',
      perilNoticeTitle: 'Coverage & Peril Notice',
      formTitle: 'Attach Field Evidence',
      farmerNameLabel: 'Farmer Name',
      khasraLabel: 'Khasra / Survey No.',
      khasraPlaceholder: 'e.g. 142/2',
      cropLabel: 'Crop',
      captionLabel: 'Damage Observation',
      captionPlaceholder: 'e.g. Blackened apical leaves and frost-split pods in low pocket',
      photoLabel: 'Field Photo',
      photoHint: 'Upload from camera or gallery (stored offline if disconnected)',
      savedEvidenceTitle: 'Recorded Photo Evidence',
      noEvidenceYet: 'No damage photos attached yet. Upload field evidence above.',
      printHeader: 'Pradhan Mantri Fasal Bima Yojana (PMFBY) — Localized Frost Loss Packet',
      printSubheader: 'Annapurna Cluster Verified Field Report',
      timestampLabel: 'Captured At',
      gpsLabel: 'Field Coordinates',
    },
    offline: {
      onlineBadge: 'Online',
      offlineBadge: 'Offline Mode',
      lastSavedPrefix: 'Last saved:',
      cachedBadge: 'Cached State',
      localEvidenceNote: 'Saved locally on device',
    },
    community: {
      title: 'Village Broadcast Board',
      subtitle: 'Share alerts, borewell updates, or field notices with coordinators and farmers across the cluster.',
      broadcastTag: 'Broadcast Only',
      postingAsLabel: 'Posting as',
      mobileLabel: 'Mobile Number',
      mobilePlaceholder: 'e.g. 9829011223',
      messageLabel: 'Broadcast Message',
      messagePlaceholder: 'Share weather observations, pump updates, mandi info, or support notices...',
      postBtn: 'Post Broadcast',
      mobileRequired: 'Please enter a valid 10-digit mobile number.',
      messageRequired: 'Please write a message before posting.',
      roleCoordinator: 'Coordinator',
      roleFarmer: 'Farmer',
      feedTitle: 'Recent Village Broadcasts',
    },
  },
}
