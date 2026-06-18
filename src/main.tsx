import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './i18n'
import './index.css'

const App = lazy(() => import('./App.tsx'));
const Constructor = lazy(() => import('./Constructor.tsx'));
const Attenuator = lazy(() => import('./Attenuator.tsx'));

const PageLoader = () => (
  <div className="flex h-screen w-screen items-center justify-center bg-dusty-900 dark:bg-midnight-900">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal"></div>
  </div>
);

if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
  document.documentElement.classList.add('dark')
} else {
  document.documentElement.classList.remove('dark')
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/constructor" element={<Constructor />} />
          <Route path="/attenuator" element={<Attenuator />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </React.StrictMode>,
)
