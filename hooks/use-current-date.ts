import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useCurrentDate() {
  const [currentDate, setCurrentDate] = useState(() => new Date());

  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout>;

    const scheduleMidnightRefresh = (now = new Date()) => {
      clearTimeout(midnightTimer);
      const nextDay = new Date(now);
      nextDay.setHours(24, 0, 1, 0);
      midnightTimer = setTimeout(() => {
        const refreshedDate = new Date();
        setCurrentDate(refreshedDate);
        scheduleMidnightRefresh(refreshedDate);
      }, Math.max(1_000, nextDay.getTime() - now.getTime()));
    };

    scheduleMidnightRefresh();
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const refreshedDate = new Date();
      setCurrentDate(refreshedDate);
      scheduleMidnightRefresh(refreshedDate);
    });

    return () => {
      clearTimeout(midnightTimer);
      appStateSubscription.remove();
    };
  }, []);

  return currentDate;
}
