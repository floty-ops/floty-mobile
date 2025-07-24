#!/bin/bash

# Disable Flipper completely
export FLIPPER_DISABLE=true
export REACT_NATIVE_FLIPPER_DISABLE=true
export DISABLE_FLIPPER=true

# Enable new debugger experiment
export REACT_NATIVE_ENABLE_NEW_DEBUGGER=true

# Start Metro with debugging enabled but Flipper disabled
echo "🚀 Starting Metro with new debugger enabled..."
echo "🔧 Flipper disabled, using new debugger"
echo "📱 Press 'd' in Metro to open Dev Menu"
echo "🎯 Select 'Debug' to open Chrome DevTools"

npx react-native start --reset-cache 