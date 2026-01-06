import React, { useState, useEffect } from 'react';
import { Box, Button, Typography, Paper, List, ListItem, ListItemText, Alert } from '@mui/material';

interface SafariDebugInfo {
  userAgent: string;
  isSafari: boolean;
  isIOS: boolean;
  screenSize: string;
  windowSize: string;
  documentReadyState: string;
  serviceWorkerSupport: boolean;
  localStorageSize: number;
  timestamp: string;
}

const SafariDebugTool: React.FC = () => {
  const [debugInfo, setDebugInfo] = useState<SafariDebugInfo | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);

  const collectDebugInfo = (): SafariDebugInfo => {
    const userAgent = window.navigator.userAgent;
    const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
    const isIOS = /iPad|iPhone|iPod/.test(userAgent);
    
    let localStorageSize = 0;
    try {
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          localStorageSize += localStorage[key].length;
        }
      }
    } catch (e) {
      localStorageSize = -1;
    }

    return {
      userAgent,
      isSafari,
      isIOS,
      screenSize: `${window.screen.width}x${window.screen.height}`,
      windowSize: `${window.innerWidth}x${window.innerHeight}`,
      documentReadyState: document.readyState,
      serviceWorkerSupport: 'serviceWorker' in navigator,
      localStorageSize,
      timestamp: new Date().toISOString()
    };
  };

  const clearAllCaches = async () => {
    setClearingCache(true);
    try {
      // Clear localStorage
      localStorage.clear();
      
      // Clear sessionStorage
      sessionStorage.clear();
      
      // Clear IndexedDB (if supported)
      if ('indexedDB' in window) {
        try {
          const databases = await indexedDB.databases();
          await Promise.all(databases.map(db => {
            if (db.name) {
              return new Promise((resolve, reject) => {
                const deleteReq = indexedDB.deleteDatabase(db.name!);
                deleteReq.onsuccess = () => resolve(true);
                deleteReq.onerror = () => reject(deleteReq.error);
              });
            }
          }));
        } catch (e) {
          console.warn('Could not clear IndexedDB:', e);
        }
      }
      
      // Clear service worker cache
      if ('serviceWorker' in navigator) {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map(registration => registration.unregister()));
        } catch (e) {
          console.warn('Could not unregister service workers:', e);
        }
      }
      
      // Clear cache storage
      if ('caches' in window) {
        try {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
        } catch (e) {
          console.warn('Could not clear cache storage:', e);
        }
      }
      
      setCacheCleared(true);
      console.log('[Safari Debug] All caches cleared successfully');
    } catch (error) {
      console.error('[Safari Debug] Error clearing caches:', error);
    } finally {
      setClearingCache(false);
    }
  };

  useEffect(() => {
    setDebugInfo(collectDebugInfo());
  }, []);

  const refreshInfo = () => {
    setDebugInfo(collectDebugInfo());
  };

  return (
    <Box sx={{ p: 3, maxWidth: 800, margin: '0 auto' }}>
      <Typography variant="h4" gutterBottom>
        Safari Debug Tool
      </Typography>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        This tool helps diagnose blank screen issues on Safari/iPhone by providing system information and clearing caches.
      </Alert>

      {debugInfo && (
        <Paper sx={{ p: 2, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            System Information
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText 
                primary="User Agent" 
                secondary={debugInfo.userAgent}
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Browser Detection" 
                secondary={`Safari: ${debugInfo.isSafari ? 'Yes' : 'No'} | iOS: ${debugInfo.isIOS ? 'Yes' : 'No'}`}
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Screen & Window Size" 
                secondary={`Screen: ${debugInfo.screenSize} | Window: ${debugInfo.windowSize}`}
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Document State" 
                secondary={debugInfo.documentReadyState}
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Service Worker Support" 
                secondary={debugInfo.serviceWorkerSupport ? 'Supported' : 'Not Supported'}
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Local Storage Size" 
                secondary={debugInfo.localStorageSize === -1 ? 'Access Denied' : `${debugInfo.localStorageSize} characters`}
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary="Timestamp" 
                secondary={debugInfo.timestamp}
              />
            </ListItem>
          </List>
        </Paper>
      )}

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button 
          variant="outlined" 
          onClick={refreshInfo}
          disabled={clearingCache}
        >
          Refresh Info
        </Button>
        
        <Button 
          variant="contained" 
          color="warning"
          onClick={clearAllCaches}
          disabled={clearingCache}
        >
          {clearingCache ? 'Clearing...' : 'Clear All Caches'}
        </Button>
        
        <Button 
          variant="contained" 
          color="primary"
          onClick={() => window.location.reload()}
          disabled={clearingCache}
        >
          Reload Page
        </Button>
      </Box>

      {cacheCleared && (
        <Alert severity="success" sx={{ mt: 3 }}>
          All caches have been cleared successfully. Please reload the page to see if the issue is resolved.
        </Alert>
      )}

      <Box sx={{ mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Safari Troubleshooting Steps
        </Typography>
        <Typography variant="body2" component="div">
          <ol>
            <li>Clear all caches using the button above</li>
            <li>Check browser console for any JavaScript errors</li>
            <li>Ensure JavaScript is enabled in Safari settings</li>
            <li>Try disabling Safari's "Prevent Cross-Site Tracking"</li>
            <li>Clear Safari's website data: Settings → Safari → Clear History and Website Data</li>
            <li>Try opening the app in Private Browsing mode</li>
            <li>Update Safari/iOS to the latest version</li>
          </ol>
        </Typography>
      </Box>
    </Box>
  );
};

export default SafariDebugTool; 