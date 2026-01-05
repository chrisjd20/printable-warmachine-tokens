import { render } from 'preact';
import { signal, effect } from '@preact/signals';
import { App } from './components/App.jsx';
import { initData, dataReady } from './data.js';
import './styles/global.css';

// Initialize data loading
initData();

// Wait for data to be ready, then render
effect(() => {
  if (dataReady.value) {
    render(<App />, document.getElementById('app'));
  }
});

