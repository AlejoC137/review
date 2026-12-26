import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import './i18n'; // Import i18n configuration

import { Provider } from 'react-redux';
import { store } from './store';
import { MediaServerProvider } from './context/MediaServerContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <MediaServerProvider>
        <App />
      </MediaServerProvider>
    </Provider>
  </React.StrictMode>,
)
