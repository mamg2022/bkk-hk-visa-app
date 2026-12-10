import { useEffect, useState } from 'react'
import Home from './Home'
import Admin from './admin/Admin'

// Hash routing: #/ = customer, #/admin = admin  (GitHub Pages မှာ refresh လုပ်လည်း ပြဿနာမရှိ)
export default function App() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const on = () => { setHash(window.location.hash); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash.startsWith('#/admin') ? <Admin /> : <Home />
}
