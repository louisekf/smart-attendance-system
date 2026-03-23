import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from 'react-oidc-context'
import './index.css'
import App from './App.jsx'
import { Toaster } from "@/components/ui/sonner"

const cognitoAuthConfig = {
  authority    : 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_aogafaHu4',
  client_id    : '1kt8cv995ijeojcm6aa3rv8i27',
  redirect_uri : 'http://localhost:5173',
  response_type: 'code',
  scope        : 'openid email',
  onSigninCallback: () => {
    window.history.replaceState({}, document.title, '/')
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider {...cognitoAuthConfig}>
      <BrowserRouter>
        <App />
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>
)