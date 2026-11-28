
import { Outlet } from 'react-router-dom';

import Header from '../components/Header.jsx';
import Footer from '../components/Footer.jsx';
import SoundToggle from '../components/SoundToggle.jsx';
import { useInterfaceSounds } from '../hooks/useInterfaceSounds.js';
import RouteFocusManager from '../components/RouteFocusManager.jsx';

export default function SiteLayout() {
  const { soundEnabled, toggleSound } = useInterfaceSounds();

  return (
    <>
      <RouteFocusManager />
      
      <Header />

      <Outlet />

      <Footer />

      <SoundToggle
        soundEnabled={soundEnabled}
        onToggle={toggleSound}
      />
    </>
  );
}
