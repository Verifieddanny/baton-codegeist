import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/instrument-sans';
import '@fontsource/caveat/500.css';
import './styles.css';
import App from './App.jsx';
import { enableTheme } from './api.js';

enableTheme();
createRoot(document.getElementById('root')).render(<App />);
