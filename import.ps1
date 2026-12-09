function Show-Menu {
    Clear-Host
    Write-Host "===== Snapps' Gallery Import Tool =====" -ForegroundColor Cyan
    Write-Host "1: Check Files"
    Write-Host "2: Execute Dry Run"
    Write-Host "3: Execute Wet Run"
    Write-Host "Q: Quit"
    Write-Host "=======================================" -ForegroundColor Cyan
}

do {
    Show-Menu
    $selection = Read-Host "Please make a selection"

    switch ($selection) {
        '1' {
            Write-Host "Calling import script..." -ForegroundColor Green
            node .\import.js validateFiles
            Write-Host "Import script finished..." -ForegroundColor Green
        }

        '2' {
            Write-Host "Calling import script..." -ForegroundColor Green
            node --env-file=.env .\import.js dry
            Write-Host "Import script finished..." -ForegroundColor Green
        }
        '3' {
            Write-Host "Calling import script..." -ForegroundColor Green
            node --env-file=.env .\import.js wet
            Write-Host "Import script finished..." -ForegroundColor Green
        }
        'q' {
            Write-Host "Exiting..." -ForegroundColor Cyan
            return
        }
        default {
            Write-Host "Invalid selection..." -ForegroundColor Red
        }
    }

    Pause
} until ($selection -eq 'q')