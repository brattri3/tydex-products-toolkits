import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App';
import Constructor from './Constructor';
import Attenuator from './Attenuator';
import { HomePage } from './components/HomePage';
import { ScrollToTop } from './components/ScrollToTop';
import './i18n';
import './index.css';

if (
  localStorage.theme === 'dark' ||
  (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
) {
  document.documentElement.classList.add('dark');
} else {
  document.documentElement.classList.remove('dark');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/broadband" element={<App />} />
        <Route path="/constructor" element={<Constructor />} />
        <Route path="/attenuator" element={<Attenuator />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
