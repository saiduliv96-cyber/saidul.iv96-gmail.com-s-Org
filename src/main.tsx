import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Register Service Worker for 100% offline PWA execution
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('আই.ভি টেইলার্স: নতুন আপডেট উপলব্ধ');
  },
  onOfflineReady() {
    console.log('আই.ভি টেইলার্স: সম্পূর্ণ অফলাইনে ব্যবহারের জন্য প্রস্তুত');
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

