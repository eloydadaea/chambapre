import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { AuthProvider } from './context/AuthContext';
import { PlanProvider } from './context/PlanContext';
import { ThemeProvider } from './context/ThemeContext';
import { AlertsPage } from './pages/AlertsPage';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { InternshipDetailPage } from './pages/InternshipDetailPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { TermsPage } from './pages/TermsPage';
import { captureAttributionFromUrl } from './utils/tracking';

const AdminPage = lazy(() => import('./pages/AdminPage'));
const CvAnalyzerPage = lazy(() => import('./pages/CvAnalyzerPage'));
const PlansPage = lazy(() => import('./pages/PlansPage'));
const InterviewPage = lazy(() => import('./pages/InterviewPage'));
const MyChambaPage = lazy(() => import('./pages/MyChambaPage'));
const LinkedinPage = lazy(() => import('./pages/LinkedinPage'));
const LinksPage = lazy(() => import('./pages/LinksPage'));
const GuidePage = lazy(() => import('./pages/GuidePage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const QuizzesPage = lazy(() => import('./pages/QuizzesPage'));
const PublishPage = lazy(() => import('./pages/PublishPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

function RouteLoadingFallback() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <div className="h-80 rounded-3xl bg-white/70 border border-[#E7DFD1] animate-pulse" />
    </main>
  );
}

export default function App() {
  useEffect(() => {
    captureAttributionFromUrl();
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <PlanProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-[#FAF6EE] text-[#1C1917]">
              <Navbar />
              <div className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/practica/:slug" element={<InternshipDetailPage />} />
                  <Route path="/alertas" element={<AlertsPage />} />
                  <Route path="/ingresar" element={<AuthPage initialMode="login" />} />
                  <Route path="/registro" element={<AuthPage initialMode="register" />} />
                  <Route
                    path="/perfil"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <ProfilePage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/analizador-cv"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <CvAnalyzerPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/planes"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <PlansPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/entrevistas"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <InterviewPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/mi-chamba"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <MyChambaPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/linkedin"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <LinkedinPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/links"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <LinksPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/guia-practicante"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <GuidePage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/recursos"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <ResourcesPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/pruebas"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <QuizzesPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path="/publicar"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <PublishPage />
                      </Suspense>
                    }
                  />
                  <Route path="/terminos" element={<TermsPage />} />
                  <Route path="/privacidad" element={<PrivacyPage />} />
                  <Route
                    path="/admin"
                    element={
                      <Suspense fallback={<RouteLoadingFallback />}>
                        <AdminPage />
                      </Suspense>
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
              <Footer />
              <PwaInstallBanner />
            </div>
          </BrowserRouter>
        </PlanProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
