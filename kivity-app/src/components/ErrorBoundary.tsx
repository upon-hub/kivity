import React, { Component, ErrorInfo } from 'react';
import { Box, Button, Typography, Paper, alpha } from '@mui/material';
import { Refresh as RefreshIcon, BugReport as BugIcon } from '@mui/icons-material';
import { errorTracker } from '../services/errorTrackingService';
import { LanguageContext } from '../contexts/LanguageContext';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });

    // Report to error tracking service
    errorTracker.captureComponentError(
      error,
      errorInfo.componentStack || '',
      // You could pass userId here if available from context
      undefined
    );

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('ErrorBoundary caught an error:', error, errorInfo);
    }
  }

  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <LanguageContext.Consumer>
          {(langCtx) => {
            const t = langCtx?.t ?? ((key: string) => key);
            return (
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '100vh',
                  p: 3,
                  bgcolor: '#f5f5f5',
                }}
              >
                <Paper
                  elevation={3}
                  sx={{
                    p: 4,
                    maxWidth: 600,
                    width: '100%',
                    textAlign: 'center',
                    borderRadius: '16px',
                  }}
                >
                  <Box
                    sx={{
                      width: 80,
                      height: 80,
                      borderRadius: '50%',
                      bgcolor: alpha('#EF4444', 0.1),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 3,
                    }}
                  >
                    <BugIcon sx={{ fontSize: 40, color: '#EF4444' }} />
                  </Box>

                  <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
                    {t('error.oops')}
                  </Typography>

                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ mb: 3 }}
                  >
                    {t('error.sorryMessage')}
                  </Typography>

                  {process.env.NODE_ENV === 'development' && this.state.error && (
                    <Paper
                      elevation={0}
                      sx={{
                        p: 2,
                        mb: 3,
                        bgcolor: alpha('#EF4444', 0.05),
                        border: `1px solid ${alpha('#EF4444', 0.2)}`,
                        borderRadius: '8px',
                        textAlign: 'left',
                        maxHeight: 200,
                        overflow: 'auto',
                      }}
                    >
                      <Typography
                        variant="caption"
                        component="pre"
                        sx={{
                          fontFamily: 'monospace',
                          fontSize: '12px',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          m: 0,
                        }}
                      >
                        {this.state.error.toString()}
                        {this.state.errorInfo?.componentStack}
                      </Typography>
                    </Paper>
                  )}

                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                    <Button
                      variant="outlined"
                      startIcon={<RefreshIcon />}
                      onClick={this.handleReset}
                      sx={{ borderRadius: '8px' }}
                    >
                      {t('error.tryAgain')}
                    </Button>
                    <Button
                      variant="contained"
                      startIcon={<RefreshIcon />}
                      onClick={this.handleReload}
                      sx={{
                        borderRadius: '8px',
                        background: 'linear-gradient(135deg, #06B6D4 0%, #8B5CF6 100%)',
                      }}
                    >
                      {t('error.reloadPage')}
                    </Button>
                  </Box>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mt: 3, display: 'block' }}
                  >
                    {t('error.errorId')}{Date.now().toString(36)}
                  </Typography>
                </Paper>
              </Box>
            );
          }}
        </LanguageContext.Consumer>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
