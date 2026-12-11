import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { CommandPaletteProvider } from './context/CommandPaletteContext';
import { ProblemsProvider } from './context/ProblemsContext';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProblemPage } from './pages/ProblemPage';

export function App() {
  return (
    <ErrorBoundary>
      <ProblemsProvider>
        <CommandPaletteProvider>
          <BrowserRouter>
            <Layout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/problems/:slug" element={<ProblemPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </CommandPaletteProvider>
      </ProblemsProvider>
    </ErrorBoundary>
  );
}

export default App;
