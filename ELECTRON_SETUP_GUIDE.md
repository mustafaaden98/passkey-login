# 🔐 Electron + Passkey Setup Guide

This guide explains all the changes needed to make passkeys work in your Electron app.

## 📋 Table of Contents
1. [Changes Made to Existing Code](#changes-made)
2. [Required Electron Dependencies](#dependencies)
3. [Electron Configuration](#configuration)
4. [Platform-Specific Requirements](#platform-requirements)
5. [Testing](#testing)
6. [Common Issues](#troubleshooting)

---

## 🔧 Changes Made to Existing Code

### **1. WebAuthn Service Update (`src/services/webauthn.ts`)**

**Added `getRpId()` method:**
```typescript
private getRpId(): string {
  const isElectron = navigator.userAgent.toLowerCase().includes('electron');
  
  if (isElectron) {
    return 'localhost';  // Fixed domain for Electron
  }
  
  return window.location.hostname || 'localhost';
}
```

**Why this change?**
- In browsers: `window.location.hostname` gives the actual domain (e.g., "example.com")
- In Electron: `window.location.hostname` is empty or "file://"
- WebAuthn requires a valid domain (rpId)
- We use "localhost" as a consistent identifier for Electron

**Where it's used:**
- Registration: `id: this.getRpId()`
- Authentication: `rpId: this.getRpId()`
- Testing: `id: this.getRpId()`

---

## 📦 Required Electron Dependencies

### **Step 1: Install Electron**

```bash
npm install --save-dev electron electron-builder
```

### **Step 2: Install Additional Tools**

```bash
npm install --save-dev concurrently wait-on cross-env
```

**What each does:**
- **electron**: The Electron framework
- **electron-builder**: Build and package your app
- **concurrently**: Run multiple commands simultaneously
- **wait-on**: Wait for dev server before starting Electron
- **cross-env**: Set environment variables cross-platform

### **Step 3: Update package.json**

Add these scripts to your `package.json`:

```json
{
  "main": "electron-main.js",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview",
    
    "electron": "electron .",
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && cross-env NODE_ENV=development electron .\"",
    "electron:build": "npm run build && electron-builder",
    "electron:pack": "electron-builder --dir"
  },
  "build": {
    "appId": "com.yourcompany.passkey-login",
    "productName": "Passkey Login Demo",
    "files": [
      "dist/**/*",
      "electron-main.js"
    ],
    "directories": {
      "buildResources": "assets"
    },
    "mac": {
      "category": "public.app-category.developer-tools",
      "hardenedRuntime": true,
      "entitlements": "entitlements.mac.plist",
      "entitlementsInherit": "entitlements.mac.plist"
    },
    "win": {
      "target": "nsis"
    },
    "linux": {
      "target": "AppImage"
    }
  }
}
```

---

## ⚙️ Electron Configuration

### **Main Process (electron-main.js)**

Already created! Here's what it does:

#### **1. Window Configuration**
```javascript
webPreferences: {
  nodeIntegration: false,      // Security: Don't expose Node.js to renderer
  contextIsolation: true,      // Security: Isolate contexts
  enableWebAuthn: true,        // CRITICAL: Enable WebAuthn API
  webSecurity: true,           // Enable web security
}
```

#### **2. Command Line Switches**
```javascript
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-features', 'WebAuthenticationTouchIdAuthenticator');
```

**Why these are needed:**
- Enables experimental WebAuthn features
- Enables Touch ID support on macOS
- Enables Windows Hello on Windows

#### **3. Permission Handler**
```javascript
session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
  if (permission === 'publickey-credentials-get' || 
      permission === 'publickey-credentials-create') {
    callback(true);  // Allow WebAuthn operations
  } else {
    callback(false);
  }
});
```

**What this does:**
- Grants permissions for WebAuthn operations
- Blocks other permissions by default
- Required for passkey creation and authentication

---

## 🖥️ Platform-Specific Requirements

### **macOS**

#### **1. Create entitlements file (`entitlements.mac.plist`):**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.security.cs.allow-jit</key>
    <true/>
    <key>com.apple.security.cs.allow-unsigned-executable-memory</key>
    <true/>
    <key>com.apple.security.cs.disable-library-validation</key>
    <true/>
    <key>com.apple.security.device.camera</key>
    <false/>
    <key>com.apple.security.personal-information.addressbook</key>
    <false/>
    <key>com.apple.security.personal-information.calendars</key>
    <false/>
    <key>com.apple.security.personal-information.location</key>
    <false/>
    <key>com.apple.security.personal-information.photos-library</key>
    <false/>
    <!-- CRITICAL: Required for Touch ID -->
    <key>com.apple.security.device.audio-input</key>
    <false/>
</dict>
</plist>
```

#### **2. Code Signing (for production):**
```bash
# You'll need an Apple Developer account
# Set these environment variables:
export CSC_LINK=/path/to/your/certificate.p12
export CSC_KEY_PASSWORD=your-certificate-password
```

### **Windows**

#### **1. No special entitlements needed**
- Windows Hello works out of the box
- Requires Windows 10+ with biometric hardware
- No code signing required for development

#### **2. For production:**
- Code signing certificate recommended
- Users may see "Unknown Publisher" warning without it

### **Linux**

#### **1. Limited support:**
- Depends on distribution and hardware
- Most Linux systems don't have built-in biometric authenticators
- May need external security keys

---

## 🧪 Testing

### **Development Mode:**

```bash
# Start the Electron app in development
npm run electron:dev
```

**What happens:**
1. Vite dev server starts on `http://localhost:5173`
2. Electron waits for server to be ready
3. Electron window opens and loads the app
4. Hot reload works as normal

### **Test Checklist:**

1. **Check WebAuthn support:**
   - Click "Test Biometric Prompt" button
   - Should see OS biometric prompt
   - macOS: Touch ID popup
   - Windows: Windows Hello popup

2. **Test Registration:**
   - Enter email
   - Click "Create Passkey"
   - Authenticate with biometric
   - Should see success message

3. **Test Authentication:**
   - Enter same email
   - Click "Sign in with Passkey"
   - Authenticate with biometric
   - Should see success message

4. **Check Console:**
   - Open DevTools (Ctrl+Shift+I / Cmd+Option+I)
   - Look for WebAuthn logs
   - Check for errors

### **Production Build:**

```bash
# Build the app
npm run electron:build

# Or create unpacked version for testing
npm run electron:pack
```

---

## 🐛 Common Issues & Solutions

### **Issue 1: "WebAuthn not supported"**

**Possible causes:**
- Missing `enableWebAuthn: true` in webPreferences
- Command line switches not applied
- Running in wrong environment

**Solution:**
```javascript
// In electron-main.js, ensure these are present:
webPreferences: {
  enableWebAuthn: true,
}

app.commandLine.appendSwitch('enable-experimental-web-platform-features');
```

### **Issue 2: "Failed to create credential - rpId invalid"**

**Possible causes:**
- `getRpId()` returning empty string
- Using `file://` protocol

**Solution:**
```typescript
// Verify getRpId() is returning 'localhost'
private getRpId(): string {
  const isElectron = navigator.userAgent.toLowerCase().includes('electron');
  console.log('Is Electron:', isElectron);  // Add logging
  console.log('RP ID:', isElectron ? 'localhost' : window.location.hostname);
  
  if (isElectron) {
    return 'localhost';
  }
  return window.location.hostname || 'localhost';
}
```

### **Issue 3: "Touch ID not working on macOS"**

**Possible causes:**
- Missing entitlements file
- App not signed
- macOS Touch ID not set up

**Solution:**
1. Create `entitlements.mac.plist` (see above)
2. Add to package.json build config
3. Ensure Touch ID is set up in System Preferences
4. For development, allow unsigned apps

### **Issue 4: "Passkey credentials not persisting"**

**Possible causes:**
- localStorage being cleared
- Different user data directory in Electron

**Solution:**
```javascript
// In electron-main.js, set custom userData path
const { app } = require('electron');
const path = require('path');

app.setPath('userData', path.join(app.getPath('appData'), 'PasskeyLoginDemo'));
```

### **Issue 5: "CORS errors in development"**

**Possible causes:**
- Vite dev server CORS policy
- Origin mismatch

**Solution:**
```javascript
// In vite.config.ts, add:
export default defineConfig({
  server: {
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
    }
  }
})
```

---

## 🔒 Security Considerations

### **For Development:**
- Using 'localhost' as rpId is acceptable
- Passkeys are device-specific
- Data stored in localStorage (demo only)

### **For Production:**
1. **Use a proper backend:**
   - Don't store passkeys in localStorage
   - Server should validate assertions
   - Implement proper challenge verification

2. **Code signing:**
   - Sign your Electron app
   - Builds trust with users
   - Required for macOS distribution

3. **Unique rpId:**
   - Use your app's bundle ID
   - Example: 'com.yourcompany.appname'
   - Must be consistent across versions

4. **User data protection:**
   - Encrypt sensitive data
   - Use Electron's safeStorage API
   - Don't expose credentials

---

## 📚 Additional Resources

- [Electron Security Best Practices](https://www.electronjs.org/docs/latest/tutorial/security)
- [WebAuthn Guide](https://webauthn.guide/)
- [Electron Builder Documentation](https://www.electron.build/)
- [Touch ID in Electron](https://www.electronjs.org/docs/latest/tutorial/touch-id)

---

## ✅ Summary

**Changes Required:**
1. ✅ Add `getRpId()` method to WebAuthn service
2. ✅ Create `electron-main.js` configuration
3. ✅ Install Electron dependencies
4. ✅ Update package.json scripts
5. ✅ Create platform-specific entitlements (macOS)
6. ✅ Test thoroughly on target platforms

**Key Points:**
- WebAuthn requires valid rpId (we use 'localhost')
- Enable experimental features via command line switches
- Set up permission handlers for WebAuthn
- Platform authenticator access varies by OS
- Code signing improves trust and distribution

Your app is now ready for Electron! 🚀

