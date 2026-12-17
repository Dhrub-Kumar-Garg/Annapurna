# PalaGuard API Contract (Locked Hour-0 Reference)

> **Status:** Locked contract between **Member 1 (`backend/`)** and **Member 2 (`frontend/`)**  
> **Region:** `ap-south-1` (Mumbai) | **Encoding:** UTF-8 (all JSON payloads support Hindi Devanagari script)

---

## 1. Conventions, Status Codes & CORS

### Base URL
- Local SAM / dev proxy: `http://127.0.0.1:3000` (or Vite proxy `/api` -> backend URL)
- Deployed AWS API Gateway (HTTP API / REST API): `https://<api-id>.execute-api.ap-south-1.amazonaws.com`

### Request & Response Headers
All endpoints accept and return `Content-Type: application/json; charset=utf-8`.

All responses (including `OPTIONS` preflight and `4xx`/`5xx` errors) include CORS headers:
```http
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With
```

### Standard HTTP Status Codes
| Code | Meaning | Example Body |
| --- | --- | --- |
| `200 OK` | Request succeeded | Endpoint-specific JSON |
| `400 Bad Request` | Malformed JSON or invalid business action (e.g., unknown `plot_id`) | `{ "error": "BAD_REQUEST", "detail": "..." }` |
| `404 Not Found` | Unknown `clusterId` or resource | `{ "error": "NOT_FOUND", "detail": "..." }` |
| `422 Unprocessable Entity` | Pydantic schema validation error | `{ "error": "VALIDATION_ERROR", "detail": [...] }` |
| `500 Internal Server Error` | Unhandled backend or upstream AWS failure | `{ "error": "INTERNAL_ERROR", "detail": "..." }` |

### Shared Enumerations & Invariants
- `mode`: `"live" | "simulate_frost" | "post_frost"`
- `lang`: `"hi" | "en"`
- `pump_id`: `"pump-1" | "pump-2"` (feeder cap `max_concurrent_pumps: 2`)
- `risk_level`: `"RED" | "AMBER" | "GREEN"`
- `slot status`: `"CONFIRMED" | "SHIFTED" | "CANCELLED"`
- `timeline_hours` and every `PlotState.hourly_canopy_c` contain **exactly 18 hourly points** (`18:00` through `11:00` IST).

---

## 2. Endpoints

### 2.1 `GET /api/village/{clusterId}/state`
Returns the full frost-risk, microclimate telemetry, feeder pump schedule, bilingual agromet advisory, AI agent trace, and post-frost recovery state for a village cluster.

#### Path & Query Parameters
| Name | In | Type | Required | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `clusterId` | path | `string` | Yes | — | Cluster identifier (e.g., `bharatpur-01`) |
| `mode` | query | `"live" \| "simulate_frost" \| "post_frost"` | No | `"live"` | Operating scenario mode |
| `lang` | query | `"hi" \| "en"` | No | `"hi"` | Preferred language for advisory focus |
| `plot_id` | query | `string` | No | `"plot-1"` | Selected plot for `agromet_advisory` |

#### Response `200 OK` (`VillageState`)
```json
{
  "cluster": {
    "id": "bharatpur-01",
    "name_en": "Kumher Cluster, Bharatpur",
    "name_hi": "कुम्हेर क्लस्टर, भरतपुर",
    "district": "Bharatpur, Rajasthan",
    "feeder_window": {
      "start": "14:00",
      "end": "18:00"
    },
    "max_concurrent_pumps": 2,
    "mode": "simulate_frost",
    "evaluated_at": "2026-12-16T19:30:00+05:30"
  },
  "weather_summary": {
    "standard_app_temp_c": 4.8,
    "standard_app_label_en": "Standard App (2m Shelter): 4.8°C — Safe",
    "standard_app_label_hi": "सामान्य मौसम ऐप (2m): 4.8°C — सुरक्षित दिखाता है",
    "lowest_canopy_c": -0.9,
    "cloud_cover_low_pct": 6.0,
    "wind_speed_10m_kmh": 2.4,
    "dew_point_2m_c": 1.2,
    "soil_temp_0cm_c": 2.1,
    "soil_moisture_0_to_1cm": 0.19,
    "source": "open-meteo+physics-model"
  },
  "timeline_hours": [
    "18:00", "19:00", "20:00", "21:00", "22:00", "23:00",
    "00:00", "01:00", "02:00", "03:00", "04:00", "05:00",
    "06:00", "07:00", "08:00", "09:00", "10:00", "11:00"
  ],
  "plots": [
    {
      "id": "plot-1",
      "farmer_name_en": "Ramesh Chaudhary",
      "farmer_name_hi": "रमेश चौधरी",
      "crop": "mustard",
      "crop_label_en": "Mustard (Sarson)",
      "crop_label_hi": "सरसों",
      "sensitivity_weight": 0.95,
      "lat": 27.2144,
      "lon": 77.5028,
      "elevation_m": 173.0,
      "tpi_m": -2.4,
      "soil_moisture": 0.13,
      "min_canopy_c": -0.9,
      "risk_level": "RED",
      "priority_score": 92.4,
      "hourly_canopy_c": [
        11.2, 8.6, 6.4, 4.7, 3.3, 2.0,
        0.9, 0.1, -0.4, -0.7, -0.9, -0.6,
        0.3, 2.4, 5.8, 9.1, 12.0, 14.3
      ],
      "svg_polygon": "208,252 392,252 388,388 212,388",
      "svg_centroid": [300, 320],
      "assigned_slot": {
        "slot_id": "slot-plot-1-1500",
        "pump_id": "pump-1",
        "start": "15:00",
        "end": "16:00",
        "duration_min": 60,
        "status": "CONFIRMED",
        "note_en": "Afternoon feeder thermal-buffering irrigation on Pump 1",
        "note_hi": "पंप 1 पर रात के पाले से बचाव हेतु दोपहर की सिंचाई तय"
      }
    }
  ],
  "pump_slots": [
    {
      "slot_id": "slot-plot-1-1500",
      "plot_id": "plot-1",
      "farmer_name_en": "Ramesh Chaudhary",
      "farmer_name_hi": "रमेश चौधरी",
      "crop": "mustard",
      "pump_id": "pump-1",
      "start": "15:00",
      "end": "16:00",
      "duration_min": 60,
      "status": "CONFIRMED",
      "priority_score": 92.4,
      "note_en": "Afternoon feeder thermal-buffering irrigation on Pump 1",
      "note_hi": "पंप 1 पर रात के पाले से बचाव हेतु दोपहर की सिंचाई तय"
    }
  ],
  "agromet_advisory": {
    "plot_id": "plot-1",
    "headline_hi": "चेतावनी: सरसों की फसल पर आज रात -0.9°C पाले का खतरा",
    "headline_en": "Alert: -0.9°C canopy frost risk tonight on Mustard",
    "do_list": [
      {
        "hi": "15:00 से 16:00 के बीच हल्की सिंचाई करें ताकि मिट्टी की नमी रात की ऊष्मा बनाए रखे।",
        "en": "Run light irrigation between 15:00 and 16:00 so soil moisture retains overnight heat."
      }
    ],
    "dont_list": [
      {
        "hi": "पाले के तुरंत बाद झुलसी टहनियों की कटाई-छंटाई न करें।",
        "en": "Do not prune frost-singed branches immediately after frost."
      }
    ],
    "spray_guidance": {
      "hi": "हवा की गति 2.4 किमी/घंटा कम है; सुबह धूप निकलने के बाद ही छिड़काव पर निर्णय लें।",
      "en": "Wind speed is 2.4 km/h; defer foliar sprays until after morning sun warms canopy."
    }
  },
  "agent_trace": [
    {
      "step": 1,
      "tool": "compute_canopy_physics",
      "summary_en": "Computed 18h canopy cooling across 8 plots using TPI and clear-sky radiation.",
      "summary_hi": "TPI और साफ आसमान के आधार पर 8 खेतों का 18 घंटे का कैनोपी तापमान निकाला।",
      "duration_ms": 42
    },
    {
      "step": 2,
      "tool": "allocate_feeder_pumps",
      "summary_en": "Scheduled 2 concurrent feeder pumps within 14:00-18:00 window.",
      "summary_hi": "14:00-18:00 फीडर समय में 2 समानांतर पंपों का शेड्यूल तय किया।",
      "duration_ms": 18
    }
  ],
  "post_frost": {
    "active": false,
    "frost_event_iso": "2026-12-16T04:00:00+05:30",
    "days_since_frost": 0,
    "prune_lock_days_remaining": 0,
    "pmfby_hours_remaining": 72,
    "helpline_primary": "14447",
    "helpline_secondary": "1800-180-1551",
    "scouting_alerts": [
      {
        "crop": "mustard",
        "pest_en": "Painted Bug & Alternaria Blight watch post cold stress",
        "pest_hi": "ठंड के तनाव के बाद चितकबरा कीड़ा और अल्टरनेरिया झुलसा की निगरानी",
        "action_en": "Inspect lower leaves 48h after thaw before spraying.",
        "action_hi": "पाला छंटने के 48 घंटे बाद निचली पत्तियों की जांच करें।"
      }
    ],
    "peril_notice_hi": "PMFBY के तहत पाला (Cold Wave / Frost) नुकसान की सूचना 72 घंटे के भीतर दर्ज करें।",
    "peril_notice_en": "Report frost damage under PMFBY localized peril within 72 hours."
  }
}
```

---

### 2.2 `POST /api/village/{clusterId}/slots/request`
Requests a new/shifted feeder pump irrigation slot or cancels an existing slot for a plot, enforcing `max_concurrent_pumps` (`2`) across `pump-1` and `pump-2` inside the feeder window, and returns the updated `VillageState`.

#### Path Parameters
- `clusterId` (`string`, required): Cluster identifier (e.g., `bharatpur-01`).

#### Request Body (`SlotRequestBody`)
```json
{
  "plot_id": "plot-1",
  "requested_start": "15:00",
  "action": "request",
  "mode": "simulate_frost",
  "lang": "hi"
}
```

| Field | Type | Required | Allowed Values |
| --- | --- | --- | --- |
| `plot_id` | `string` | Yes | Non-empty plot ID in cluster |
| `requested_start` | `string` | Yes | `HH:MM` (24-hour IST inside feeder window; may be `""` when `action="cancel"`) |
| `action` | `string` | Yes | `"request" \| "cancel"` |
| `mode` | `string` | Yes | `"live" \| "simulate_frost" \| "post_frost"` |
| `lang` | `string` | Yes | `"hi" \| "en"` |

#### Response `200 OK`
Returns the updated `VillageState` schema (identical structure to `GET /api/village/{clusterId}/state`, reflecting updated `plots[*].assigned_slot` and `pump_slots`).

---

### 2.3 `POST /api/village/{clusterId}/seed`
Resets and seeds `bharatpur-01` (plots, default schedules, and clears/resets transient demo state if applicable), returning the freshly computed `VillageState`.

#### Path Parameters
- `clusterId` (`string`, required): Cluster identifier (e.g., `bharatpur-01`).

#### Request Body
Empty body (`{}` optional).

#### Response `200 OK`
Returns `VillageState` schema (identical structure to `GET /api/village/{clusterId}/state`).

---

### 2.4 `POST /api/tts`
Synthesizes Hindi or English voice advisory audio using Amazon Polly (`Kajal`, `neural` engine), caches audio in S3 keyed by text+lang hash, and returns a playable URL.

#### Request Body (`TtsRequestBody`)
```json
{
  "text": "चेतावनी: आज रात सरसों की फसल पर पाले का खतरा है। दोपहर 3:00 बजे हल्की सिंचाई करें।",
  "lang": "hi"
}
```

| Field | Type | Required | Allowed Values |
| --- | --- | --- | --- |
| `text` | `string` | Yes | Non-empty UTF-8 text |
| `lang` | `string` | Yes | `"hi" \| "en"` |

#### Response `200 OK` (`TtsResponse`)
```json
{
  "audio_url": "https://palaguard-media-ap-south-1.s3.ap-south-1.amazonaws.com/tts/a1b2c3d4.mp3?X-Amz-Signature=...",
  "voice": "Kajal",
  "engine": "neural",
  "cached": false
}
```

---

### 2.5 `POST /api/damage/evidence`
Uploads geo-tagged crop frost damage photo (base64) to S3, captures microclimate + station temperature snapshot, computes the 72-hour PMFBY claim deadline ISO timestamp, and persists an `EvidenceRecord` to DynamoDB.

#### Request Body (`EvidenceRequestBody`)
```json
{
  "cluster_id": "bharatpur-01",
  "plot_id": "plot-1",
  "lat": 27.2144,
  "lon": 77.5028,
  "captured_at": "2026-12-16T07:15:00+05:30",
  "notes": "सरसों की फलियों पर सफेद पाले की परत दिखी",
  "image_base64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD..."
}
```

| Field | Type | Required | Constraints |
| --- | --- | --- | --- |
| `cluster_id` | `string` | Yes | Non-empty |
| `plot_id` | `string` | Yes | Non-empty |
| `lat` | `float` | Yes | `-90.0` to `90.0` |
| `lon` | `float` | Yes | `-180.0` to `180.0` |
| `captured_at` | `string` | Yes | ISO-8601 timestamp |
| `notes` | `string` | Yes | UTF-8 farmer notes (can be `""`) |
| `image_base64` | `string` | Yes | Raw base64 or data URL (`data:image/...;base64,...`) |

#### Response `200 OK` (`EvidenceResponse`)
```json
{
  "evidence_id": "ev-20261216-001",
  "photo_url": "https://palaguard-media-ap-south-1.s3.ap-south-1.amazonaws.com/evidence/bharatpur-01/ev-20261216-001.jpg?X-Amz-Signature=...",
  "pmfby_deadline_iso": "2026-12-19T04:00:00+05:30",
  "recorded_canopy_c": -0.9,
  "recorded_station_c": 4.8,
  "saved": true
}
```

---

### 2.6 `GET /api/damage/evidence/{clusterId}`
Lists all stored PMFBY damage evidence records for a cluster, newest first.

#### Path Parameters
- `clusterId` (`string`, required): Cluster identifier (e.g., `bharatpur-01`).

#### Response `200 OK`
```json
{
  "items": [
    {
      "evidence_id": "ev-20261216-001",
      "cluster_id": "bharatpur-01",
      "plot_id": "plot-1",
      "lat": 27.3182,
      "lon": 77.3674,
      "captured_at": "2026-12-16T07:15:00+05:30",
      "notes": "सरसों की फलियों पर सफेद पाले की परत दिखी",
      "photo_url": "https://palaguard-media-ap-south-1.s3.ap-south-1.amazonaws.com/evidence/bharatpur-01/ev-20261216-001.jpg?X-Amz-Signature=...",
      "pmfby_deadline_iso": "2026-12-19T04:00:00+05:30",
      "recorded_canopy_c": -0.9,
      "recorded_station_c": 4.8
    }
  ]
}
```
