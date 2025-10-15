import { useState, useEffect } from 'react'
import './App.css'
import webauthnService from './services/webauthn'
import { diagnoseWebAuthn } from './utils/webauthn-diagnostics'

function App() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isPasskeySupported, setIsPasskeySupported] = useState(false)
  const [hasPasskey, setHasPasskey] = useState(false)
  const [showPasskeyOptions, setShowPasskeyOptions] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('')

  // Run diagnostics on mount (only in development)
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log('🔍 Running WebAuthn diagnostics...');
      diagnoseWebAuthn();
    }
  }, []);

  // Check WebAuthn support and existing passkeys on component mount
  useEffect(() => {
    const checkSupport = async () => {
      const supported = await webauthnService.isSupported()
      setIsPasskeySupported(supported)
      
      if (supported && email) {
        const hasExistingPasskey = webauthnService.hasPasskeyForUser(email)
        setHasPasskey(hasExistingPasskey)
      }
    }
    
    checkSupport()
  }, [email])

  // Update passkey status when email changes
  useEffect(() => {
    if (email && isPasskeySupported) {
      const hasExistingPasskey = webauthnService.hasPasskeyForUser(email)
      setHasPasskey(hasExistingPasskey)
    } else {
      setHasPasskey(false)
    }
  }, [email, isPasskeySupported])

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage(text)
    setMessageType(type)
    setTimeout(() => {
      setMessage('')
      setMessageType('')
    }, 5000)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    
    // Simulate login process
    setTimeout(() => {
      console.log('Login attempt:', { email, password })
      setIsLoading(false)
      showMessage('Login successful!', 'success')
      // Here you would typically handle the actual login logic
    }, 1000)
  }

  const handlePasskeyRegistration = async () => {
    if (!email) {
      showMessage('Please enter your email first', 'error')
      return
    }

    setIsLoading(true)
    setMessage('')

    try {
      console.log('Starting passkey registration...')
      const credential = await webauthnService.registerPasskey(email, email.split('@')[0])
      console.log('Passkey registered:', credential)
      
      setHasPasskey(true)
      showMessage('Passkey registered successfully! You can now use it to sign in.', 'success')
    } catch (error) {
      console.error('Passkey registration failed:', error)
      showMessage(error instanceof Error ? error.message : 'Passkey registration failed', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasskeyLogin = async () => {
    if (!email) {
      showMessage('Please enter your email first', 'error')
      return
    }

    setIsLoading(true)
    setMessage('')

    try {
      console.log('Starting passkey authentication...')
      const success = await webauthnService.authenticateWithPasskey(email)
      
      if (success) {
        console.log('Passkey authentication successful')
        showMessage('Passkey authentication successful! Welcome back!', 'success')
        // Here you would typically handle the successful login
      }
    } catch (error) {
      console.error('Passkey authentication failed:', error)
      showMessage(error instanceof Error ? error.message : 'Passkey authentication failed', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const handleTestBiometric = async () => {
    setIsLoading(true)
    setMessage('')

    try {
      console.log('Testing biometric prompt...')
      const success = await webauthnService.testBiometricPrompt()
      
      if (success) {
        showMessage('Biometric test successful! Your device supports biometric authentication.', 'success')
      } else {
        showMessage('Biometric test failed. Check console for details.', 'error')
      }
    } catch (error) {
      console.error('Biometric test failed:', error)
      showMessage(error instanceof Error ? error.message : 'Biometric test failed', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>Welcome Back</h1>
        <p className="login-subtitle">Please sign in to your account</p>
        
        {/* Message Display */}
        {message && (
          <div className={`message ${messageType}`}>
            {message}
          </div>
        )}

        {/* WebAuthn Support Status */}
        {!isPasskeySupported && (
          <div className="warning-message">
            ⚠️ Passkeys are not supported on this device/browser
          </div>
        )}

        {/* Biometric Test Button */}
        {isPasskeySupported && (
          <div className="test-section">
            <button
              type="button"
              onClick={handleTestBiometric}
              className="test-button"
              disabled={isLoading}
            >
              🧪 Test Biometric Prompt
            </button>
            <p className="test-info">
              Click this to test if your device's biometric authentication works
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>
          
          <button 
            type="submit" 
            className="login-button"
            disabled={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Passkey Options */}
        {isPasskeySupported && email && (
          <div className="passkey-section">
            <div className="divider">
              <span>or</span>
            </div>
            
            {hasPasskey ? (
              <div className="passkey-options">
                <button
                  type="button"
                  onClick={handlePasskeyLogin}
                  className="passkey-button"
                  disabled={isLoading}
                >
                  🔐 Sign in with Passkey
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasskeyOptions(!showPasskeyOptions)}
                  className="passkey-toggle"
                >
                  {showPasskeyOptions ? 'Hide' : 'Show'} Passkey Options
                </button>
              </div>
            ) : (
              <div className="passkey-options">
                <button
                  type="button"
                  onClick={handlePasskeyRegistration}
                  className="passkey-button register"
                  disabled={isLoading}
                >
                  🔐 Create Passkey
                </button>
                <p className="passkey-info">
                  Create a passkey for faster, more secure sign-ins using your device's biometric authentication
                </p>
              </div>
            )}

            {showPasskeyOptions && hasPasskey && (
              <div className="passkey-management">
                <button
                  type="button"
                  onClick={handlePasskeyRegistration}
                  className="passkey-button register"
                  disabled={isLoading}
                >
                  🔄 Update Passkey
                </button>
                <button
                  type="button"
                  onClick={() => {
                    webauthnService.deletePasskeyForUser(email)
                    setHasPasskey(false)
                    showMessage('Passkey deleted successfully', 'success')
                  }}
                  className="passkey-button delete"
                  disabled={isLoading}
                >
                  🗑️ Delete Passkey
                </button>
              </div>
            )}
          </div>
        )}

        {/* Passkey Info */}
        {isPasskeySupported && !email && (
          <div className="passkey-info-section">
            <p className="passkey-info">
              💡 Enter your email to see passkey options
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
