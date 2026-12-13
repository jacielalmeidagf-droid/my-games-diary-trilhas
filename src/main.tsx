import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import MyGamesDiary from './MyGamesDiary';
import './style.css';

createRoot(document.getElementById('app')!).render(
    <BrowserRouter>
        <MyGamesDiary />
    </BrowserRouter>,
);
