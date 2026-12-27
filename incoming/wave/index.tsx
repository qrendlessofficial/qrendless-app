
import React from 'react';
import ReactDOM from 'react-dom/client';
import * as ReactDomLegacy from 'react-dom';
import App from './App';

// Shim findDOMNode for older libraries that haven't updated for React 19
const findDOMNodeShim = (instance: unknown) => {
  if (!instance) return null;
  if (instance instanceof HTMLElement) return instance;
  // Try to find the DOM node if it's a component instance
  // This is a best-effort shim
  const inst = instance as { host?: HTMLElement, stateNode?: HTMLElement };
  return inst.host || inst.stateNode || null;
};

const legacy = ReactDomLegacy as unknown as { findDOMNode?: (instance: unknown) => HTMLElement | null, default?: { findDOMNode?: (instance: unknown) => HTMLElement | null } };

if (!legacy.findDOMNode) {
  legacy.findDOMNode = findDOMNodeShim;
}

// Also try to shim the default export if it exists
if (!legacy.default) {
  legacy.default = legacy as typeof legacy;
}

if (legacy.default && !legacy.default.findDOMNode) {
  legacy.default.findDOMNode = findDOMNodeShim;
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
