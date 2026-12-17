param(
    [Parameter(Mandatory = $true)]
    [string]$ApiBaseUrl
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$Base = $ApiBaseUrl.TrimEnd("/")

function Assert-True {
    param(
        [bool]$Condition,
        [string]$Message
    )
    if (-not $Condition) {
        throw "ASSERTION FAILED: $Message"
    }
}

function Invoke-ApiCheck {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Path,
        [string]$JsonBody = ""
    )
    $uri = "$Base$Path"
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $params = @{
        Uri             = $uri
        Method          = $Method
        UseBasicParsing = $true
        TimeoutSec      = 30
    }
    if ($JsonBody) {
        $params["ContentType"] = "application/json; charset=utf-8"
        $params["Body"] = [System.Text.Encoding]::UTF8.GetBytes($JsonBody)
    }
    $resp = Invoke-WebRequest @params
    $sw.Stop()

    Assert-True ($resp.StatusCode -eq 200) "$Name expected HTTP 200, got $($resp.StatusCode)"
    Write-Host ("[PASS] {0} -> HTTP {1} ({2} ms)" -f $Name, $resp.StatusCode, $sw.ElapsedMilliseconds)
    if ($null -ne $resp.RawContentStream -and $resp.RawContentStream.CanSeek) {
        $resp.RawContentStream.Position = 0
        $reader = New-Object System.IO.StreamReader($resp.RawContentStream, [System.Text.Encoding]::UTF8)
        $utf8Text = $reader.ReadToEnd()
        return ($utf8Text | ConvertFrom-Json)
    }
    return ($resp.Content | ConvertFrom-Json)
}

function Assert-PresignedGetOk {
    param(
        [string]$Name,
        [string]$Url
    )
    Assert-True (-not [string]::IsNullOrWhiteSpace($Url)) "$Name returned empty URL"
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $res = Invoke-WebRequest -UseBasicParsing -Method Get -Uri $Url -TimeoutSec 20
    $sw.Stop()
    Assert-True ($res.StatusCode -eq 200) "$Name GET expected HTTP 200, got $($res.StatusCode)"
    Write-Host ("[PASS] {0} GET -> HTTP {1} ({2} ms)" -f $Name, $res.StatusCode, $sw.ElapsedMilliseconds)
}

try {
    Write-Host "Running PalaGuard E2E smoke tests against $Base ..."

    # 1. POST /api/village/bharatpur-01/seed
    $seed = Invoke-ApiCheck -Name "POST /seed" -Method "Post" -Path "/api/village/bharatpur-01/seed"
    Assert-True ($seed.cluster.id -eq "bharatpur-01") "Seed cluster.id mismatch"
    Assert-True ($seed.plots.Count -eq 8) "Seed expected 8 plots, got $($seed.plots.Count)"

    # 2. GET /api/village/bharatpur-01/state?mode=live&lang=hi&plot_id=plot-1
    $live = Invoke-ApiCheck -Name "GET /state (live)" -Method "Get" -Path "/api/village/bharatpur-01/state?mode=live&lang=hi&plot_id=plot-1"
    Assert-True ($live.plots.Count -eq 8) "Live expected 8 plots, got $($live.plots.Count)"
    Assert-True ($live.timeline_hours.Count -eq 18) "Live expected 18 timeline_hours, got $($live.timeline_hours.Count)"

    # 3. GET /api/village/bharatpur-01/state?mode=simulate_frost&lang=hi&plot_id=plot-1
    $sim = Invoke-ApiCheck -Name "GET /state (simulate_frost)" -Method "Get" -Path "/api/village/bharatpur-01/state?mode=simulate_frost&lang=hi&plot_id=plot-1"
    Assert-True ([double]$sim.weather_summary.standard_app_temp_c -eq 4.0) "Expected standard_app_temp_c == 4.0, got $($sim.weather_summary.standard_app_temp_c)"
    $plot1 = $sim.plots | Where-Object { $_.id -eq "plot-1" } | Select-Object -First 1
    Assert-True ($null -ne $plot1) "plot-1 missing from simulate_frost response"
    Assert-True ($plot1.risk_level -eq "RED") "Expected plot-1 RED, got $($plot1.risk_level)"
    Assert-True ([double]$plot1.min_canopy_c -le 0.0) "Expected plot-1 min_canopy_c <= 0.0, got $($plot1.min_canopy_c)"
    Assert-True ($plot1.assigned_slot.start -eq "17:15") "Expected plot-1 assigned_slot 17:15, got $($plot1.assigned_slot.start)"
    Assert-True ($sim.agent_trace.Count -eq 4) "Expected 4 agent_trace steps, got $($sim.agent_trace.Count)"

    # 4. POST /api/village/bharatpur-01/slots/request (plot-3 requesting 16:30)
    $slotPayload = '{"plot_id":"plot-3","requested_start":"16:30","action":"request","mode":"simulate_frost","lang":"hi"}'
    $conflict = Invoke-ApiCheck -Name "POST /slots/request (plot-3 -> 16:30)" -Method "Post" -Path "/api/village/bharatpur-01/slots/request" -JsonBody $slotPayload
    $slot3 = $conflict.pump_slots | Where-Object { $_.plot_id -eq "plot-3" -and $_.status -ne "CANCELLED" } | Select-Object -First 1
    $slot7 = $conflict.pump_slots | Where-Object { $_.plot_id -eq "plot-7" -and $_.status -ne "CANCELLED" } | Select-Object -First 1
    Assert-True ($null -ne $slot3 -and $slot3.start -eq "16:30" -and $slot3.status -eq "CONFIRMED") "Expected plot-3 CONFIRMED at 16:30"
    Assert-True ($null -ne $slot7 -and $slot7.status -eq "SHIFTED") "Expected plot-7 SHIFTED after conflict"
    $activeSlots = @($conflict.pump_slots | Where-Object { $_.status -ne "CANCELLED" })
    $grouped = $activeSlots | Group-Object { "$($_.pump_id)#$($_.start)" }
    foreach ($g in $grouped) {
        Assert-True ($g.Count -eq 1) "Pump slot overlap detected on $($g.Name)"
    }

    # 5. POST /api/tts (Hindi Kajal neural + presigned HEAD check)
    $ttsText = [regex]::Unescape("\u0906\u091c \u0936\u093e\u092e 5:15 \u092c\u091c\u0947 \u0939\u0932\u094d\u0915\u0940 \u0938\u093f\u0902\u091a\u093e\u0908 \u0915\u0930\u0947\u0902")
    $ttsPayload = @{ text = $ttsText; lang = "hi" } | ConvertTo-Json -Compress
    $tts = Invoke-ApiCheck -Name "POST /api/tts (hi)" -Method "Post" -Path "/api/tts" -JsonBody $ttsPayload
    Assert-True ($tts.voice -eq "Kajal") "Expected voice Kajal, got $($tts.voice)"
    Assert-True ($tts.engine -eq "neural") "Expected engine neural, got $($tts.engine)"
    Assert-PresignedGetOk -Name "TTS MP3" -Url $tts.audio_url

    # 6. POST /api/damage/evidence + GET /api/damage/evidence/bharatpur-01
    $tinyJpegB64 = "/9j/4AAQSkZJRgABAQEAAQABAAD/2Q=="
    $capturedIso = "2026-12-16T07:15:00+05:30"
    $evNotes = [regex]::Unescape("\u0938\u0930\u0938\u094b\u0902 \u0915\u0940 \u092b\u0932\u093f\u092f\u094b\u0902 \u092a\u0930 \u092a\u093e\u0932\u0947 \u0915\u093e \u0905\u0938\u0930")
    $evObj = @{
        cluster_id   = "bharatpur-01"
        plot_id      = "plot-1"
        lat          = 27.2144
        lon          = 77.5028
        captured_at  = $capturedIso
        notes        = $evNotes
        image_base64 = "data:image/jpeg;base64,$tinyJpegB64"
    }
    $evJson = $evObj | ConvertTo-Json -Compress
    $evPost = Invoke-ApiCheck -Name "POST /api/damage/evidence" -Method "Post" -Path "/api/damage/evidence" -JsonBody $evJson
    Assert-True ($evPost.saved -eq $true) "Expected evidence saved == true"
    Assert-True (-not [string]::IsNullOrWhiteSpace($evPost.evidence_id)) "Missing evidence_id"

    $evList = Invoke-ApiCheck -Name "GET /api/damage/evidence/bharatpur-01" -Method "Get" -Path "/api/damage/evidence/bharatpur-01"
    $savedItem = $evList.items | Where-Object { $_.evidence_id -eq $evPost.evidence_id } | Select-Object -First 1
    Assert-True ($null -ne $savedItem) "Uploaded evidence_id $($evPost.evidence_id) missing from GET list"
    Assert-PresignedGetOk -Name "Evidence Photo" -Url $savedItem.photo_url

    Write-Host "ALL E2E SMOKE TESTS PASSED"
    exit 0
}
catch {
    Write-Error $_.Exception.Message
    exit 1
}
