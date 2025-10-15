# 🔐 Complete Passkey Implementation Guide
## From Web Browser to Electron Desktop App

---

**Project:** Passkey Login with React + Electron  
**Date:** October 2025  
**Author:** AI Assistant  
**Version:** 1.0

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [What Are Passkeys?](#what-are-passkeys)
3. [Initial Web Implementation](#initial-web-implementation)
4. [Electron Desktop App Migration](#electron-desktop-app-migration)
5. [Complete Code Walkthrough](#complete-code-walkthrough)
6. [Installation & Setup](#installation--setup)
7. [Testing Guide](#testing-guide)
8. [Troubleshooting](#troubleshooting)
9. [Security Considerations](#security-considerations)
10. [Appendix](#appendix)

---

## Executive Summary

This document provides a comprehensive guide to implementing passkey authentication in a React application that works in both web browsers and Electron desktop applications.

### What We Built

- **Modern Login System** with email/password and passkey options
- **WebAuthn Integration** using browser's native biometric authentication
- **Cross-Platform Support** for web browsers and Electron desktop apps
- **Biometric Authentication** using Touch ID (macOS), Windows Hello (Windows), and fingerprint readers

### Key Features

✅ **Passwordless Authentication** - Users can login with fingerprint or face recognition  
✅ **No Backend Required** - Client-side implementation for demonstration  
✅ **Secure by Design** - Uses hardware-protected cryptographic keys  
✅ **Cross-Platform** - Works on web, macOS, Windows, and Linux (with limitations)  
✅ **Modern UI** - Beautiful, responsive design with real-time feedback  

### Technologies Used

- **React 19** - Frontend framework
- **TypeScript** - Type-safe JavaScript
- **Vite** - Build tool and dev server
- **WebAuthn API** - Browser standard for passkeys
- **Electron** - Desktop app framework
- **LocalStorage** - Client-side data persistence (demo only)

---

## What Are Passkeys?

### Introduction

**Passkeys** are a modern replacement for passwords. Instead of remembering complex passwords, users authenticate using their device's built-in security features like:

- 👆 **Fingerprint** (Touch ID on Mac, fingerprint readers on Windows/Android)
- 👤 **Face Recognition** (Face ID on iPhone/Mac, Windows Hello on Windows)
- 🔢 **PIN Codes** (Device PIN as fallback)

### How Passkeys Work

#### Traditional Password Flow
```
1. User types password → "MyP@ssw0rd!"
2. Sent to server
3. Server checks if it matches stored hash
4. Grant access if match
```

**Problems:**
- ❌ Users forget passwords
- ❌ Passwords can be stolen (phishing, data breaches)
- ❌ Weak passwords are common
- ❌ Password reuse across sites

#### Passkey Flow
```
1. User places finger on sensor
2. Device verifies biometric
3. Device signs challenge with private key
4. Server verifies signature with public key
5. Grant access
```

**Benefits:**
- ✅ Nothing to remember
- ✅ Cannot be phished (domain-bound)
- ✅ Cannot be stolen from server (private key never leaves device)
- ✅ Extremely strong (cryptographic)
- ✅ Fast and convenient

### Technical Foundation: Public Key Cryptography

Passkeys use **asymmetric cryptography**:

```
Key Pair Generation:
┌─────────────────┐
│  Biometric Auth │ (Touch ID, Face ID, etc.)
└────────┬────────┘
         ↓
    ┌────────────┐
    │   Device   │
    │  Hardware  │
    └─────┬──────┘
          ↓
    ┌─────────────────┐
    │   Private Key   │  → Stays on device (NEVER leaves)
    │   Public Key    │  → Sent to server (safe to share)
    └─────────────────┘
```

**Registration:**
1. Device creates a **key pair** (private + public)
2. **Private key** stored in device hardware (Secure Enclave/TPM)
3. **Public key** sent to server
4. Server stores public key with your account

**Authentication:**
1. Server sends a random **challenge**
2. Device signs challenge with **private key**
3. Server verifies signature using **public key**
4. If valid → Access granted

**Security Properties:**
- Private key is **hardware-protected** (cannot be extracted)
- Private key **never transmitted** over network
- Each site gets a **unique key pair** (can't track across sites)
- Keys are **domain-bound** (can't be used on other sites)

---

## Initial Web Implementation

### Architecture Overview

```
┌─────────────────────────────────────────┐
│         React Application               │
│  ┌───────────────────────────────────┐  │
│  │         App.tsx (UI)              │  │
│  │  - Email/Password Form            │  │
│  │  - Passkey Buttons                │  │
│  │  - State Management               │  │
│  └────────────┬──────────────────────┘  │
│               ↓                          │
│  ┌───────────────────────────────────┐  │
│  │   WebAuthn Service                │  │
│  │  - Registration Logic             │  │
│  │  - Authentication Logic           │  │
│  │  - Storage Management             │  │
│  └────────────┬──────────────────────┘  │
│               ↓                          │
│  ┌───────────────────────────────────┐  │
│  │   Browser WebAuthn API            │  │
│  │  - navigator.credentials.create() │  │
│  │  - navigator.credentials.get()    │  │
│  └────────────┬──────────────────────┘  │
└───────────────┼──────────────────────────┘
                ↓
    ┌───────────────────────┐
    │  Platform Authenticator│
    │  - Touch ID (macOS)    │
    │  - Windows Hello       │
    │  - Fingerprint Reader  │
    └───────────────────────┘
```

### File Structure

```
passkey-login/
├── src/
│   ├── App.tsx                 # Main UI component
│   ├── App.css                 # Styling
│   ├── types/
│   │   └── webauthn.ts         # TypeScript types
│   └── services/
│       └── webauthn.ts         # WebAuthn service
├── public/
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Core Components

#### 1. TypeScript Types (`src/types/webauthn.ts`)

**Purpose:** Define the shape of data structures for type safety.

```typescript
export interface PasskeyCredential {
  id: string;              // Unique credential ID
  publicKey: string;       // Public key (base64 encoded)
  counter: number;         // Usage counter (security)
  user: {
    id: string;           // User identifier (email)
    name: string;         // User name
    displayName: string;  // Display name
  };
  registeredAt: number;   // Timestamp of registration
}
```

**Why We Need This:**
- **Type Safety:** Prevents bugs by catching type errors at compile time
- **IDE Support:** Autocomplete and inline documentation
- **Documentation:** Clear contract for data structures
- **Maintainability:** Easy to understand and modify

#### 2. WebAuthn Service (`src/services/webauthn.ts`)

**Purpose:** Handle all WebAuthn operations (registration, authentication, storage).

**Key Methods:**

##### `isSupported()` - Check Device Capability
```typescript
async isSupported(): Promise<boolean> {
  // Check if WebAuthn API exists
  if (!window.PublicKeyCredential) {
    return false;
  }
  
  // Check if platform authenticator is available
  const isUVPAA = await PublicKeyCredential
    .isUserVerifyingPlatformAuthenticatorAvailable();
  
  return isUVPAA;
}
```

**What It Does:**
- Checks if browser supports WebAuthn
- Checks if device has biometric authenticator
- Returns `true` only if both are available

**Use Case:** Show/hide passkey options based on device capability

##### `generateChallenge()` - Create Security Token
```typescript
private generateChallenge(): ArrayBuffer {
  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  return challenge.buffer;
}
```

**What It Does:**
- Creates 32 random bytes (256 bits)
- Uses cryptographically secure random generator
- Returns as ArrayBuffer (binary data)

**Why We Need This:**
- **Security:** Prevents replay attacks
- **Uniqueness:** Each operation gets unique challenge
- **WebAuthn Requirement:** Mandatory part of protocol

##### `registerPasskey()` - Create New Passkey
```typescript
async registerPasskey(userEmail: string, userName: string): Promise<PasskeyCredential> {
  // 1. Generate challenge
  const challenge = this.generateChallenge();
  
  // 2. Create user ID
  const userId = new TextEncoder().encode(userEmail);
  
  // 3. Prepare registration options
  const options: PublicKeyCredentialCreationOptions = {
    challenge: challenge,
    rp: {
      name: 'Passkey Demo App',
      id: window.location.hostname,
    },
    user: {
      id: userId,
      name: userEmail,
      displayName: userName,
    },
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 },   // ES256
      { type: 'public-key', alg: -257 }, // RS256
    ],
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      userVerification: 'required',
      residentKey: 'required',
    },
    timeout: 60000,
    attestation: 'direct',
  };
  
  // 4. Call WebAuthn API
  const credential = await navigator.credentials.create({
    publicKey: options
  });
  
  // 5. Extract and store data
  const passkeyCredential = {
    id: base64(credential.rawId),
    publicKey: base64(response.getPublicKey()),
    counter: 0,
    user: { id: userEmail, name: userEmail, displayName: userName },
    registeredAt: Date.now(),
  };
  
  // 6. Store in localStorage
  this.storeCredential(passkeyCredential);
  
  return passkeyCredential;
}
```

**Step-by-Step Flow:**

1. **Generate Challenge**
   - Creates random 32-byte value
   - Ensures uniqueness and prevents replay

2. **Create User ID**
   - Converts email to bytes
   - Used as unique identifier

3. **Prepare Options**
   - `rp` (Relying Party): Your app's info
   - `user`: User information
   - `pubKeyCredParams`: Supported algorithms
   - `authenticatorSelection`: Force platform authenticator
   - `timeout`: How long to wait for user
   - `attestation`: Get device info

4. **Call WebAuthn API**
   - Browser shows biometric prompt
   - User authenticates
   - Device creates key pair
   - Returns credential

5. **Extract Data**
   - Get credential ID and public key
   - Convert binary to base64 (text format)
   - Create credential object

6. **Store Credential**
   - Save to localStorage
   - In production, send to server

##### `authenticateWithPasskey()` - Login with Existing Passkey
```typescript
async authenticateWithPasskey(userEmail: string): Promise<boolean> {
  // 1. Find user's credential
  const userCredential = this.getStoredCredentials()
    .find(cred => cred.user.id === userEmail);
  
  if (!userCredential) {
    throw new Error('No passkey found');
  }
  
  // 2. Generate new challenge
  const challenge = this.generateChallenge();
  
  // 3. Prepare authentication options
  const options: PublicKeyCredentialRequestOptions = {
    challenge: challenge,
    allowCredentials: [{
      id: base64ToArrayBuffer(userCredential.id),
      type: 'public-key',
      transports: ['internal'],
    }],
    timeout: 60000,
    userVerification: 'required',
    rpId: window.location.hostname,
  };
  
  // 4. Call WebAuthn API
  const assertion = await navigator.credentials.get({
    publicKey: options
  });
  
  // 5. Update counter
  userCredential.counter++;
  this.updateCredential(userCredential);
  
  return true;
}
```

**Step-by-Step Flow:**

1. **Find Credential**
   - Look up stored passkey for user
   - Error if not found

2. **Generate Challenge**
   - New random challenge for this authentication
   - Cannot reuse old challenges

3. **Prepare Options**
   - `challenge`: New random value
   - `allowCredentials`: Which passkeys to try
   - `userVerification`: Require biometric
   - `rpId`: Domain verification

4. **Call WebAuthn API**
   - Browser shows biometric prompt
   - User authenticates
   - Device signs challenge with private key
   - Returns signed assertion

5. **Update Counter**
   - Increment usage counter
   - Helps detect cloned authenticators

#### 3. React UI (`src/App.tsx`)

**Purpose:** User interface for login and passkey management.

**State Management:**
```typescript
const [email, setEmail] = useState('')
const [password, setPassword] = useState('')
const [isLoading, setIsLoading] = useState(false)
const [isPasskeySupported, setIsPasskeySupported] = useState(false)
const [hasPasskey, setHasPasskey] = useState(false)
const [message, setMessage] = useState('')
const [messageType, setMessageType] = useState<'success' | 'error' | ''>('')
```

**Effect Hooks:**
```typescript
// Check support on mount and email change
useEffect(() => {
  const checkSupport = async () => {
    const supported = await webauthnService.isSupported()
    setIsPasskeySupported(supported)
    
    if (supported && email) {
      const hasExisting = webauthnService.hasPasskeyForUser(email)
      setHasPasskey(hasExisting)
    }
  }
  checkSupport()
}, [email])
```

**Event Handlers:**
```typescript
const handlePasskeyRegistration = async () => {
  setIsLoading(true)
  try {
    await webauthnService.registerPasskey(email, userName)
    setHasPasskey(true)
    showMessage('Success!', 'success')
  } catch (error) {
    showMessage(error.message, 'error')
  } finally {
    setIsLoading(false)
  }
}
```

**UI Components:**
```typescript
{isPasskeySupported && email && (
  <div className="passkey-section">
    {hasPasskey ? (
      <button onClick={handlePasskeyLogin}>
        🔐 Sign in with Passkey
      </button>
    ) : (
      <button onClick={handlePasskeyRegistration}>
        🔐 Create Passkey
      </button>
    )}
  </div>
)}
```

---

## Electron Desktop App Migration

### The Challenge

When moving from web browser to Electron, we face a critical problem:

**Web Browser:**
```
URL: https://example.com
window.location.hostname = "example.com"
WebAuthn rpId = "example.com"
✅ Works perfectly
```

**Electron (before fix):**
```
URL: file:///C:/app/index.html
window.location.hostname = "" (empty!)
WebAuthn rpId = ??? (no domain!)
❌ WebAuthn fails - requires valid domain
```

### The Solution

We created a **smart detection system** that automatically provides the correct domain based on environment.

#### Code Changes to `src/services/webauthn.ts`

**Added Method:**
```typescript
/**
 * Get the relying party ID based on environment
 */
private getRpId(): string {
  // Detect if running in Electron
  const isElectron = navigator.userAgent.toLowerCase().includes('electron');
  
  if (isElectron) {
    // For Electron, use fixed domain
    return 'localhost';
  }
  
  // For browsers, use actual hostname
  return window.location.hostname || 'localhost';
}
```

**How Detection Works:**

1. **Check User Agent:**
   - Browser: `"Mozilla/5.0 ... Chrome/120.0.0"`
   - Electron: `"Mozilla/5.0 ... Electron/28.0.0 Chrome/120.0.0"`

2. **Return Appropriate Domain:**
   - Electron → `'localhost'`
   - Browser → `'example.com'`

**Updated Usage:**

**Before:**
```typescript
rp: {
  name: 'Passkey Demo App',
  id: window.location.hostname,  // ❌ Empty in Electron
}
```

**After:**
```typescript
rp: {
  name: 'Passkey Demo App',
  id: this.getRpId(),  // ✅ Works everywhere
}
```

**Three Locations Updated:**
1. Registration options (line 121)
2. Authentication options (line 230)
3. Test options (line 354)

### Electron Configuration

Created `electron-main.js` - the main process configuration file.

#### Complete File Breakdown

**1. Imports and Setup**
```javascript
const { app, BrowserWindow, session } = require('electron');
const path = require('path');

let mainWindow;
```

**2. Window Creation**
```javascript
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,      // Security
      contextIsolation: true,       // Security
      enableWebAuthn: true,         // 🔥 CRITICAL for passkeys
      webSecurity: true,
    },
  });
```

**Critical Setting: `enableWebAuthn: true`**
- Enables WebAuthn API in Electron
- Without this, passkeys won't work at all
- Must be set in `webPreferences`

**3. Load Application**
```javascript
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');  // Dev server
    mainWindow.webContents.openDevTools();        // DevTools
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
```

**4. Configure Origin Header**
```javascript
  session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    callback({
      requestHeaders: {
        ...details.requestHeaders,
        'Origin': 'http://localhost',  // Match our rpId
      },
    });
  });
```

**Why This Matters:**
- WebAuthn checks the `Origin` header
- In Electron, this might be empty or `file://`
- We force it to `http://localhost` to match `rpId`

**5. Permission Handler**
```javascript
app.on('ready', () => {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    if (permission === 'publickey-credentials-get' || 
        permission === 'publickey-credentials-create') {
      callback(true);   // ✅ Allow passkey operations
    } else {
      callback(false);  // ❌ Deny everything else
    }
  });
  
  createWindow();
});
```

**Permissions Explained:**
- `publickey-credentials-create`: Creating new passkeys
- `publickey-credentials-get`: Using existing passkeys
- Default: Electron blocks these - we must allow them

**6. App Lifecycle**
```javascript
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();  // Quit on Windows/Linux
  }
  // macOS apps stay open
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();  // Recreate window on macOS
  }
});
```

**7. Critical Command Line Switches**
```javascript
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-features', 'WebAuthenticationTouchIdAuthenticator');
```

**🔥 EXTREMELY IMPORTANT:**
- First switch: Enables experimental web features
- Second switch: Enables Touch ID (macOS) and Windows Hello
- Without these: Platform authenticators won't work

### macOS Entitlements

Created `entitlements.mac.plist` for macOS permissions.

**Purpose:** macOS requires explicit permissions for:
- JIT compilation (JavaScript)
- Executable memory (Electron)
- Library loading (Electron)
- Touch ID access (Passkeys)

**Key Entitlements:**

```xml
<!-- Allow JavaScript to run -->
<key>com.apple.security.cs.allow-jit</key>
<true/>

<!-- Allow Electron to work -->
<key>com.apple.security.cs.allow-unsigned-executable-memory</key>
<true/>

<key>com.apple.security.cs.disable-library-validation</key>
<true/>

<!-- Network access -->
<key>com.apple.security.network.client</key>
<true/>

<!-- Deny unnecessary permissions (security) -->
<key>com.apple.security.device.camera</key>
<false/>
<!-- ... other denials ... -->
```

**Why Deny Permissions?**
- Security best practice: Only request what you need
- Builds user trust
- Required for Mac App Store
- Prevents accidental access

### Package.json Configuration

**Updated Structure:**
```json
{
  "name": "passkey-login",
  "version": "0.0.0",
  "main": "electron-main.js",  // 🔥 Entry point for Electron
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && cross-env NODE_ENV=development electron .\"",
    "electron:build": "npm run build && electron-builder"
  },
  "devDependencies": {
    "electron": "^38.2.2",
    "electron-builder": "^26.0.12",
    "concurrently": "^9.2.1",
    "wait-on": "^9.0.1",
    "cross-env": "^10.1.0"
  }
}
```

**Key Fields:**
- `"main": "electron-main.js"` - Tells Electron where to start
- `electron:dev` - Runs dev server + Electron
- `electron:build` - Builds production app

**How `electron:dev` Works:**
```
concurrently: Run two commands at once
  ├─> "npm run dev": Start Vite dev server
  └─> "wait-on http://localhost:5173 && ... electron .":
       1. Wait for dev server to be ready
       2. Set NODE_ENV=development
       3. Launch Electron
```

---

## Complete Code Walkthrough

### Registration Flow (Step-by-Step)

**User Action: Clicks "Create Passkey"**

```
┌──────────────────────────────────────────────────────────────┐
│ 1. React Component (App.tsx)                                │
├──────────────────────────────────────────────────────────────┤
│   handlePasskeyRegistration() {                              │
│     setIsLoading(true)                                       │
│     ↓                                                        │
│   }                                                          │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 2. WebAuthn Service (webauthn.ts)                           │
├──────────────────────────────────────────────────────────────┤
│   registerPasskey(email, userName) {                         │
│                                                              │
│     // Detect environment                                   │
│     rpId = getRpId()                                        │
│       → Browser: "example.com"                              │
│       → Electron: "localhost"                               │
│                                                              │
│     // Generate security token                              │
│     challenge = generateChallenge()                         │
│       → new Uint8Array(32)                                  │
│       → crypto.getRandomValues()                            │
│       → Result: [random 32 bytes]                           │
│                                                              │
│     // Prepare user data                                    │
│     userId = TextEncoder.encode(email)                      │
│       → "user@example.com"                                  │
│       → [bytes: 117, 115, 101, 114, ...]                    │
│                                                              │
│     // Create WebAuthn options                              │
│     options = {                                             │
│       challenge: [32 random bytes],                         │
│       rp: { name: "App", id: "localhost" },                │
│       user: { id: [bytes], name: email, ... },             │
│       pubKeyCredParams: [ES256, RS256],                    │
│       authenticatorSelection: {                             │
│         authenticatorAttachment: 'platform',               │
│         userVerification: 'required',                      │
│         residentKey: 'required'                            │
│       },                                                    │
│       timeout: 60000,                                       │
│       attestation: 'direct'                                 │
│     }                                                        │
│     ↓                                                        │
│   }                                                          │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 3. Browser WebAuthn API                                      │
├──────────────────────────────────────────────────────────────┤
│   navigator.credentials.create({ publicKey: options })      │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 4. Electron Permission Check (Electron only)                │
├──────────────────────────────────────────────────────────────┤
│   if (permission === 'publickey-credentials-create') {       │
│     callback(true)  // ✅ Allow                              │
│   }                                                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 5. Operating System                                          │
├──────────────────────────────────────────────────────────────┤
│   Shows biometric prompt:                                   │
│   ┌────────────────────────────────┐                        │
│   │  "Touch ID to create passkey"  │                        │
│   │         for App                │                        │
│   │                                │                        │
│   │    👆 [Fingerprint Icon]       │                        │
│   └────────────────────────────────┘                        │
│                                                              │
│   User places finger on sensor                              │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 6. Hardware Security Module                                 │
├──────────────────────────────────────────────────────────────┤
│   Secure Enclave (macOS) / TPM (Windows)                    │
│                                                              │
│   Generates cryptographic key pair:                         │
│   ┌──────────────────────────────┐                          │
│   │  Private Key (2048+ bits)    │  → Stored in hardware    │
│   │  [Never leaves device]       │     [Cannot be exported] │
│   └──────────────────────────────┘                          │
│   ┌──────────────────────────────┐                          │
│   │  Public Key (2048+ bits)     │  → Returned to JS        │
│   │  [Safe to share]             │     [Will be stored]     │
│   └──────────────────────────────┘                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 7. JavaScript Receives Credential                            │
├──────────────────────────────────────────────────────────────┤
│   credential = {                                             │
│     id: "ABC123...",                                         │
│     rawId: ArrayBuffer[64],                                  │
│     response: {                                              │
│       clientDataJSON: ArrayBuffer[...],                      │
│       attestationObject: ArrayBuffer[...],                   │
│       getPublicKey(): ArrayBuffer[...]                       │
│     },                                                       │
│     type: "public-key"                                       │
│   }                                                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 8. WebAuthn Service - Process Credential                    │
├──────────────────────────────────────────────────────────────┤
│   // Extract data                                            │
│   credentialId = arrayBufferToBase64(credential.rawId)       │
│     → "ABC123def456GHI789..."                                │
│                                                              │
│   publicKey = arrayBufferToBase64(                           │
│     credential.response.getPublicKey()                       │
│   )                                                          │
│     → "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMI..."               │
│                                                              │
│   // Create storage object                                   │
│   passkeyCredential = {                                      │
│     id: "ABC123def456GHI789...",                             │
│     publicKey: "MIIBIjANBgkqhkiG9w0...",                     │
│     counter: 0,                                              │
│     user: {                                                  │
│       id: "user@example.com",                                │
│       name: "user@example.com",                              │
│       displayName: "user"                                    │
│     },                                                       │
│     registeredAt: 1697123456789                              │
│   }                                                          │
│                                                              │
│   // Store in localStorage                                   │
│   localStorage.setItem(                                      │
│     'passkey_credentials',                                   │
│     JSON.stringify([passkeyCredential])                      │
│   )                                                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 9. React Component - Update UI                              │
├──────────────────────────────────────────────────────────────┤
│   setHasPasskey(true)                                        │
│   showMessage('Passkey registered successfully!', 'success') │
│   setIsLoading(false)                                        │
│                                                              │
│   UI now shows:                                              │
│   ┌────────────────────────────────┐                        │
│   │ ✅ Success!                     │                        │
│   │ Passkey registered successfully│                        │
│   │                                │                        │
│   │ 🔐 Sign in with Passkey        │                        │
│   └────────────────────────────────┘                        │
└──────────────────────────────────────────────────────────────┘
```

### Authentication Flow (Step-by-Step)

**User Action: Clicks "Sign in with Passkey"**

```
┌──────────────────────────────────────────────────────────────┐
│ 1. React Component                                           │
├──────────────────────────────────────────────────────────────┤
│   handlePasskeyLogin() {                                     │
│     setIsLoading(true)                                       │
│     ↓                                                        │
│   }                                                          │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 2. WebAuthn Service - Find Credential                       │
├──────────────────────────────────────────────────────────────┤
│   credentials = getStoredCredentials()                       │
│     → JSON.parse(localStorage.getItem(...))                  │
│     → [{id: "ABC123...", publicKey: "...", ...}]             │
│                                                              │
│   userCredential = credentials.find(                         │
│     cred => cred.user.id === email                          │
│   )                                                          │
│     → Found: {id: "ABC123...", ...}                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 3. WebAuthn Service - Prepare Authentication                │
├──────────────────────────────────────────────────────────────┤
│   // Generate NEW challenge (different from registration)    │
│   challenge = generateChallenge()                            │
│     → new Uint8Array(32)                                     │
│     → crypto.getRandomValues()                               │
│     → [different random 32 bytes]                            │
│                                                              │
│   // Detect environment                                      │
│   rpId = getRpId()                                          │
│     → Electron: "localhost"                                  │
│     → Browser: "example.com"                                 │
│                                                              │
│   // Create authentication options                           │
│   options = {                                                │
│     challenge: [new random 32 bytes],                        │
│     allowCredentials: [{                                     │
│       id: base64ToArrayBuffer(userCredential.id),           │
│       type: 'public-key',                                   │
│       transports: ['internal']                              │
│     }],                                                      │
│     timeout: 60000,                                          │
│     userVerification: 'required',                            │
│     rpId: 'localhost'                                        │
│   }                                                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 4. Browser WebAuthn API                                      │
├──────────────────────────────────────────────────────────────┤
│   navigator.credentials.get({ publicKey: options })         │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 5. Electron Permission Check (Electron only)                │
├──────────────────────────────────────────────────────────────┤
│   if (permission === 'publickey-credentials-get') {          │
│     callback(true)  // ✅ Allow                              │
│   }                                                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 6. Operating System                                          │
├──────────────────────────────────────────────────────────────┤
│   Shows biometric prompt:                                   │
│   ┌────────────────────────────────┐                        │
│   │  "Touch ID to sign in"         │                        │
│   │         to App                 │                        │
│   │                                │                        │
│   │    👆 [Fingerprint Icon]       │                        │
│   └────────────────────────────────┘                        │
│                                                              │
│   User places finger on sensor                              │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 7. Hardware Security Module                                 │
├──────────────────────────────────────────────────────────────┤
│   Secure Enclave retrieves private key                      │
│   (Private key NEVER leaves hardware!)                      │
│                                                              │
│   Signs the challenge:                                       │
│   ┌──────────────────────────────┐                          │
│   │  Input:                      │                          │
│   │  - Challenge (32 bytes)      │                          │
│   │  - Client Data (JSON)        │                          │
│   │                              │                          │
│   │  Process:                    │                          │
│   │  signature = sign(           │                          │
│   │    data: challenge + client, │                          │
│   │    key: private_key          │                          │
│   │  )                           │                          │
│   │                              │                          │
│   │  Output:                     │                          │
│   │  - Signature (256+ bytes)    │                          │
│   │  - Authenticator Data        │                          │
│   └──────────────────────────────┘                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 8. JavaScript Receives Assertion                             │
├──────────────────────────────────────────────────────────────┤
│   assertion = {                                              │
│     id: "ABC123...",                                         │
│     rawId: ArrayBuffer[64],                                  │
│     response: {                                              │
│       clientDataJSON: ArrayBuffer[...],                      │
│       authenticatorData: ArrayBuffer[37+],                   │
│       signature: ArrayBuffer[256+],                          │
│       userHandle: ArrayBuffer[...]                           │
│     },                                                       │
│     type: "public-key"                                       │
│   }                                                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 9. WebAuthn Service - Verify (Client-side demo)             │
├──────────────────────────────────────────────────────────────┤
│   // In production, server would verify signature           │
│   // using stored public key                                │
│                                                              │
│   // Client-side: Just check we got an assertion            │
│   if (assertion) {                                           │
│     // Update counter (anti-cloning)                         │
│     userCredential.counter++                                 │
│     updateCredential(userCredential)                         │
│                                                              │
│     return true  // ✅ Authentication successful             │
│   }                                                          │
│     ↓                                                        │
└──────────────────────────────────────────────────────────────┘
                          ↓
┌──────────────────────────────────────────────────────────────┐
│ 10. React Component - Update UI                             │
├──────────────────────────────────────────────────────────────┤
│   showMessage('Authentication successful!', 'success')       │
│   setIsLoading(false)                                        │
│   // Redirect to app / grant access                         │
│                                                              │
│   UI shows:                                                  │
│   ┌────────────────────────────────┐                        │
│   │ ✅ Success!                     │                        │
│   │ Welcome back!                  │                        │
│   └────────────────────────────────┘                        │
└──────────────────────────────────────────────────────────────┘
```

---

## Installation & Setup

### Prerequisites

- **Node.js:** 18+ recommended
- **npm:** 9+ recommended
- **Git:** For version control
- **Operating System:**
  - macOS 10.15+ (for Touch ID)
  - Windows 10+ (for Windows Hello)
  - Linux (limited support)

### Web Application Setup

**1. Clone/Create Project**
```bash
# Your existing React + Vite project
cd passkey-login
```

**2. Install Dependencies**
```bash
npm install
```

**3. Run Development Server**
```bash
npm run dev
# Opens at http://localhost:5173
```

**4. Test in Browser**
```
1. Open Chrome/Edge/Safari
2. Go to http://localhost:5173
3. Enter email
4. Click "Test Biometric Prompt"
5. Should see OS prompt
```

### Electron Application Setup

**1. Install Electron Dependencies**
```bash
npm install --save-dev electron electron-builder concurrently wait-on cross-env
```

**Dependencies Explained:**
- `electron`: Electron framework (~150MB)
- `electron-builder`: Package and distribute apps
- `concurrently`: Run multiple commands (dev server + Electron)
- `wait-on`: Wait for dev server before starting Electron
- `cross-env`: Set environment variables (cross-platform)

**2. Verify Files Exist**
```bash
# Check these files were created:
ls electron-main.js
ls entitlements.mac.plist
ls ELECTRON_SETUP_GUIDE.md
```

**3. Update package.json**
Already done! Verify it has:
```json
{
  "main": "electron-main.js",
  "scripts": {
    "electron:dev": "concurrently ...",
    "electron:build": "npm run build && electron-builder"
  }
}
```

**4. Run in Development**
```bash
npm run electron:dev
```

**What happens:**
```
Terminal output:
> concurrently "npm run dev" "wait-on http://localhost:5173..."

[0] VITE v5.x.x  ready in 234 ms
[0] ➜  Local:   http://localhost:5173/
[1] waiting for http://localhost:5173/...
[1] Electron app configured for WebAuthn/Passkey support
[1] Electron window opens!
```

**5. Test Passkeys in Electron**
```
1. Electron window should open
2. Enter email
3. Click "Test Biometric Prompt"
4. Should see OS biometric prompt
5. Try creating and using a passkey
```

### Building for Production

**1. Build Web App**
```bash
npm run build
# Creates dist/ folder with optimized files
```

**2. Build Electron App**
```bash
npm run electron:build
```

**Output (varies by platform):**
- **macOS:** `dist/Passkey Login Demo.app`
- **Windows:** `dist/Passkey Login Demo Setup.exe`
- **Linux:** `dist/Passkey Login Demo.AppImage`

**3. Test Production Build**
```bash
# macOS
open "dist/Passkey Login Demo.app"

# Windows
start "dist\Passkey Login Demo Setup.exe"

# Linux
./dist/Passkey\ Login\ Demo.AppImage
```

### Platform-Specific Setup

#### macOS

**Requirements:**
- macOS 10.15+ (Catalina or later)
- Touch ID enabled in System Preferences
- Xcode Command Line Tools (for building)

**Install Command Line Tools:**
```bash
xcode-select --install
```

**For Distribution (optional):**
1. Get Apple Developer account ($99/year)
2. Create certificates in Xcode
3. Update package.json:
```json
{
  "build": {
    "mac": {
      "identity": "Developer ID Application: Your Name (TEAMID)"
    }
  }
}
```

#### Windows

**Requirements:**
- Windows 10+ with Windows Hello set up
- Biometric device or PIN

**Setup Windows Hello:**
1. Settings → Accounts → Sign-in options
2. Set up Windows Hello PIN
3. Set up fingerprint/face (if hardware available)

**For Distribution (optional):**
Get code signing certificate from:
- DigiCert
- Sectigo
- GlobalSign

#### Linux

**Requirements:**
- Modern Linux distribution (Ubuntu 20.04+, Fedora 35+)
- Biometric hardware (limited support)

**Note:** Limited passkey support on Linux
- May need external security keys
- Platform authenticators vary by distribution

---

## Testing Guide

### Manual Testing Checklist

#### Web Browser Testing

**1. Support Check**
```
✅ Open http://localhost:5173
✅ Check for "Test Biometric Prompt" button
✅ Click button
✅ Verify OS prompt appears
```

**2. Registration**
```
✅ Enter email: test@example.com
✅ Click "Create Passkey"
✅ Authenticate with biometric
✅ See success message
✅ Button changes to "Sign in with Passkey"
```

**3. Authentication**
```
✅ Refresh page
✅ Enter same email
✅ Click "Sign in with Passkey"
✅ Authenticate with biometric
✅ See success message
```

**4. Multiple Users**
```
✅ Create passkey for user1@test.com
✅ Create passkey for user2@test.com
✅ Sign in as user1
✅ Sign in as user2
✅ Verify correct passkeys are used
```

**5. Error Handling**
```
✅ Try to sign in without passkey → See error
✅ Cancel biometric prompt → See error
✅ Enter invalid email → See validation
```

#### Electron Testing

**1. App Launch**
```
✅ Run: npm run electron:dev
✅ Electron window opens
✅ App loads from localhost:5173
✅ DevTools open automatically
```

**2. WebAuthn Support**
```
✅ Check console for: "WebAuthn and platform authenticator are supported"
✅ Check console for: "RP ID: localhost"
✅ Test biometric prompt works
```

**3. Passkey Flow**
```
✅ Create passkey in Electron
✅ Sign in with passkey
✅ Check localStorage in DevTools
✅ Verify credentials are stored
```

**4. Environment Detection**
```
✅ Open DevTools console
✅ Type: navigator.userAgent
✅ Should include "Electron"
✅ Service should detect it
```

**5. Production Build**
```
✅ Build: npm run electron:build
✅ Open built app
✅ Passkeys still work
✅ No console errors
```

### Automated Testing (Optional)

**Test Framework Setup:**
```bash
npm install --save-dev vitest @testing-library/react
```

**Example Test:**
```typescript
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'

describe('Passkey Login', () => {
  it('shows passkey button when supported', async () => {
    render(<App />)
    // Add test logic
  })
})
```

### Debugging

**Console Logging:**
The implementation includes extensive console logging:

```typescript
// Registration
console.log('Starting passkey registration for:', userEmail)
console.log('Calling navigator.credentials.create...')
console.log('Registration options:', publicKeyCredentialCreationOptions)
console.log('Credential created successfully:', credential)
console.log('Passkey registered successfully')

// Authentication
console.log('Starting passkey authentication for:', userEmail)
console.log('Calling navigator.credentials.get...')
console.log('Authentication options:', publicKeyCredentialRequestOptions)
console.log('Authentication successful:', assertion)
console.log('Passkey authentication successful')
```

**Debugging Steps:**
1. Open DevTools (F12 / Cmd+Option+I)
2. Go to Console tab
3. Try passkey operation
4. Check logs for errors
5. Expand objects to see details

**Common Debug Info:**
```javascript
// Check if running in Electron
console.log(navigator.userAgent)
// → Should include "Electron" if in Electron

// Check rpId
console.log(webauthnService.getRpId())
// → Browser: actual domain
// → Electron: "localhost"

// Check stored credentials
console.log(localStorage.getItem('passkey_credentials'))
// → Should show JSON array of credentials
```

---

## Troubleshooting

### Common Issues

#### Issue 1: "WebAuthn not supported"

**Symptoms:**
- Warning message appears
- No passkey buttons shown
- Console: "WebAuthn API not supported"

**Possible Causes:**
1. Old browser version
2. HTTP instead of HTTPS
3. Disabled in browser settings

**Solutions:**

**Check Browser:**
```javascript
// In console:
window.PublicKeyCredential
// Should return: ƒ PublicKeyCredential() { [native code] }
// If undefined: Browser doesn't support WebAuthn
```

**Update Browser:**
- Chrome: Update to 90+
- Edge: Update to 90+
- Safari: Update to 14+
- Firefox: Update to 88+

**Check Protocol:**
```
✅ https://example.com  (Production)
✅ http://localhost     (Development)
❌ http://example.com   (Not allowed!)
```

**Fix:** Use HTTPS in production

#### Issue 2: "Platform authenticator not available"

**Symptoms:**
- WebAuthn supported
- But biometric prompt doesn't appear
- Console: "Platform authenticator not available"

**Possible Causes:**
1. No biometric hardware
2. Biometric not set up
3. Disabled in OS settings

**Solutions:**

**macOS:**
```
1. System Preferences → Touch ID
2. Ensure Touch ID is set up
3. Try adding a fingerprint
4. Restart Mac if needed
```

**Windows:**
```
1. Settings → Accounts → Sign-in options
2. Set up Windows Hello PIN
3. Set up fingerprint/face if available
4. Test Windows Hello works
```

**Check in Code:**
```javascript
// In console:
PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  .then(available => console.log('Available:', available))
// Should return: Available: true
```

#### Issue 3: "Failed to create credential - rpId invalid"

**Symptoms:**
- Biometric prompt doesn't appear
- Error: "rpId is not a valid domain"
- Console: DOMException

**Possible Causes:**
1. `getRpId()` returning empty string
2. Domain mismatch
3. Running on `file://` protocol

**Solutions:**

**Check rpId:**
```javascript
// In DevTools console:
navigator.userAgent.toLowerCase().includes('electron')
// Should return: true (in Electron), false (in browser)
```

**Verify Code:**
```typescript
// Should be using getRpId():
rp: {
  id: this.getRpId(),  // ✅ Correct
  // NOT:
  id: window.location.hostname,  // ❌ Wrong in Electron
}
```

**Electron Specific:**
```javascript
// Check in Electron console:
window.location.hostname
// → Often empty in Electron

// But getRpId() should return:
// → "localhost"
```

#### Issue 4: "Passkey credentials not persisting" (Electron)

**Symptoms:**
- Passkey works in same session
- Lost after closing Electron app
- localStorage appears empty on restart

**Possible Causes:**
1. Electron using different user data directory
2. Session vs. local storage confusion
3. Partition settings

**Solutions:**

**Set User Data Path:**
```javascript
// In electron-main.js (add before createWindow):
const { app } = require('electron');
const path = require('path');

app.setPath('userData', 
  path.join(app.getPath('appData'), 'PasskeyLoginDemo')
);
```

**Verify Storage:**
```javascript
// In DevTools console:
localStorage.setItem('test', '123')
localStorage.getItem('test')
// Should return: "123"

// Check credentials:
localStorage.getItem('passkey_credentials')
// Should show: JSON array
```

**Check Partition:**
```javascript
// In electron-main.js:
mainWindow = new BrowserWindow({
  webPreferences: {
    partition: 'persist:passkeyapp',  // Persistent storage
  }
});
```

#### Issue 5: "Touch ID not working on macOS"

**Symptoms:**
- Electron app runs
- Generic prompt instead of Touch ID
- Or no prompt at all

**Possible Causes:**
1. Missing entitlements file
2. App not signed
3. Command line switches not applied

**Solutions:**

**Verify Entitlements:**
```bash
# Check file exists:
ls entitlements.mac.plist

# Should contain:
# <key>com.apple.security.cs.allow-jit</key>
# <true/>
```

**Verify package.json:**
```json
{
  "build": {
    "mac": {
      "entitlements": "entitlements.mac.plist",
      "entitlementsInherit": "entitlements.mac.plist"
    }
  }
}
```

**Check Command Line Switches:**
```javascript
// In electron-main.js:
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-features', 'WebAuthenticationTouchIdAuthenticator');
```

**Development Workaround:**
```bash
# Allow unsigned apps in development:
# Run app, then in System Preferences:
# Security & Privacy → Allow app to run
```

#### Issue 6: "CORS errors in Electron development"

**Symptoms:**
- Electron can't load from localhost:5173
- Console: CORS policy errors
- Network tab shows failed requests

**Solutions:**

**Option 1: Disable Web Security (dev only)**
```javascript
// In electron-main.js:
mainWindow = new BrowserWindow({
  webPreferences: {
    webSecurity: false,  // ⚠️ DEV ONLY!
  }
});
```

**Option 2: Configure Vite:**
```typescript
// In vite.config.ts:
export default defineConfig({
  server: {
    cors: true,
    headers: {
      'Access-Control-Allow-Origin': '*',
    }
  }
})
```

#### Issue 7: "Cannot find module 'electron'"

**Symptoms:**
- Error when running electron:dev
- "Cannot find module 'electron'"

**Solution:**
```bash
# Reinstall dependencies:
rm -rf node_modules package-lock.json
npm install

# Specifically install electron:
npm install --save-dev electron
```

---

## Security Considerations

### What's Secure

✅ **Hardware-Protected Keys**
- Private keys stored in Secure Enclave (macOS) or TPM (Windows)
- Keys cannot be extracted or exported
- Only accessible via biometric authentication

✅ **Biometric Verification**
- Touch ID, Face ID, Windows Hello
- Processed entirely on device
- Biometric data never sent to server

✅ **Cryptographic Strength**
- 2048+ bit keys (RSA) or 256+ bit (ECC)
- Industry-standard algorithms (ES256, RS256)
- Secure random number generation

✅ **Domain Binding**
- Each passkey tied to specific domain
- Cannot be used on other sites
- Prevents phishing attacks

✅ **Challenge-Response Protocol**
- New random challenge each time
- Prevents replay attacks
- Server verifies signature

### What's NOT Secure (Current Implementation)

⚠️ **Client-Side Storage**
```typescript
// Current:
localStorage.setItem('passkey_credentials', JSON.stringify(credentials))

// Issues:
// - Anyone with device access can see stored data
// - No server-side validation
// - Credentials not backed up
```

**Production Fix:**
```typescript
// Send to server instead:
await fetch('/api/passkeys/register', {
  method: 'POST',
  body: JSON.stringify({
    credentialId,
    publicKey,
    userId
  })
})
```

⚠️ **No Server Verification**
```typescript
// Current:
if (assertion) {
  return true;  // Just trust the assertion exists
}

// Issues:
// - No signature verification
// - No challenge validation
// - Anyone can fake success
```

**Production Fix:**
```typescript
// Server verifies signature:
const verified = crypto.subtle.verify(
  algorithm,
  publicKey,
  assertion.response.signature,
  data
);
```

⚠️ **Challenge Not Validated**
```typescript
// Current:
const challenge = generateChallenge();  // Generated client-side

// Issues:
// - No server tracking of challenges
// - Could be reused
// - No timeout enforcement
```

**Production Fix:**
```typescript
// Server generates and tracks challenges:
const challenge = await fetch('/api/challenge')
  .then(r => r.json())
  .then(data => base64ToArrayBuffer(data.challenge))
```

### Production Recommendations

**1. Implement Backend API**

```typescript
// Endpoint structure:
POST   /api/passkeys/challenge      → Get challenge for registration/auth
POST   /api/passkeys/register       → Store public key + credential
POST   /api/passkeys/verify         → Verify assertion signature
GET    /api/passkeys/user/:userId   → Get user's passkeys
DELETE /api/passkeys/:credentialId  → Delete passkey
```

**2. Add Database**

```sql
CREATE TABLE passkeys (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  public_key TEXT NOT NULL,
  counter INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  last_used TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE challenges (
  id VARCHAR(255) PRIMARY KEY,
  challenge TEXT NOT NULL,
  user_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE
);
```

**3. Implement Server-Side Verification**

```javascript
// Node.js example with @simplewebauthn/server:
const { verifyRegistrationResponse, verifyAuthenticationResponse } = 
  require('@simplewebauthn/server');

// Verify registration:
const verification = await verifyRegistrationResponse({
  response: credential,
  expectedChallenge: storedChallenge,
  expectedOrigin: 'https://example.com',
  expectedRPID: 'example.com',
});

if (verification.verified) {
  // Store public key in database
}
```

**4. Use HTTPS in Production**

```nginx
# Nginx config:
server {
  listen 443 ssl http2;
  ssl_certificate /path/to/cert.pem;
  ssl_certificate_key /path/to/key.pem;
  
  location / {
    proxy_pass http://localhost:3000;
  }
}
```

**5. Implement Rate Limiting**

```javascript
// Express example:
const rateLimit = require('express-rate-limit');

const passkeyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 5,  // 5 attempts
  message: 'Too many passkey attempts'
});

app.post('/api/passkeys/verify', passkeyLimiter, async (req, res) => {
  // Handle verification
});
```

**6. Add Logging and Monitoring**

```javascript
// Log all passkey operations:
logger.info('Passkey registration', {
  userId,
  credentialId,
  timestamp: new Date(),
  ipAddress: req.ip,
  userAgent: req.headers['user-agent']
});

logger.warn('Failed passkey attempt', {
  userId,
  reason: error.message,
  timestamp: new Date()
});
```

### Security Best Practices

**1. Credential Management**
- Store only public keys (never private keys)
- Associate credentials with user accounts
- Allow users to manage/delete passkeys
- Implement credential revocation

**2. Challenge Management**
- Server generates challenges
- Store challenges temporarily (5 min expiry)
- Mark challenges as used
- Prevent challenge reuse

**3. Counter Validation**
- Track authenticator counter
- Increment on each use
- Alert if counter decreases (cloned authenticator)

**4. User Privacy**
- Don't track users across sites
- Encrypt stored data
- Clear expired challenges
- Implement data retention policies

**5. Fallback Authentication**
- Always provide password option
- Support account recovery
- Allow multiple passkeys per user
- Implement 2FA for sensitive operations

---

## Appendix

### A. Files Created

1. **src/types/webauthn.ts** - TypeScript type definitions
2. **src/services/webauthn.ts** - WebAuthn service (modified)
3. **electron-main.js** - Electron main process
4. **entitlements.mac.plist** - macOS permissions
5. **ELECTRON_SETUP_GUIDE.md** - Detailed setup guide
6. **ELECTRON_QUICK_START.md** - Quick reference
7. **COMPLETE_PASSKEY_IMPLEMENTATION_GUIDE.md** - This document

### B. Dependencies Added

```json
{
  "devDependencies": {
    "electron": "^38.2.2",
    "electron-builder": "^26.0.12",
    "concurrently": "^9.2.1",
    "wait-on": "^9.0.1",
    "cross-env": "^10.1.0"
  }
}
```

### C. Scripts Added

```json
{
  "scripts": {
    "electron:dev": "concurrently \"npm run dev\" \"wait-on http://localhost:5173 && cross-env NODE_ENV=development electron .\"",
    "electron:build": "npm run build && electron-builder"
  }
}
```

### D. Browser Compatibility

| Browser | Version | Support |
|---------|---------|---------|
| Chrome | 90+ | ✅ Full |
| Edge | 90+ | ✅ Full |
| Safari | 14+ | ✅ Full |
| Firefox | 88+ | ✅ Full |
| Opera | 76+ | ✅ Full |

### E. Platform Support

| Platform | Authenticator | Support |
|----------|--------------|---------|
| macOS 10.15+ | Touch ID | ✅ Full |
| macOS (no Touch ID) | Password | ⚠️ Limited |
| Windows 10+ | Windows Hello | ✅ Full |
| Windows (no Hello) | PIN | ⚠️ Limited |
| Android 9+ | Fingerprint | ✅ Full |
| iOS 14+ | Touch/Face ID | ✅ Full |
| Linux | Varies | ⚠️ Limited |

### F. WebAuthn Algorithms

| Algorithm | Code | Description | Security |
|-----------|------|-------------|----------|
| ES256 | -7 | ECDSA P-256 + SHA-256 | ⭐⭐⭐⭐⭐ |
| RS256 | -257 | RSASSA-PKCS1 2048-bit | ⭐⭐⭐⭐ |
| ES384 | -35 | ECDSA P-384 + SHA-384 | ⭐⭐⭐⭐⭐ |
| ES512 | -36 | ECDSA P-521 + SHA-512 | ⭐⭐⭐⭐⭐ |

**Recommended:** ES256 (best performance + security)

### G. Useful Resources

**Official Documentation:**
- [WebAuthn Specification](https://www.w3.org/TR/webauthn-2/)
- [WebAuthn Guide](https://webauthn.guide/)
- [MDN WebAuthn](https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API)
- [Electron Documentation](https://www.electronjs.org/docs)

**Libraries:**
- [@simplewebauthn/server](https://www.npmjs.com/package/@simplewebauthn/server) - Node.js server library
- [@simplewebauthn/browser](https://www.npmjs.com/package/@simplewebauthn/browser) - Browser client library
- [electron-builder](https://www.electron.build/) - Electron packaging

**Tools:**
- [webauthn.io](https://webauthn.io/) - Test WebAuthn
- [webauthn.me](https://webauthn.me/) - Demo and debugging

### H. Glossary

**Authenticator:** Device/software that creates and uses passkeys (e.g., Touch ID)

**Challenge:** Random value used to prevent replay attacks

**Credential:** Public key + metadata stored for authentication

**Platform Authenticator:** Built-in device authenticator (Touch ID, Windows Hello)

**Public Key:** Part of key pair that's safe to share/store on server

**Private Key:** Part of key pair that never leaves device

**Relying Party (RP):** Your application/website

**rpId:** Domain identifier for your app

**Secure Enclave:** Hardware security module on Apple devices

**TPM:** Trusted Platform Module on Windows devices

**WebAuthn:** Web Authentication API standard

**UVPAA:** User Verifying Platform Authenticator Available

---

## Conclusion

You now have a complete, working passkey authentication system that works in both web browsers and Electron desktop applications!

**What You've Built:**
- ✅ Modern passwordless authentication
- ✅ Hardware-backed security
- ✅ Cross-platform support
- ✅ Beautiful, responsive UI
- ✅ Complete documentation

**Next Steps:**
1. Add backend API for production
2. Implement server-side verification
3. Add database storage
4. Deploy to production
5. Add monitoring and logging

**Remember:**
- Current implementation is for **demonstration** only
- Do NOT use localStorage in production
- Always verify assertions server-side
- Use HTTPS in production
- Test on all target platforms

Happy coding! 🚀🔐

---

**Document Version:** 1.0  
**Last Updated:** October 2025  
**Contact:** [Your contact info]  
**License:** MIT

