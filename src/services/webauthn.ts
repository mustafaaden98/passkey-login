import type { 
  PasskeyCredential
} from '../types/webauthn';

/**
 * WebAuthn Service for Passkey Registration and Authentication
 * 
 * This service provides methods to:
 * 1. Check WebAuthn support and platform authenticator availability
 * 2. Register new passkeys
 * 3. Authenticate with existing passkeys
 * 4. Manage credentials in local storage (for demo purposes)
 */

class WebAuthnService {
  private readonly STORAGE_KEY = 'passkey_credentials';
  
  /**
   * Get the relying party ID based on environment
   * For Electron apps, this needs to be a valid domain
   */
  private getRpId(): string {
    // Check if running in Electron
    const isElectron = navigator.userAgent.toLowerCase().includes('electron');
    
    if (isElectron) {
      // For Electron, use a fixed domain identifier
      // This should be your app's unique identifier
      return 'localhost';  // or 'your-app-name.local'
    }
    
    // For web browsers, use the actual hostname
    return window.location.hostname || 'localhost';
  }

  /**
   * Check if WebAuthn is supported and platform authenticator is available
   */
  async isSupported(): Promise<boolean> {
    try {
      // Check if WebAuthn API is available
      if (!window.PublicKeyCredential) {
        console.log('WebAuthn API not supported');
        return false;
      }

      // Check if platform authenticator (like Touch ID, Face ID, Windows Hello) is available
      const isUVPAA = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!isUVPAA) {
        console.log('Platform authenticator not available');
        return false;
      }

      // Additional check for cross-platform authenticator
      const isCrossPlatformAvailable = await PublicKeyCredential.isConditionalMediationAvailable();
      console.log('Cross-platform authenticator available:', isCrossPlatformAvailable);

      console.log('WebAuthn and platform authenticator are supported');
      return true;
    } catch (error) {
      console.error('Error checking WebAuthn support:', error);
      return false;
    }
  }

  /**
   * Generate a random challenge for WebAuthn operations
   */
  private generateChallenge(): ArrayBuffer {
    const challenge = new Uint8Array(32);
    window.crypto.getRandomValues(challenge);
    return challenge.buffer;
  }

  /**
   * Convert ArrayBuffer to base64 string
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Convert base64 string to ArrayBuffer
   */
  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  /**
   * Register a new passkey for a user
   * 
   * @param userEmail - User's email address
   * @param userName - User's display name
   * @returns Promise<PasskeyCredential> - The registered credential
   */
  async registerPasskey(userEmail: string, userName: string): Promise<PasskeyCredential> {
    try {
      console.log('Starting passkey registration for:', userEmail);

      // Generate a random challenge
      const challenge = this.generateChallenge();

      // Create user ID from email (in real app, this would come from server)
      const userId = new TextEncoder().encode(userEmail);

       // Prepare registration options
       const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
         challenge: challenge,
         rp: {
           name: 'Passkey Demo App',
           id: this.getRpId(),
         },
         user: {
           id: userId,
           name: userEmail,
           displayName: userName,
         },
         pubKeyCredParams: [
           { type: 'public-key', alg: -7 },  // ES256
           { type: 'public-key', alg: -257 }, // RS256
         ],
         authenticatorSelection: {
           authenticatorAttachment: 'platform',
           userVerification: 'required',
           residentKey: 'required',
         },
         timeout: 60000, // 60 seconds
         attestation: 'direct',
       };

      console.log('Calling navigator.credentials.create...');
      console.log('Registration options:', publicKeyCredentialCreationOptions);
      
      // Create the credential using WebAuthn API
      const credential = await navigator.credentials.create({
        publicKey: publicKeyCredentialCreationOptions
      }) as PublicKeyCredential;

      if (!credential) {
        throw new Error('Failed to create credential');
      }

      console.log('Credential created successfully:', credential);

       // Extract credential data
       const response = credential.response as AuthenticatorAttestationResponse;
       const credentialId = this.arrayBufferToBase64(credential.rawId);
       const publicKey = this.arrayBufferToBase64(response.getPublicKey()!);

      // Create credential object for storage
      const passkeyCredential: PasskeyCredential = {
        id: credentialId,
        publicKey: publicKey,
        counter: 0,
        user: {
          id: userEmail,
          name: userEmail,
          displayName: userName,
        },
        registeredAt: Date.now(),
      };

      // Store credential locally (in real app, this would be sent to server)
      this.storeCredential(passkeyCredential);

      console.log('Passkey registered successfully');
      return passkeyCredential;

    } catch (error) {
      console.error('Error during passkey registration:', error);
      
      // Handle specific WebAuthn errors
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          throw new Error('Registration was cancelled or not allowed');
        } else if (error.name === 'NotSupportedError') {
          throw new Error('Passkey registration is not supported on this device');
        } else if (error.name === 'SecurityError') {
          throw new Error('Security error during registration');
        }
      }
      
      throw new Error(`Registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Authenticate using an existing passkey
   * 
   * @param userEmail - User's email to find the credential
   * @returns Promise<boolean> - Authentication success
   */
  async authenticateWithPasskey(userEmail: string): Promise<boolean> {
    try {
      console.log('Starting passkey authentication for:', userEmail);

      // Get stored credentials for the user
      const credentials = this.getStoredCredentials();
      const userCredential = credentials.find(cred => cred.user.id === userEmail);

      if (!userCredential) {
        throw new Error('No passkey found for this user. Please register first.');
      }

      // Generate a random challenge
      const challenge = this.generateChallenge();

       // Prepare authentication options
       const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
         challenge: challenge,
         allowCredentials: [
           {
             id: this.base64ToArrayBuffer(userCredential.id),
             type: 'public-key',
             transports: ['internal'],
           },
         ],
         timeout: 60000, // 60 seconds
         userVerification: 'required',
         rpId: this.getRpId(),
       };

      console.log('Calling navigator.credentials.get...');
      console.log('Authentication options:', publicKeyCredentialRequestOptions);

      // Get the assertion using WebAuthn API
      const assertion = await navigator.credentials.get({
        publicKey: publicKeyCredentialRequestOptions
      }) as PublicKeyCredential;

      if (!assertion) {
        throw new Error('Failed to get assertion');
      }

      console.log('Authentication successful:', assertion);

      // Update credential counter (in real app, this would be verified on server)
      userCredential.counter++;
      this.updateCredential(userCredential);

      console.log('Passkey authentication successful');
      return true;

    } catch (error) {
      console.error('Error during passkey authentication:', error);
      
      // Handle specific WebAuthn errors
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          throw new Error('Authentication was cancelled or not allowed');
        } else if (error.name === 'NotSupportedError') {
          throw new Error('Passkey authentication is not supported on this device');
        } else if (error.name === 'SecurityError') {
          throw new Error('Security error during authentication');
        }
      }
      
      throw new Error(`Authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get all stored credentials for a user
   */
  getStoredCredentials(): PasskeyCredential[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading stored credentials:', error);
      return [];
    }
  }

  /**
   * Store a credential in local storage
   */
  private storeCredential(credential: PasskeyCredential): void {
    try {
      const credentials = this.getStoredCredentials();
      credentials.push(credential);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(credentials));
      console.log('Credential stored successfully');
    } catch (error) {
      console.error('Error storing credential:', error);
      throw new Error('Failed to store credential');
    }
  }

  /**
   * Update an existing credential
   */
  private updateCredential(credential: PasskeyCredential): void {
    try {
      const credentials = this.getStoredCredentials();
      const index = credentials.findIndex(cred => cred.id === credential.id);
      if (index !== -1) {
        credentials[index] = credential;
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(credentials));
        console.log('Credential updated successfully');
      }
    } catch (error) {
      console.error('Error updating credential:', error);
    }
  }

  /**
   * Check if a user has registered passkeys
   */
  hasPasskeyForUser(userEmail: string): boolean {
    const credentials = this.getStoredCredentials();
    return credentials.some(cred => cred.user.id === userEmail);
  }

  /**
   * Delete a passkey for a user
   */
  deletePasskeyForUser(userEmail: string): void {
    try {
      const credentials = this.getStoredCredentials();
      const filteredCredentials = credentials.filter(cred => cred.user.id !== userEmail);
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filteredCredentials));
      console.log('Passkey deleted for user:', userEmail);
    } catch (error) {
      console.error('Error deleting passkey:', error);
    }
  }

  /**
   * Test biometric prompt (for debugging)
   */
  async testBiometricPrompt(): Promise<boolean> {
    try {
      console.log('Testing biometric prompt...');
      
      // Create a simple test credential to trigger biometric prompt
      const challenge = this.generateChallenge();
      const userId = new TextEncoder().encode('test@example.com');
      
      const testOptions: PublicKeyCredentialCreationOptions = {
        challenge: challenge,
        rp: {
          name: 'Biometric Test',
          id: this.getRpId(),
        },
        user: {
          id: userId,
          name: 'test@example.com',
          displayName: 'Test User',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'required',
        },
        timeout: 30000,
        attestation: 'direct',
      };

      console.log('Test options:', testOptions);
      
      const credential = await navigator.credentials.create({
        publicKey: testOptions
      }) as PublicKeyCredential;

      if (credential) {
        console.log('Biometric test successful!');
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Biometric test failed:', error);
      return false;
    }
  }
}

// Export a singleton instance
export const webauthnService = new WebAuthnService();
export default webauthnService;
