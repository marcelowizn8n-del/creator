#!/bin/bash
# ============================================================
# PromptCraft — Deploy Script for VPS
# Usage: ssh into VPS, then run this script
# ============================================================

set -e

APP_NAME="creator.dttools.io"
DEPLOY_DIR="/var/www/$APP_NAME"
NGINX_CONF="/etc/nginx/sites-available/$APP_NAME"
NGINX_LINK="/etc/nginx/sites-enabled/$APP_NAME"

echo "=========================================="
echo "  PromptCraft — Deploy to $APP_NAME"
echo "=========================================="

# 1. Create directory
echo "[1/5] Creating deploy directory..."
sudo mkdir -p "$DEPLOY_DIR"

# 2. Copy dist files (assumes dist/ is in current directory)
echo "[2/5] Copying build files..."
if [ -d "./dist" ]; then
    sudo cp -r ./dist/* "$DEPLOY_DIR/"
    # Also copy dist folder structure
    sudo cp -r ./dist "$DEPLOY_DIR/"
    echo "       Files copied from ./dist"
else
    echo "ERROR: ./dist folder not found!"
    echo "       Run 'npm run build' first, then copy the dist folder to the VPS."
    exit 1
fi

# 3. Set permissions
echo "[3/5] Setting permissions..."
sudo chown -R www-data:www-data "$DEPLOY_DIR"
sudo chmod -R 755 "$DEPLOY_DIR"

# 4. Install Nginx config
echo "[4/5] Configuring Nginx..."
if [ -f "./nginx-creator.conf" ]; then
    sudo cp ./nginx-creator.conf "$NGINX_CONF"
    # Create symlink if it doesn't exist
    if [ ! -L "$NGINX_LINK" ]; then
        sudo ln -s "$NGINX_CONF" "$NGINX_LINK"
    fi
    # Test Nginx config
    sudo nginx -t
    echo "       Nginx config OK"
else
    echo "WARNING: nginx-creator.conf not found. Configure manually."
fi

# 5. Reload Nginx (not restart — won't affect other sites)
echo "[5/5] Reloading Nginx..."
sudo systemctl reload nginx

echo ""
echo "=========================================="
echo "  Deploy complete!"
echo "  Site: http://$APP_NAME"
echo ""
echo "  Next: Run certbot for HTTPS:"
echo "  sudo certbot --nginx -d $APP_NAME"
echo "=========================================="
