import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProblemsProvider } from './context/ProblemsContext';
import { HomePage } from './pages/HomePage';
import { ProblemPage } from './pages/ProblemPage';

export function App() {
  return (
    <ProblemsProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/problems/:slug" element={<ProblemPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </ProblemsProvider>
  );
}

export default App;
