import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import BoardRoom from './components/BoardRoom';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/board/:roomId" element={<BoardRoom />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
