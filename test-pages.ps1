# Quick page test script
$baseUrl = "http://localhost:3002"
$pages = @("/", "/explore", "/stats", "/results?q=test")

Write-Host "Testing NASA Bio Dashboard pages..." -ForegroundColor Cyan

foreach ($page in $pages) {
    try {
        $response = Invoke-WebRequest -Uri "$baseUrl$page" -UseBasicParsing -TimeoutSec 10
        $status = $response.StatusCode
        $color = if ($status -eq 200) { "Green" } else { "Yellow" }
        Write-Host "  $page - Status: $status" -ForegroundColor $color
    } catch {
        Write-Host "  $page - FAILED: $($_.Exception.Message)" -ForegroundColor Red
    }
}
