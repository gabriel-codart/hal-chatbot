import 'react';
import { BrowserRouter } from 'react-router-dom';

import UserRoutes from './routes';

import './style.css';

function App() {
  return (
    <BrowserRouter>
      <UserRoutes />
    </BrowserRouter>
  )
}

export default App;
