import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App.jsx';
import { BrowserRouter } from 'react-router';
import { PrimeReactProvider } from 'primereact/api';
import 'primeflex/primeflex.css';
import 'primereact/resources/primereact.css';
import 'primereact/resources/themes/arya-blue/theme.css';
import 'primeicons/primeicons.css';
import './index.css';
createRoot(document.getElementById('root')).render(
	// <StrictMode>
	<BrowserRouter>
		<PrimeReactProvider>
			<App />
		</PrimeReactProvider>
	</BrowserRouter>
	// </StrictMode>
);
