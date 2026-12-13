import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { StudentShell, ConsoleShell, Guard, useMe } from '@/components/shells';
import Landing from '@/pages/landing';
import { LoginPage, SignupPage } from '@/pages/auth';
import HomePage from '@/pages/home';
import TicketsPage from '@/pages/tickets';
import { PaymentReturnPage, PaymentMockPage } from '@/pages/payment';
import QueuePage from '@/pages/queue';
import CheckinPage from '@/pages/checkin';
import HistoryPage from '@/pages/history';
import DispatchPage from '@/pages/staff/dispatch';
import ScanPage from '@/pages/staff/scan';
import DashboardPage from '@/pages/admin/dashboard';
import StopsPage from '@/pages/admin/stops';
import RoutesPage from '@/pages/admin/routes';
import VehiclesPage from '@/pages/admin/vehicles';
import SettingsPage from '@/pages/admin/settings';
import { PaymentsPage, AuditPage } from '@/pages/admin/logs';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 5_000 } },
});

const ADMIN = ['ADMIN'];
const DISPATCH = ['DISPATCHER', 'ADMIN'];
const SCAN = ['CONDUCTOR', 'DISPATCHER', 'ADMIN'];

function StudentHome() {
  const { data } = useMe();
  return <StudentShell>{data && <HomePage user={data} />}</StudentShell>;
}
const S = (C: () => ReactNode) => () => <StudentShell><C /></StudentShell>;
const C = (roles: string[], P: () => ReactNode) => () => <ConsoleShell roles={roles}><P /></ConsoleShell>;

const R0 = S(TicketsPage);
const R1 = S(PaymentReturnPage);
const R2 = S(QueuePage);
const R3 = S(CheckinPage);
const R4 = S(HistoryPage);
const R5 = C(DISPATCH, DispatchPage);
const R6 = C(SCAN, ScanPage);
const R7 = C(ADMIN, DashboardPage);
const R8 = C(ADMIN, StopsPage);
const R9 = C(ADMIN, RoutesPage);
const R10 = C(ADMIN, VehiclesPage);
const R11 = C(ADMIN, SettingsPage);
const R12 = C(ADMIN, PaymentsPage);
const R13 = C(ADMIN, AuditPage);

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/login" component={LoginPage} />
        <Route path="/signup" component={SignupPage} />
        <Route path="/home" component={StudentHome} />
        <Route path="/tickets" component={R0} />
        <Route path="/payment/return" component={R1} />
        <Route path="/payment/mock">{() => <Guard roles={['STUDENT']}>{() => <PaymentMockPage />}</Guard>}</Route>
        <Route path="/queue" component={R2} />
        <Route path="/checkin" component={R3} />
        <Route path="/history" component={R4} />
        <Route path="/staff/dispatch" component={R5} />
        <Route path="/staff/scan" component={R6} />
        <Route path="/admin/dashboard" component={R7} />
        <Route path="/admin/stops" component={R8} />
        <Route path="/admin/routes" component={R9} />
        <Route path="/admin/vehicles" component={R10} />
        <Route path="/admin/settings" component={R11} />
        <Route path="/admin/payments" component={R12} />
        <Route path="/admin/audit" component={R13} />
        <Route component={NotFound} />
      </Switch>
    </RoutedErrorBoundary>
  );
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
