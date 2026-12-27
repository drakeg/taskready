import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/source-serif-4'
import './styles.css'
import App from './App.jsx'
import PackPage from './PackPage.jsx'

createRoot(document.getElementById('root')).render(location.pathname.startsWith('/pack/') ? <PackPage /> : <App />)
