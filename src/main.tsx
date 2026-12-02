import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { db } from './db/db'

// Nur beim Entwickeln: Datenbank in der Browser-Konsole erreichbar (für Tests mit Beispieldaten).
if (import.meta.env.DEV) (window as unknown as { meinTagDb: typeof db }).meinTagDb = db

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
