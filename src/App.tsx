/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import {
  AuthModal,
  ErrorBoundary,
  GlobalSearchModal,
  OfflineIndicator,
  ToastStack,
} from './components/common/UI';
import { AppShell } from './components/layout/AppShell';
import { AdminView } from './components/views/AdminView';
import { AgendaBookingsView } from './components/views/AgendaBookingsView';
import { AirportView } from './components/views/AirportView';
import { ClassifiedsView } from './components/views/ClassifiedsView';
import { CommunityView } from './components/views/CommunityView';
import { DiningView } from './components/views/DiningView';
import { EssentialsView } from './components/views/EssentialsView';
import { EventsView } from './components/views/EventsView';
import { ExploreView } from './components/views/ExploreView';
import { HomeView } from './components/views/HomeView';
import { ProfileView } from './components/views/ProfileView';
import { ProvidersView } from './components/views/ProvidersView';
import { SupportView } from './components/views/SupportView';
import { TransportView } from './components/views/TransportView';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';

const ViewRouter: React.FC = () => {
  const { view } = useApp();
  switch (view) {
    case 'inicio':
      return <HomeView />;
    case 'explorar':
      return <ExploreView />;
    case 'transportes':
      return <TransportView />;
    case 'aeroporto':
      return <AirportView />;
    case 'gastronomia':
      return <DiningView />;
    case 'prestadores':
      return <ProvidersView />;
    case 'reservas':
      return <AgendaBookingsView />;
    case 'avisos':
      return <CommunityView />;
    case 'classificados':
      return <ClassifiedsView />;
    case 'eventos':
      return <EventsView />;
    case 'essenciais':
      return <EssentialsView />;
    case 'atendimento':
      return <SupportView />;
    case 'perfil':
      return <ProfileView />;
    case 'admin':
      return <AdminView />;
    default:
      return <HomeView />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppProvider>
          <AppShell>
            <ViewRouter />
          </AppShell>
          <AuthModal />
          <GlobalSearchModal />
          <OfflineIndicator />
          <ToastStack />
        </AppProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
