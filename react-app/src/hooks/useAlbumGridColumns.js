
import { useEffect, useState } from 'react';

export function getAlbumGridColumns(width) {
  if (width >= 1400) return 8;
  if (width >= 1024) return 7;
  if (width >= 700) return 4;
  if (width >= 480) return 3;
  return 2;
}

export default function useAlbumGridColumns() {
  const [columns, setColumns] = useState(() => {
    if (typeof window === 'undefined') return 8;

    return getAlbumGridColumns(window.innerWidth);
  });

  useEffect(() => {
    function handleResize() {
      const nextColumns = getAlbumGridColumns(
        window.innerWidth
      );

      setColumns(nextColumns);
    }

    window.addEventListener('resize', handleResize);

    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return columns;
}
