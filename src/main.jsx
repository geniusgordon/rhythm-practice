import React, {StrictMode, useEffect, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {mountLegacyEditor} from './legacy-editor.js';

function LegacyEditor() {
  const host=useRef(null);
  useEffect(()=>mountLegacyEditor(host.current),[]);
  return <div ref={host} data-react-editor-host=""/>;
}

createRoot(document.getElementById('app')).render(<StrictMode><LegacyEditor/></StrictMode>);
