#!/bin/bash

# APNs Certificate Conversion Script
# This script helps convert APNs certificates to the correct format

echo "🔐 APNs Certificate Conversion Script"
echo "====================================="

# Check if certificate file exists
if [ ! -f "aps_development.cer" ] && [ ! -f "aps_production.cer" ]; then
    echo "❌ No certificate files found!"
    echo ""
    echo "📋 Steps to get your certificate:"
    echo "1. Go to Apple Developer Console (developer.apple.com)"
    echo "2. Navigate to Certificates, Identifiers & Profiles"
    echo "3. Create new certificate: Apple Push Notification service SSL"
    echo "4. Download the .cer file and place it in this directory"
    echo "5. Rename it to 'aps_development.cer' or 'aps_production.cer'"
    echo ""
    exit 1
fi

# Convert development certificate if exists
if [ -f "aps_development.cer" ]; then
    echo "🔄 Converting development certificate..."
    openssl x509 -in aps_development.cer -inform DER -out aps_development.pem
    echo "✅ Development certificate converted to aps_development.pem"
fi

# Convert production certificate if exists
if [ -f "aps_production.cer" ]; then
    echo "🔄 Converting production certificate..."
    openssl x509 -in aps_production.cer -inform DER -out aps_production.pem
    echo "✅ Production certificate converted to aps_production.pem"
fi

echo ""
echo "📋 Next steps:"
echo "1. Upload the .pem files to Firebase Console"
echo "2. Go to Firebase Console > Project Settings > Cloud Messaging"
echo "3. Upload your APNs certificates"
echo "4. Download the updated GoogleService-Info.plist"
echo "5. Replace your existing GoogleService-Info.plist"
echo ""
echo "🎯 Your certificates are ready for Firebase!" 