import React, {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import './editor.css';
import {App} from './app.jsx';

createRoot(document.getElementById('app')).render(<StrictMode><App/></StrictMode>);
