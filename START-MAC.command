#!/bin/bash
# Awana Lego Movie Countdown - Mac Launcher
# Double-click this file or run: ./START-MAC.command

# cd to the directory where this script lives
cd "$(dirname "$0")"

echo "============================================"
echo "  Awana Lego Movie Countdown - Launcher"
echo "============================================"
echo ""

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed!"
    echo ""
    echo "Opening the Node.js download page in your browser..."
    open "https://nodejs.org"
    echo ""
    echo "Please install Node.js, then try again."
    echo ""
    read -p "Press Enter to close..."
    exit 1
fi

echo "[OK] Node.js found: $(node --version)"

# Check if movie.mp4 exists
if [ ! -f "public/movie.mp4" ]; then
    echo ""
    echo "WARNING: No movie.mp4 found in the public/ folder!"
    echo "The countdown will work, but no video will play at the end."
    echo "To fix this, place your movie file in the public/ folder"
    echo "and rename it to movie.mp4"
    echo ""
fi

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo ""
    echo "Installing dependencies (first time only)..."
    npm install
    if [ $? -ne 0 ]; then
        echo ""
        echo "ERROR: npm install failed. Check your internet connection."
        read -p "Press Enter to close..."
        exit 1
    fi
    echo "[OK] Dependencies installed."
fi

echo ""
echo "Starting the countdown app..."
echo "Your browser should open automatically."
echo ""
echo "To stop the server, close this window or press Ctrl+C."
echo "============================================"
echo ""

npm run dev
