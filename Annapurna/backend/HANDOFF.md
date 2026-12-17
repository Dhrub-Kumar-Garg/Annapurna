# PalaGuard Backend Deployment & Member 2 Handoff

## 1. Live Deployed AWS Stack (`ap-south-1` / Mumbai)
- **CloudFormation Stack:** `palaguard-backend`
- **API Base URL (`ApiBaseUrl`):** `https://74y0j4b8cg.execute-api.ap-south-1.amazonaws.com`
- **Media S3 Bucket (`MediaBucketName`):** `palaguard-backend-palaguardmediabucket-pqpsx64arknw`
- **Daily Cron Lambda (`DailyFrostEvalFunctionName`):** `palaguard-backend-DailyFrostEvalFunction-eT8oUslRyP6o`
- **EventBridge Schedule (`DailyScheduleArn`):** `arn:aws:scheduler:ap-south-1:138067046268:schedule/default/palaguard-daily-frost-eval-2pm-ist` (`cron(30 8 * * ? *)` = 14:00 IST daily)

---

## 2. Frontend Integration (Member 2)
Point your Vite frontend environment (`frontend/.env.local` or build env) to:
```env
VITE_API_BASE_URL=https://74y0j4b8cg.execute-api.ap-south-1.amazonaws.com
```
- All response schemas are locked in `../shared/api_contract.md`.
- CORS allows `*` (`GET`, `POST`, `OPTIONS`, headers `Content-Type`, `Authorization`).
- Presigned S3 URLs returned by `POST /api/tts` (`audio_url`) and `POST /api/damage/evidence` / `GET /api/damage/evidence/{clusterId}` (`photo_url`) are signed for HTTP **`GET`** on the regional `s3.ap-south-1.amazonaws.com` endpoint (valid for 24 hours).

---

## 3. Operational Commands (Windows PowerShell, No Docker)

### Run Full Unit & Integration Test Suite
```powershell
$env:PYTHONUTF8 = "1"
Push-Location backend
.\.venv\Scripts\pytest.exe -v
Pop-Location
```

### Rebuild Linux `x86_64` Lambda Bundle & Redeploy
```powershell
$env:PYTHONUTF8 = "1"
Push-Location backend
.\.venv\Scripts\python.exe scripts\build_lambda.py
sam validate --lint -t template.yaml
sam deploy -t template.yaml
Pop-Location
```

### Run End-to-End Smoke Test Against Deployed API
```powershell
.\backend\scripts\smoke_test.ps1 -ApiBaseUrl "https://74y0j4b8cg.execute-api.ap-south-1.amazonaws.com"
```

---

## 4. Note on Amazon Bedrock Nova Lite (`apac.amazon.nova-lite-v1:0`)
- `VillageStateFunction` and `DailyFrostEvalFunction` deploy with `EnableBedrock=true` and `BedrockModelId=apac.amazon.nova-lite-v1:0`.
- When AWS finishes authorizing Bedrock on account `138067046268`, Strands tool-calling invokes Nova Lite automatically; until then (or under any throttle/timeout), the self-healing orchestrator completes all 4 deterministic tools cleanly with zero `500` responses.
