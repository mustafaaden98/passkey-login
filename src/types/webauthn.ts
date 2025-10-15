// WebAuthn TypeScript types and interfaces

export interface PasskeyCredential {
  id: string;
  publicKey: string;
  counter: number;
  user: {
    id: string;
    name: string;
    displayName: string;
  };
  registeredAt: number;
}

export interface RegistrationOptions {
  challenge: BufferSource;
  rp: {
    name: string;
    id: string;
  };
  user: {
    id: BufferSource;
    name: string;
    displayName: string;
  };
  pubKeyCredParams: Array<{
    type: 'public-key';
    alg: number;
  }>;
  authenticatorSelection: {
    authenticatorAttachment: 'platform';
    userVerification: 'required';
    residentKey: 'required';
  };
  timeout: number;
  attestation: AttestationConveyancePreference;
}

export interface AuthenticationOptions {
  challenge: BufferSource;
  allowCredentials: Array<{
    id: BufferSource;
    type: 'public-key';
    transports: AuthenticatorTransport[];
  }>;
  timeout: number;
  userVerification: UserVerificationRequirement;
  rpId: string;
}

export interface WebAuthnError extends Error {
  name: string;
  message: string;
}
