# ⚡ Quick Start: Electron + Passkeys

## 🚀 Installation (5 minutes)

### 1. Install Dependencies
```bash
npm install --save-dev electron electron-builder concurrently wait-on cross-env
```

### 2. Update package.json
Add to your existing `package.json`:
```json
{
  "main": "electron-main.js",
  "scripts": {
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && cross-env NODE_ENV=development electron .\"",
    "electron:build": "npm run build && electron-builder"
  }
}
```

### 3. Run in Development
```bash
npm run electron:dev
```

---

## ✅ What Changed in Your Code

### Only ONE file was modified: `src/services/webauthn.ts`

**Before:**
```typescript
rp: {
  name: 'Passkey Demo App',
  id: window.location.hostname,  // ❌ Doesn't work in Electron
}
```

**After:**
```typescript
rp: {
  name: 'Passkey Demo App',
  id: this.getRpId(),  // ✅ Works everywhere
}

// Added method:
private getRpId(): string {
  const isElectron = navigator.userAgent.toLowerCase().includes('electron');
  return isElectron ? 'localhost' : (window.location.hostname || 'localhost');
}
```

---

## 📁 New Files Created

1. **`electron-main.js`** - Electron configuration (main process)
2. **`entitlements.mac.plist`** - macOS Touch ID permissions
3. **`ELECTRON_SETUP_GUIDE.md`** - Detailed documentation
4. **`ELECTRON_QUICK_START.md`** - This file

---

## 🧪 Testing

1. **Start app:** `npm run electron:dev`
2. **Click:** "Test Biometric Prompt"
3. **Expected:** OS biometric prompt appears
   - macOS: Touch ID popup
   - Windows: Windows Hello dialog
4. **Try:** Create and use a passkey

---

## 🐛 Troubleshooting

### Not seeing biometric prompt?
```bash
# Check console for errors
# Look for: "WebAuthn is supported: true"
```

### Getting "rpId invalid" error?
```typescript
// Add logging to getRpId():
console.log('RP ID:', this.getRpId());
// Should print: "RP ID: localhost"
```

### App won't start?
```bash
# Make sure Vite dev server is running
npm run dev

# Then in another terminal:
npm run electron:dev
```

---

## 📦 Building for Distribution

```bash
# Build for your platform
npm run electron:build

# Output will be in dist/ folder
```

---

## 🎯 Key Differences: Web vs Electron

| Aspect | Web Browser | Electron App |
|--------|-------------|--------------|
| **rpId** | `example.com` | `localhost` |
| **Protocol** | `https://` | `http://` or `file://` |
| **Hostname** | Actual domain | Empty/localhost |
| **Storage** | Same origin | Electron userData |
| **Biometric** | Browser managed | OS managed |

---

## 💡 Production Checklist

- [ ] Replace localStorage with proper backend
- [ ] Implement server-side challenge verification
- [ ] Code sign your app (especially for macOS)
- [ ] Use unique rpId (e.g., 'com.company.app')
- [ ] Test on all target platforms
- [ ] Set up auto-updates
- [ ] Add crash reporting

---

That's it! Your passkey app now works in Electron! 🎉

For detailed information, see `ELECTRON_SETUP_GUIDE.md`

