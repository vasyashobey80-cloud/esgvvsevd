@echo off
echo ==========================================
echo ElectroPlan - File Upload to Server
echo ==========================================
echo.

echo Server Details:
echo IP: 89.167.7.89
echo User: root
echo Password: LRm4K3cWxeWM9Uj3NwjH
echo.

echo Checking if WinSCP is available...
where pscp.exe >nul 2>&1
if %ERRORLEVEL%==0 (
    echo Found pscp.exe - using PuTTY tools
    goto :upload_pscp
)

where scp >nul 2>&1
if %ERRORLEVEL%==0 (
    echo Found scp - using OpenSSH
    goto :upload_scp
)

echo Neither WinSCP nor OpenSSH found.
echo.
echo Please install one of the following:
echo 1. WinSCP: https://winscp.net/
echo 2. Git for Windows (includes OpenSSH): https://gitforwindows.org/
echo 3. Windows OpenSSH: Enable via Windows Features
echo.
echo Manual upload instructions:
echo 1. Download WinSCP from https://winscp.net/
echo 2. Connect to: 89.167.7.89 (SFTP, port 22)
echo 3. Login: root / LRm4K3cWxeWM9Uj3NwjH
echo 4. Upload ElectroPlan-Deploy.zip to /tmp/ folder
echo 5. Upload server-setup.sh to /tmp/ folder
echo.
pause
exit /b 1

:upload_pscp
echo Uploading using PuTTY pscp...
echo yes | pscp.exe -pw LRm4K3cWxeWM9Uj3NwjH ElectroPlan-Deploy.zip root@89.167.7.89:/tmp/
echo yes | pscp.exe -pw LRm4K3cWxeWM9Uj3NwjH server-setup.sh root@89.167.7.89:/tmp/
goto :upload_complete

:upload_scp
echo Uploading using OpenSSH scp...
scp -o StrictHostKeyChecking=no ElectroPlan-Deploy.zip root@89.167.7.89:/tmp/
scp -o StrictHostKeyChecking=no server-setup.sh root@89.167.7.89:/tmp/
goto :upload_complete

:upload_complete
if %ERRORLEVEL%==0 (
    echo.
    echo ==========================================
    echo ✅ Files uploaded successfully!
    echo ==========================================
    echo.
    echo Next steps:
    echo 1. Connect to server via SSH:
    echo    ssh root@89.167.7.89
    echo    Password: LRm4K3cWxeWM9Uj3NwjH
    echo.
    echo 2. Run the setup script:
    echo    chmod +x /tmp/server-setup.sh
    echo    /tmp/server-setup.sh
    echo.
    echo 3. Access your application:
    echo    http://89.167.7.89:3000
    echo.
) else (
    echo.
    echo ❌ Upload failed!
    echo Please check your internet connection and server credentials.
    echo.
    echo Manual upload instructions:
    echo 1. Use WinSCP to connect to 89.167.7.89
    echo 2. Login as root with password LRm4K3cWxeWM9Uj3NwjH
    echo 3. Upload files to /tmp/ directory
    echo.
)

echo.
echo See MANUAL_DEPLOY_INSTRUCTIONS.md for detailed instructions.
echo.
pause