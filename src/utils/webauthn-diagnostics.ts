/**
 * WebAuthn Diagnostics Utility
 * 
 * Run this in your app to diagnose WebAuthn/Touch ID issues
 */

export async function diagnoseWebAuthn() {
  console.group('🔍 WebAuthn Diagnostics');
  
  try {
    // 1. Check if PublicKeyCredential exists
    const hasPublicKeyCredential = !!window.PublicKeyCredential;
    console.log('1. ✅ PublicKeyCredential API:', hasPublicKeyCredential ? '✅ Available' : '❌ Not Available');
    
    if (!hasPublicKeyCredential) {
      console.error('❌ CRITICAL: WebAuthn API not available');
      console.error('   - Check if running in Electron');
      console.error('   - Check enableWebAuthn: true in webPreferences');
      console.groupEnd();
      return false;
    }
    
    // 2. Check secure context
    const isSecure = window.isSecureContext;
    console.log('2. Secure Context:', isSecure ? '✅ Yes' : '❌ No');
    
    if (!isSecure) {
      console.warn('⚠️  Not a secure context (need HTTPS or localhost)');
    }
    
    // 3. Check user agent (Electron detection)
    const userAgent = navigator.userAgent;
    const isElectron = userAgent.toLowerCase().includes('electron');
    console.log('3. User Agent:', isElectron ? '✅ Electron' : '🌐 Browser');
    console.log('   Full UA:', userAgent);
    
    // 4. Platform Authenticator Availability (THE KEY CHECK!)
    console.log('4. Checking Platform Authenticator...');
    const isAvailable = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    console.log('   Result:', isAvailable ? '✅ AVAILABLE' : '❌ NOT AVAILABLE');
    
    if (!isAvailable) {
      console.error('❌ Platform Authenticator NOT Available!');
      console.group('Possible Reasons:');
      console.log('1. Touch ID not enrolled in System Preferences');
      console.log('2. Electron command line switches not applied (check they are BEFORE app.on("ready"))');
      console.log('3. enableWebAuthn: true not set in webPreferences');
      console.log('4. Permission handler not configured');
      console.log('5. Running in VM or remote desktop');
      console.log('6. macOS version too old (need 10.15+)');
      console.groupEnd();
    } else {
      console.log('✅ SUCCESS! Platform authenticator is available');
      console.log('   Touch ID should work for passkey operations');
    }
    
    // 5. Conditional Mediation (newer feature)
    if (typeof PublicKeyCredential.isConditionalMediationAvailable === 'function') {
      const conditionalAvailable = await PublicKeyCredential.isConditionalMediationAvailable();
      console.log('5. Conditional Mediation:', conditionalAvailable ? '✅ Available' : '❌ Not Available');
    } else {
      console.log('5. Conditional Mediation: ⚠️  Not supported (older browser)');
    }
    
    // 6. Environment info
    console.log('6. Environment:');
    console.log('   Origin:', window.location.origin);
    console.log('   Protocol:', window.location.protocol);
    console.log('   Hostname:', window.location.hostname);
    
    // 7. Summary
    console.group('📊 Summary');
    if (isAvailable) {
      console.log('✅ WebAuthn is fully functional!');
      console.log('✅ You can create and use passkeys');
      console.log('✅ Touch ID will work');
    } else {
      console.error('❌ WebAuthn is NOT working properly');
      console.error('   Review the issues above');
    }
    console.groupEnd();
    
    console.groupEnd();
    return isAvailable;
    
  } catch (error) {
    console.error('❌ Error during diagnostics:', error);
    console.groupEnd();
    return false;
  }
}

// Auto-run diagnostics when imported (can be disabled)
export function autoRunDiagnostics() {
  if (typeof window !== 'undefined') {
    // Run after a short delay to ensure everything is loaded
    setTimeout(() => {
      console.log('🚀 Running WebAuthn diagnostics...');
      diagnoseWebAuthn();
    }, 1000);
  }
}

// Export for manual use
export default diagnoseWebAuthn;

