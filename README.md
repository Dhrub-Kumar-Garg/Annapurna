# Annapurna (PalaGuard) — अन्नपूर्णा (पाला-रक्षक)

Hyperlocal ground-frost prediction, conflict-free shared borewell slot arbitration, neural Hindi/English voice advisories, and 72-hour PMFBY claim evidence for smallholder *rabi* farmers in **Kumher Cluster, Bharatpur (`bharatpur-01`)**.

Standard weather apps show **2 m shelter temperature** (`4.0°C` — *"Low Risk"*). On clear, calm December–January nights, radiative heat loss, cold-air pooling in topographic micro-depressions, and dry topsoil drive leaf-canopy temperatures below freezing (`-0.7°C` on low-lying mustard and potato plots) before dawn. Annapurna detects field-level frost pockets early, schedules light pre-dusk wetting across a capped 2-pump afternoon electrical feeder, speaks clear Hindi guidance, and logs geotagged crop-loss proof.

---

## Key Capabilities

- **Sub-Canopy Frost-Pocket Engine (`Annapurna/backend/src/engines/frost_scorer.py`)**
  - Pulls 18-hour forecasts (`14:00` → `07:00 IST`) from Open-Meteo (`temperature_2m`, `dew_point_2m`, `cloud_cover_low`, `wind_speed_10m`, `soil_temperature_0cm`, `soil_moisture_0_to_1cm`) and batches 90 m Copernicus DEM lookups (8 plots × 9-point ring = 72 coordinates in a single `GET /v1/elevation` request).
  - Models nocturnal radiative cooling (`f_clear`, `f_calm`, dew depression), katabatic cold-air pooling (`tpi_m`), and dry topsoil penalty (`soil_moisture < 0.16`) to classify plots (`RED`, `AMBER`, `GREEN`) and compute a composite frost `priority_score`.
- **Conflict-Free Shared Borewell Scheduler (`Annapurna/backend/src/engines/borewell_scheduler.py`)**
  - Models the afternoon 3-phase feeder window (`14:00–18:00 IST`) across `max_concurrent_pumps = 2` (`pump-1`, `pump-2`) in 45-minute slots (`17:15–18:00` prime pre-dusk back to `14:15–15:00`) so wet foliage dries before nightfall.
  - Resolves slot contention dynamically by comparing plot frost priority: when a frost-critical plot requests a contended slot, lower-priority ridge plots are automatically shifted (`SHIFTED`) to the best open afternoon slot with zero `(pump_id, start)` collisions.
- **AWS Strands Agent Orchestrator (`Annapurna/backend/src/agent/palaguard_agent.py`)**
  - Uses `strands-agents` (`BedrockModel` targeting `apac.amazon.nova-lite-v1:0` in `ap-south-1`) with a `ContextVar`-isolated trace across 4 `@tool` steps:
    1. `score_village_frost_pockets`
    2. `allocate_borewell_slots`
    3. `generate_agromet_guardrails`
    4. `trigger_post_frost_protocol`
  - **Self-healing deterministic fallback:** if `ENABLE_BEDROCK=false`, or if Bedrock throttles/times out/is pending authorization, missing tools execute deterministically in-process so API responses and the 4-step `agent_trace` never return HTTP `500`.
- **Bilingual Agronomic Guardrails & 72-Hour PMFBY Recovery (`Annapurna/backend/src/engines/agromet_rules.py`, `handlers/evidence_api.py`)**
  - Deterministic Hindi & English Do/Don't advisories (anti-smoke, anti-hoeing, no direct plastic-to-leaf contact, crop-specific KVK spray notes for mustard/gram, 7-day lock against pruning frost-scorched leaves).
  - Geotagged photo capture stored in private S3, computing an exact `+72h` PMFBY reporting deadline (`14447` / `1800-200-7710`), logging evaluated `recorded_canopy_c` & `recorded_station_c` in DynamoDB, and exposing presigned URLs + printable claim packets.
- **Neural Hindi & English Voice (`Annapurna/backend/src/handlers/tts_api.py`)**
  - Generates natural voice playback via Amazon Polly (`VoiceId="Kajal"`, `Engine="neural"`, `hi-IN` / `en-IN`) and caches MP3 objects in S3 keyed by SHA-256 (`tts/{digest}.mp3`).
- **Mobile-First Bilingual PWA (`Annapurna/frontend`)**
  - Built with React 19, TypeScript, Tailwind CSS v4, and Vite PWA (`workbox`), supporting **Farmer** and **Village Coordinator** roles, Hindi/English instant switching, interactive `600x420` SVG cluster map, and 3 scenario modes (`live`, `simulate_frost`, `post_frost`).

---

## Architecture

```mermaid
flowchart LR
    UI["React + Vite PWA (AWS Amplify)"] --> APIGW["HTTP API Gateway v2 (ap-south-1)"]
    APIGW --> VFN["VillageStateFunction (Lambda Python 3.12)"]
    APIGW --> TFN["TtsFunction (Lambda Python 3.12)"]
    APIGW --> EFN["EvidenceFunction (Lambda Python 3.12)"]
    SCHED["EventBridge Scheduler (cron 08:30 UTC / 14:00 IST)"] --> DFN["DailyFrostEvalFunction (Lambda Python 3.12)"]

    VFN --> STRANDS["Strands Agent SDK + Self-Healing Engine Pipeline"]
    DFN --> STRANDS
    STRANDS -.->|"Optional LLM tool calling"| BEDROCK["Amazon Bedrock Nova Lite"]
    STRANDS --> METEO["Open-Meteo Forecast + Copernicus 90m DEM APIs"]
    STRANDS --> DDB["DynamoDB (clusters, plots, slots)"]

    TFN --> S3["Amazon S3 Media Bucket (Presigned GET)"]
    TFN --> POLLY["Amazon Polly Neural (Kajal hi-IN / en-IN)"]

    EFN --> S3
    EFN --> DDBEV["DynamoDB (evidence + clusters + plots)"]
```

---

## Repository Structure

```text
.
├── amplify.yml                          # AWS Amplify CI/CD build spec (appRoot: Annapurna/frontend)
├── .gitignore
├── .gitattributes                       # Enforces LF line endings across Windows/macOS
└── Annapurna/
    ├── shared/
    │   └── api_contract.md              # Locked 6-endpoint REST & JSON schema contract
    ├── backend/
    │   ├── template.yaml                # AWS SAM IaC (HTTP API, 4 Lambdas, 4 DynamoDB tables, S3, EventBridge)
    │   ├── samconfig.toml               # SAM deployment config (stack: annapurna-backend, ap-south-1)
    │   ├── pyproject.toml               # Pytest pythonpath = ["src"]
    │   ├── requirements-dev.txt
    │   ├── HANDOFF.md                   # Live AWS stack metadata & operational notes
    │   ├── scripts/
    │   │   ├── build_lambda.py          # Zero-Docker Windows -> Linux manylinux2014_x86_64 packager & binary audit
    │   │   └── smoke_test.ps1           # End-to-end API smoke test (PowerShell)
    │   ├── src/
    │   │   ├── requirements.txt         # strands-agents, boto3, httpx, pydantic>=2.7
    │   │   ├── common/                  # db.py, http_utils.py, models.py, seed_data.py
    │   │   ├── engines/                 # open_meteo.py, frost_scorer.py, borewell_scheduler.py, agromet_rules.py
    │   │   ├── agent/                   # palaguard_agent.py
    │   │   └── handlers/                # village_api.py, tts_api.py, evidence_api.py, daily_cron.py
    │   └── tests/                       # 46 unit & moto integration tests
    └── frontend/
        ├── package.json                 # React 19, Vite 8, Tailwind CSS v4, vite-plugin-pwa, oxlint
        ├── vite.config.ts
        ├── .env.example                 # Local mock/dev environment template
        ├── .env.production              # Deployed API Gateway URL for AWS Amplify builds
        ├── public/                      # PWA icons, logo.png, intro.mp4
        └── src/
            ├── api/                     # client.ts, mockData.ts
            ├── auth/                    # credentials.ts
            ├── components/              # VillageSvgMap, BorewellTimeline, TelemetryDrawer, DamagePmfbyTab, etc.
            ├── hooks/                   # useVillageState, useVoicePlayer, usePwaInstall, useKeyboardShortcuts
            ├── i18n/                    # strings.ts (Hindi & English copy)
            └── types/                   # api.ts
```

---

## Local Development & Verification

### Prerequisites

- **Python 3.12** (for backend & virtual environment)
- **Node.js + npm** (for Vite/React frontend)
- **AWS CLI v2 & AWS SAM CLI** (for template validation and AWS deployment; **Docker is not required**)

### 1. Backend Setup & Tests (`PowerShell` on Windows)

Create and activate the virtual environment under `Annapurna/backend/.venv`, install dev dependencies, and run the test suite (`moto` mocks DynamoDB/S3 cleanly offline; one live Open-Meteo integration test verifies `api.open-meteo.com`):

```powershell
$env:PYTHONUTF8 = "1"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

py -3.12 -m venv Annapurna\backend\.venv
.\Annapurna\backend\.venv\Scripts\python.exe -m pip install -r Annapurna\backend\requirements-dev.txt

Push-Location Annapurna\backend
.\.venv\Scripts\pytest.exe -v
sam validate --lint -t template.yaml
Pop-Location
```

### 2. Frontend Setup, Lint, Build & Dev Server

By default, `Annapurna/frontend/.env.example` sets `VITE_USE_MOCK=true` so the frontend works standalone even without a backend server. Copy it to `.env.local` (or set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL` to point at a local or AWS backend):

```powershell
Push-Location Annapurna\frontend
npm ci
npm run lint
npm run build
npm run dev
Pop-Location
```

Open `http://localhost:5173/`.

---

## Deploying to AWS (`ap-south-1`, Zero-Docker Windows Build)

Plain `sam build` on Windows without Docker bundles Windows `.pyd`/`.dll` extensions (`pydantic_core`) that fail on Amazon Linux AWS Lambda. Use `build_lambda.py` to stage Linux `manylinux2014_x86_64` wheels into `Annapurna/backend/dist/`, audit for zero Windows binaries, validate the template, and deploy directly via SAM:

```powershell
$env:PYTHONUTF8 = "1"
Push-Location Annapurna\backend
.\.venv\Scripts\python.exe scripts\build_lambda.py
sam validate --lint -t template.yaml
sam deploy -t template.yaml
Pop-Location
```

Then run the PowerShell E2E smoke test against the deployed `ApiBaseUrl` output from CloudFormation (`annapurna-backend`):

```powershell
.\Annapurna\backend\scripts\smoke_test.ps1 -ApiBaseUrl "https://<your-api-id>.execute-api.ap-south-1.amazonaws.com"
```

### Amazon Bedrock Authorization Note

- `VillageStateFunction` and `DailyFrostEvalFunction` deploy with `EnableBedrock=true` and `BedrockModelId=apac.amazon.nova-lite-v1:0`.
- If an AWS account's Bedrock access is pending or throttled, `run_palaguard_orchestration` automatically falls back to executing the 4 deterministic Strands `@tool` functions directly so all endpoints and the 4-step `agent_trace` continue functioning cleanly without `500` errors.

---

## REST API Contract

Full schemas, CORS headers, and example JSON payloads are locked in [Annapurna/shared/api_contract.md](Annapurna/shared/api_contract.md):

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/village/{clusterId}/state` | Evaluate cluster (`live`, `simulate_frost`, `post_frost`), telemetry, slots, advisory, and 4-step trace |
| `POST` | `/api/village/{clusterId}/slots/request` | Request or cancel a 45-min borewell window (`14:15`–`17:15`) with frost-priority arbitration |
| `POST` | `/api/village/{clusterId}/seed` | Reset and re-seed the 8-plot `bharatpur-01` cluster state |
| `POST` | `/api/tts` | Synthesize Hindi (`hi-IN`) or English (`en-IN`) audio via Amazon Polly `Kajal` + S3 SHA-256 cache |
| `POST` | `/api/damage/evidence` | Upload base64 geotagged damage image to S3 + compute 72-hr PMFBY deadline in DynamoDB |
| `GET` | `/api/damage/evidence/{clusterId}` | List logged claim evidence items with fresh 24-hour presigned S3 URLs |

---

## Demo Login Credentials

Configured in [Annapurna/frontend/src/auth/credentials.ts](Annapurna/frontend/src/auth/credentials.ts) for quick testing across **Coordinator** and **Farmer** views:

| Role | Plot | Crop | Username | Password |
| :--- | :--- | :--- | :--- | :--- |
| Coordinator | All cluster plots | Overview | `Rajesh123` | `admin001` |
| Farmer | `plot-1` | Mustard (सरसों) | `ramesh` | `kisan123` |
| Farmer | `plot-2` | Potato (आलू) | `savita` | `kisan123` |
| Farmer | `plot-3` | Potato (आलू) | `harish` | `kisan123` |
| Farmer | `plot-4` | Mustard (सरसों) | `mukesh` | `kisan123` |
| Farmer | `plot-5` | Tomato (टमाटर) | `sunita` | `kisan123` |
| Farmer | `plot-6` | Gram (चना) | `brijesh` | `kisan123` |
| Farmer | `plot-7` | Wheat (गेहूँ) | `devendra` | `kisan123` |
| Farmer | `plot-8` | Wheat (गेहूँ) | `kamla` | `kisan123` |
