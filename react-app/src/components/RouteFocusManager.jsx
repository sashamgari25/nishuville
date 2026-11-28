
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function RouteFocusManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const heading = document.querySelector('main h1');

    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }, [pathname]);

  return null;
}
