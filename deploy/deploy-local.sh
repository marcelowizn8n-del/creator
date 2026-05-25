#!/bin/bash
# ============================================================
# PromptCraft — Local Deploy script to VPS
# Run this from your local machine to build & upload to VPS
# ============================================================

set -e

# Default configuration (Adjust if your SSH user is different)
VPS_USER="root"
VPS_IP="187.77.59.188"
APP_NAME="creator.dttools.io"
VPS_PATH="/var/www/$APP_NAME"

echo "=================================================="
echo "  PromptCraft — Building & Deploying to VPS"
echo "=================================================="

# 1. Build locally
echo "[1/3] Compiling production build..."
npm run build

# 2. Upload files to VPS
echo "[2/3] Transferring build files to VPS ($VPS_USER@$VPS_IP)..."
# Create folder if it doesn't exist on VPS, then rsync the dist files
ssh -o StrictHostKeyChecking=no "$VPS_USER@$VPS_IP" "mkdir -p $VPS_PATH"
rsync -avz --delete dist/ "$VPS_USER@$VPS_IP:$VPS_PATH/dist/"

# Also upload deploy scripts and Nginx configuration to VPS
rsync -avz deploy/deploy.sh deploy/nginx-creator.conf "$VPS_USER@$VPS_IP:$VPS_PATH/"

# 3. Run deploy.sh on VPS
echo "[3/3] Executing Nginx configuration & permissions on VPS..."
ssh "$VPS_USER@$VPS_IP" "cd $VPS_PATH && chmod +x deploy.sh && sudo ./deploy.sh"

echo "=================================================="
echo "  Deploy successfully completed!"
echo "  Site is live at: http://$APP_NAME"
echo "=================================================="
