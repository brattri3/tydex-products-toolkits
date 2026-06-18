# Script for automatic environment setup for TYDEX Polarization Toolkit
# Run as Administrator in PowerShell

# Check for Administrator rights
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "ERROR: Run this script as ADMINISTRATOR!" -ForegroundColor Red
    exit
}

$WingetArgs = "--silent --accept-package-agreements --accept-source-agreements -e --source winget"

Write-Host "--- Starting environment setup and dependency update ---" -ForegroundColor Cyan

# Update winget sources first to prevent hangs on auto-update
Write-Host "Updating winget sources... (please wait, this can take a moment)" -ForegroundColor Magenta
winget source update | Out-Null

function Install-Or-UpdateWingetPackage {
    param(
        [string]$PackageId,
        [string]$DisplayName,
        [string]$InstallArgs = ""
    )

    Write-Host "=============================================" -ForegroundColor Cyan
    Write-Host "Checking: $DisplayName"

    $env:WINGET_DEFAULT_NO_PROGRESS = 1

    Write-Host "Querying winget for $PackageId..." -ForegroundColor DarkGray
    $listOutput = winget list --id $PackageId --exact 2>&1 | Out-String
    
    if ($listOutput -match "No installed package found" -or $listOutput -match "Ni odnogo ustanovlennogo paketa ne naydeno") {
        Write-Host "Not installed. Starting installation..." -ForegroundColor Yellow
        Invoke-Expression "winget install --id ""$PackageId"" $WingetArgs $InstallArgs"
        return
    }

    Write-Host "Already installed. Checking for updates..." -ForegroundColor DarkGray
    $upgradeOutput = winget upgrade --id $PackageId --exact 2>&1 | Out-String
    
    if ($upgradeOutput -match "No applicable update found" -or $upgradeOutput -match "Ne naydeno ni odnogo primenimogo obnovleniya") {
        Write-Host "The latest version is already installed." -ForegroundColor Green
    } else {
        $lines = $upgradeOutput -split "`r`n"
        foreach ($line in $lines) {
            if ($line -match $PackageId) {
                Write-Host ">> Update available: $line" -ForegroundColor Yellow
                break
            }
        }
        
        $choice = Read-Host "A newer version of $DisplayName is available! Update? (Y - yes, N - leave current)"
        if ($choice -match "^[yY]") {
            Write-Host "Updating $DisplayName..." -ForegroundColor Cyan
            Invoke-Expression "winget upgrade --id ""$PackageId"" $WingetArgs $InstallArgs"
            Write-Host "Update complete." -ForegroundColor Green
        } else {
            Write-Host "Update skipped. Keeping current version." -ForegroundColor Gray
        }
    }
}

# 1. Start installation or update of components
Install-Or-UpdateWingetPackage -PackageId "Git.Git" -DisplayName "Git"
Install-Or-UpdateWingetPackage -PackageId "Python.Python.3.12" -DisplayName "Python 3.12 (Latest stable)"
Install-Or-UpdateWingetPackage -PackageId "OpenJS.NodeJS" -DisplayName "Node.js (Latest)"
Install-Or-UpdateWingetPackage -PackageId "JetBrains.PyCharm.Community" -DisplayName "PyCharm Community"
Install-Or-UpdateWingetPackage -PackageId "GitHub.cli" -DisplayName "GitHub CLI"

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "Checking: Microsoft C++ Build Tools (might take some time)"
Install-Or-UpdateWingetPackage -PackageId "Microsoft.VisualStudio.2022.BuildTools" -DisplayName "C++ Build Tools 2022" -InstallArgs "--override ""--quiet --wait --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"""

Write-Host "=============================================" -ForegroundColor Green
Write-Host "--- Basic installation and update complete! ---" -ForegroundColor Green
Write-Host "IMPORTANT: Restart your computer or terminal to update PATH." -ForegroundColor Yellow
