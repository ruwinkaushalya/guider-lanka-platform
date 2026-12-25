import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { AppRoutes } from '@/routes/AppRoutes';
import { processExpiredOffers } from '@/services/mockDatabase';

function App() {
  useEffect(() => {
    // Process expired offers every 60 seconds
    // Runs immediately on mount, then every 60s
    const runExpiryCheck = () => {
      try {
        const rolled = processExpiredOffers();
        if (rolled > 0) {
          console.log(`[Expiry] Auto-rolled ${rolled} expired offer(s) to next guide`);
        }
      } catch (err) {
        console.error('[Expiry] Failed to process expired offers:', err);
      }
    };

    runExpiryCheck(); // Run once on mount
    const interval = setInterval(runExpiryCheck, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '14px',
            borderRadius: '12px',
          },
          success: {
            style: {
              background: '#16A34A',
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#16A34A',
            },
          },
          error: {
            style: {
              background: '#DC2626',
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#DC2626',
            },
          },
        }}
      />
      <AppRoutes />
    </>
  );
}

export default App;
