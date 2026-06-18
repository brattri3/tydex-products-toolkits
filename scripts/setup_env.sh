#!/bin/bash
# Script for automatic environment setup for TYDEX Polarization Toolkit on Linux/macOS

echo "--- Starting environment setup and dependency update ---"

OS="$(uname -s)"
case "${OS}" in
    Linux*)     machine=Linux;;
    Darwin*)    machine=Mac;;
    *)          machine="UNKNOWN:${OS}"
esac

echo "Detected OS: $machine"

if [ "$machine" == "Mac" ]; then
    if ! command -v brew &> /dev/null; then
        echo "Homebrew not found. Installing Homebrew..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    else
        echo "Updating Homebrew..."
        brew update
    fi

    echo "Installing/Updating dependencies..."
    brew install git python node gh
    echo "To install PyCharm CE: brew install --cask pycharm-ce"

elif [ "$machine" == "Linux" ]; then
    if command -v apt-get &> /dev/null; then
        echo "Debian/Ubuntu based system detected."
        sudo apt-get update
        sudo apt-get install -y git python3 python3-pip python3-venv nodejs npm gh build-essential
    elif command -v dnf &> /dev/null; then
        echo "Fedora/RHEL based system detected."
        sudo dnf update
        sudo dnf install -y git python3 nodejs npm gh @development-tools
    elif command -v pacman &> /dev/null; then
        echo "Arch Linux based system detected."
        sudo pacman -Syu
        sudo pacman -S git python nodejs npm github-cli base-devel
    else
        echo "Unsupported Linux distribution. Please install git, python, nodejs, npm, gh, and build-essential manually."
        exit 1
    fi
else
    echo "Unsupported OS: $machine"
    exit 1
fi

echo "--- Basic installation and update complete! ---"
echo "IMPORTANT: Restart your terminal if necessary."
