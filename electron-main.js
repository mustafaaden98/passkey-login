// Electron Main Process Configuration for Passkey Support
const { app, BrowserWindow, session } = require('electron');
const path = require('path');

/**
 * IMPORTANT: Electron configuration for WebAuthn/Passkey support
 * 
 * This configuration ensures that passkeys work correctly in your Electron app
 */

// ⭐ CRITICAL: Enable experimental features for WebAuthn
// MUST BE BEFORE app.on('ready') or any other app events!
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-features', 'WebAuthenticationTouchIdAuthenticator');

// Additional switches for macOS Touch ID support
if (process.platform === 'darwin') {
  app.commandLine.appendSwitch('enable-features', 'WebAuthenticationGetAssertionFeaturePolicy');
}

console.log('✅ Electron configured for WebAuthn/Passkey support');
console.log('Platform:', process.platform);
console.log('Electron version:', process.versions.electron);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      // CRITICAL: Enable node integration for accessing platform authenticators
      nodeIntegration: false,
      
      // CRITICAL: Enable context isolation for security
      contextIsolation: true,
      
      // CRITICAL: Enable WebAuthn support
      enableWebAuthn: true,
      
      // Preload script if you need IPC communication
      // preload: path.join(__dirname, 'preload.js'),
      
      // Allow insecure content (for development only)
      // Remove this in production
      webSecurity: true,
    },
  });

  // Load your React app
  // In development, this might be http://localhost:5173 (Vite default)
  // In production, this would be your built files
  
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  // Log when page is loaded to verify WebAuthn setup
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('✅ Page loaded, WebAuthn should be available');
    console.log('Check DevTools console for WebAuthn diagnostics');
  });

  // CRITICAL: Configure session for WebAuthn
  session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    // Set the origin to localhost for WebAuthn
    callback({
      requestHeaders: {
        ...details.requestHeaders,
        'Origin': 'http://localhost',
      },
    });
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// CRITICAL: Configure app security before ready
app.on('ready', () => {
  // Set permissions for WebAuthn
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    console.log('Permission requested:', permission);
    
    // Grant permission for WebAuthn-related requests
    if (permission === 'publickey-credentials-get' || 
        permission === 'publickey-credentials-create') {
      callback(true);
    } else {
      callback(false);
    }
  });

  createWindow();
});

// Quit when all windows are closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
