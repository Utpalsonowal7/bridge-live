import { createRoot } from 'react-dom/client';
import '@livekit/components-styles';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
