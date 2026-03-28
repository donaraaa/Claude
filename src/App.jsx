import { useState } from 'react'
import { useAppData } from './hooks/useAppData.js'
import Onboarding from './components/Onboarding.jsx'
import Layout from './components/Layout.jsx'
import Dashboard from './components/Dashboard.jsx'
import Spending from './components/Spending.jsx'
import Assets from './components/Assets.jsx'
import Forecast from './components/Forecast.jsx'
import Settings from './components/Settings.jsx'

export default function App() {
  const data = useAppData()
  const [page, setPage] = useState('dashboard')

  if (!data.profile?.onboardingComplete) {
    return (
      <Onboarding
        onComplete={(profileData) => data.updateProfile(profileData)}
      />
    )
  }

  const pageProps = {
    ...data,
    setPage,
    profile: data.profile,
  }

  return (
    <Layout page={page} setPage={setPage} profile={data.profile}>
      {page === 'dashboard' && <Dashboard {...pageProps} />}
      {page === 'spending' && <Spending {...pageProps} />}
      {page === 'assets' && <Assets {...pageProps} />}
      {page === 'forecast' && <Forecast {...pageProps} />}
      {page === 'settings' && <Settings {...pageProps} />}
    </Layout>
  )
}
