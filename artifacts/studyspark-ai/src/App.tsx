import { type ReactNode } from 'react';
import { useAuth } from '@clerk/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DashboardPage } from '@/pages/dashboard';
import { FlashcardsPage } from '@/pages/flashcards';
import { LoginPage, SignupPage } from '@/pages/auth';
import { NewPathwayPage } from '@/pages/new-pathway';
import { PathwayPage } from '@/pages/pathway';
import { QuizPage } from '@/pages/quiz';
import { TutorPage } from '@/pages/tutor';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';

const queryClient = new QueryClient();

function Home() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900">
          Replit Agent is building...
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Your app will appear here once it's ready.
        </p>
      </div>
    </div>
  );
}

function Router() {
  const { isLoaded, isSignedIn } = useAuth();
  const [location] = useLocation();
  if (!isLoaded) return <div className="min-h-screen bg-[hsl(var(--background))]" />;
  if (location === '/login') return <LoginPage />;
  if (location === '/signup') return <SignupPage />;
  if (!isSignedIn) return <LoginPage />;
  return <RoutedErrorBoundary>
    <Switch>
      <Route path="/" component={DashboardPage} />
      <Route path="/pathway/new" component={NewPathwayPage} />
      <Route path="/pathway/:pathwayId" component={PathwayPage} />
      <Route path="/flashcards/:deckId" component={FlashcardsPage} />
      <Route path="/quiz/:quizId" component={QuizPage} />
      <Route path="/tutor/:pathwayId" component={TutorPage} />
      <Route component={NotFound} />
    </Switch>
  </RoutedErrorBoundary>;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
