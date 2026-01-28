@echo off
set PATH=%PATH%;C:\Program Files\nodejs
set EXPO_PUBLIC_API_URL=http://89.167.7.89
cd /d "C:\Users\Vasyl\OneDrive\Desktop\Electrician-Pro"
"C:\Program Files\nodejs\npx.cmd" expo start --tunnel
pause