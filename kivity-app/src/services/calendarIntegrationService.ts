import { Activity } from '../types/activity';
import { Child } from '../types/child';

export interface CalendarProvider {
  id: 'outlook' | 'google' | 'apple';
  name: string;
  icon: string;
  authUrl?: string;
  isConnected: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  location?: string;
  attendees?: string[];
  reminders?: {
    method: 'email' | 'popup';
    minutes: number;
  }[];
}

export interface CalendarSyncSettings {
  enabled: boolean;
  providers: CalendarProvider[];
  syncDirection: 'import' | 'export' | 'bidirectional';
  conflictResolution: 'kivity_priority' | 'external_priority' | 'manual';
  reminderSync: boolean;
}

// Microsoft Graph API configuration
const MICROSOFT_CONFIG = {
  clientId: process.env.REACT_APP_MICROSOFT_CLIENT_ID || '',
  authority: 'https://login.microsoftonline.com/common',
  redirectUri: `${window.location.origin}/auth/microsoft/callback`,
  scopes: ['https://graph.microsoft.com/calendars.readwrite', 'https://graph.microsoft.com/user.read']
};

// Google Calendar API configuration
const GOOGLE_CONFIG = {
  clientId: process.env.REACT_APP_GOOGLE_CLIENT_ID || '',
  apiKey: process.env.REACT_APP_GOOGLE_API_KEY || '',
  discoveryDoc: 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest',
  scopes: 'https://www.googleapis.com/auth/calendar'
};

/**
 * Calendar Integration Service
 * Handles synchronization with external calendar providers
 */
class CalendarIntegrationService {
  private accessTokens: Map<string, string> = new Map();
  private refreshTokens: Map<string, string> = new Map();

  /**
   * Get available calendar providers
   */
  getAvailableProviders(): CalendarProvider[] {
    return [
      {
        id: 'outlook',
        name: 'Microsoft Outlook',
        icon: '📧',
        authUrl: this.getOutlookAuthUrl(),
        isConnected: this.isProviderConnected('outlook')
      },
      {
        id: 'google',
        name: 'Google Calendar',
        icon: '📅',
        authUrl: this.getGoogleAuthUrl(),
        isConnected: this.isProviderConnected('google')
      },
      {
        id: 'apple',
        name: 'Apple Calendar',
        icon: '🍎',
        isConnected: this.isProviderConnected('apple')
      }
    ];
  }

  /**
   * Check if a provider is connected
   */
  private isProviderConnected(providerId: string): boolean {
    return this.accessTokens.has(providerId) && 
           localStorage.getItem(`${providerId}_refresh_token`) !== null;
  }

  /**
   * Generate Microsoft OAuth URL
   */
  private getOutlookAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: MICROSOFT_CONFIG.clientId,
      response_type: 'code',
      redirect_uri: MICROSOFT_CONFIG.redirectUri,
      scope: MICROSOFT_CONFIG.scopes.join(' '),
      response_mode: 'query'
    });
    
    return `${MICROSOFT_CONFIG.authority}/oauth2/v2.0/authorize?${params.toString()}`;
  }

  /**
   * Generate Google OAuth URL
   */
  private getGoogleAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: GOOGLE_CONFIG.clientId,
      redirect_uri: `${window.location.origin}/auth/google/callback`,
      scope: GOOGLE_CONFIG.scopes,
      response_type: 'code',
      access_type: 'offline',
      prompt: 'consent'
    });
    
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /**
   * Connect to Outlook Calendar
   */
  async connectOutlook(authCode: string): Promise<boolean> {
    try {
      const tokenResponse = await fetch(`${MICROSOFT_CONFIG.authority}/oauth2/v2.0/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: MICROSOFT_CONFIG.clientId,
          scope: MICROSOFT_CONFIG.scopes.join(' '),
          code: authCode,
          redirect_uri: MICROSOFT_CONFIG.redirectUri,
          grant_type: 'authorization_code'
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange code for token');
      }

      const tokens = await tokenResponse.json();
      
      // Store tokens securely
      this.accessTokens.set('outlook', tokens.access_token);
      localStorage.setItem('outlook_refresh_token', tokens.refresh_token);
      localStorage.setItem('outlook_token_expires', (Date.now() + tokens.expires_in * 1000).toString());

      return true;
    } catch (error) {
      console.error('Error connecting to Outlook:', error);
      return false;
    }
  }

  /**
   * Connect to Google Calendar
   */
  async connectGoogle(authCode: string): Promise<boolean> {
    try {
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: GOOGLE_CONFIG.clientId,
          code: authCode,
          redirect_uri: `${window.location.origin}/auth/google/callback`,
          grant_type: 'authorization_code'
        })
      });

      if (!tokenResponse.ok) {
        throw new Error('Failed to exchange code for token');
      }

      const tokens = await tokenResponse.json();
      
      // Store tokens securely
      this.accessTokens.set('google', tokens.access_token);
      localStorage.setItem('google_refresh_token', tokens.refresh_token);
      localStorage.setItem('google_token_expires', (Date.now() + tokens.expires_in * 1000).toString());

      return true;
    } catch (error) {
      console.error('Error connecting to Google Calendar:', error);
      return false;
    }
  }

  /**
   * Export Kivity activity to Outlook Calendar
   */
  async exportToOutlook(activity: Activity, child: Child): Promise<boolean> {
    try {
      const accessToken = await this.getValidAccessToken('outlook');
      if (!accessToken) {
        throw new Error('No valid Outlook access token');
      }

      const event = this.convertActivityToOutlookEvent(activity, child);
      
      const response = await fetch('https://graph.microsoft.com/v1.0/me/events', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event)
      });

      if (!response.ok) {
        throw new Error(`Failed to create Outlook event: ${response.statusText}`);
      }

      const createdEvent = await response.json();
      console.log('Successfully exported to Outlook:', createdEvent.id);
      
      return true;
    } catch (error) {
      console.error('Error exporting to Outlook:', error);
      return false;
    }
  }

  /**
   * Export Kivity activity to Google Calendar
   */
  async exportToGoogle(activity: Activity, child: Child): Promise<boolean> {
    try {
      const accessToken = await this.getValidAccessToken('google');
      if (!accessToken) {
        throw new Error('No valid Google access token');
      }

      const event = this.convertActivityToGoogleEvent(activity, child);
      
      const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event)
      });

      if (!response.ok) {
        throw new Error(`Failed to create Google Calendar event: ${response.statusText}`);
      }

      const createdEvent = await response.json();
      console.log('Successfully exported to Google Calendar:', createdEvent.id);
      
      return true;
    } catch (error) {
      console.error('Error exporting to Google Calendar:', error);
      return false;
    }
  }

  /**
   * Convert Kivity activity to Outlook event format
   */
  private convertActivityToOutlookEvent(activity: Activity, child: Child): any {
    const startDateTime = new Date(`${activity.date}T${activity.startTime}`);
    const endDateTime = new Date(`${activity.date}T${activity.endTime}`);

    return {
      subject: `${activity.title} - ${child.name}`,
      body: {
        contentType: 'HTML',
        content: `
          <div style="font-family: Arial, sans-serif;">
            <h3>${activity.title}</h3>
            <p><strong>Child:</strong> ${child.name}</p>
            ${activity.location ? `<p><strong>Location:</strong> ${activity.location}</p>` : ''}
            ${activity.notes ? `<p><strong>Notes:</strong> ${activity.notes}</p>` : ''}
            <hr>
            <p><em>Created by Kivity App</em></p>
          </div>
        `
      },
      start: {
        dateTime: startDateTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      end: {
        dateTime: endDateTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      location: {
        displayName: activity.location || ''
      },
      categories: ['Kivity', 'Children Activities'],
      reminderMinutesBeforeStart: 30,
      isReminderOn: true
    };
  }

  /**
   * Convert Kivity activity to Google Calendar event format
   */
  private convertActivityToGoogleEvent(activity: Activity, child: Child): any {
    const startDateTime = new Date(`${activity.date}T${activity.startTime}`);
    const endDateTime = new Date(`${activity.date}T${activity.endTime}`);

    return {
      summary: `${activity.title} - ${child.name}`,
      description: `
Child: ${child.name}
${activity.location ? `Location: ${activity.location}\n` : ''}
${activity.notes ? `Notes: ${activity.notes}\n` : ''}

Created by Kivity App
      `.trim(),
      start: {
        dateTime: startDateTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      end: {
        dateTime: endDateTime.toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
      },
      location: activity.location || '',
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 30 },
          { method: 'popup', minutes: 15 }
        ]
      },
      colorId: '2' // Green color for children activities
    };
  }

  /**
   * Get valid access token (refresh if needed)
   */
  private async getValidAccessToken(provider: string): Promise<string | null> {
    const currentToken = this.accessTokens.get(provider);
    const expiresAt = localStorage.getItem(`${provider}_token_expires`);
    
    // Check if token is still valid
    if (currentToken && expiresAt && Date.now() < parseInt(expiresAt)) {
      return currentToken;
    }

    // Try to refresh token
    const refreshToken = localStorage.getItem(`${provider}_refresh_token`);
    if (!refreshToken) {
      return null;
    }

    try {
      const newToken = await this.refreshAccessToken(provider, refreshToken);
      if (newToken) {
        this.accessTokens.set(provider, newToken);
        return newToken;
      }
    } catch (error) {
      console.error(`Error refreshing ${provider} token:`, error);
    }

    return null;
  }

  /**
   * Refresh access token
   */
  private async refreshAccessToken(provider: string, refreshToken: string): Promise<string | null> {
    try {
      let tokenUrl = '';
      let body: URLSearchParams;

      if (provider === 'outlook') {
        tokenUrl = `${MICROSOFT_CONFIG.authority}/oauth2/v2.0/token`;
        body = new URLSearchParams({
          client_id: MICROSOFT_CONFIG.clientId,
          scope: MICROSOFT_CONFIG.scopes.join(' '),
          refresh_token: refreshToken,
          grant_type: 'refresh_token'
        });
      } else if (provider === 'google') {
        tokenUrl = 'https://oauth2.googleapis.com/token';
        body = new URLSearchParams({
          client_id: GOOGLE_CONFIG.clientId,
          refresh_token: refreshToken,
          grant_type: 'refresh_token'
        });
      } else {
        throw new Error(`Unsupported provider: ${provider}`);
      }

      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body
      });

      if (!response.ok) {
        throw new Error('Failed to refresh token');
      }

      const tokens = await response.json();
      
      // Update stored tokens
      localStorage.setItem(`${provider}_token_expires`, (Date.now() + tokens.expires_in * 1000).toString());
      
      return tokens.access_token;
    } catch (error) {
      console.error(`Error refreshing ${provider} token:`, error);
      return null;
    }
  }

  /**
   * Disconnect a calendar provider
   */
  async disconnectProvider(provider: string): Promise<void> {
    this.accessTokens.delete(provider);
    localStorage.removeItem(`${provider}_refresh_token`);
    localStorage.removeItem(`${provider}_token_expires`);
  }

  /**
   * Bulk export activities to external calendars
   */
  async bulkExportActivities(
    activities: Activity[], 
    children: Child[], 
    providers: string[]
  ): Promise<{ success: number; failed: number; errors: string[] }> {
    const results = { success: 0, failed: 0, errors: [] as string[] };

    for (const activity of activities) {
      const child = children.find(c => c.id === activity.childId);
      if (!child) continue;

      for (const provider of providers) {
        try {
          let exported = false;
          
          if (provider === 'outlook') {
            exported = await this.exportToOutlook(activity, child);
          } else if (provider === 'google') {
            exported = await this.exportToGoogle(activity, child);
          }

          if (exported) {
            results.success++;
          } else {
            results.failed++;
            results.errors.push(`Failed to export "${activity.title}" to ${provider}`);
          }
        } catch (error) {
          results.failed++;
          results.errors.push(`Error exporting "${activity.title}" to ${provider}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
    }

    return results;
  }

  /**
   * Generate ICS (iCalendar) content for mobile calendar import
   */
  generateICSContent(activities: Activity[], children: Child[]): string {
    const formatICSDate = (date: Date): string => {
      return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    };
    
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Kivity App//Family Activity Manager//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Kivity Family Activities',
      'X-WR-CALDESC:Family activities and schedules from Kivity App'
    ];
    
    activities.forEach(activity => {
      const child = children.find(c => c.id === activity.childId);
      if (!child) return;
      
      const startDateTime = new Date(`${activity.date}T${activity.startTime}`);
      const endDateTime = new Date(`${activity.date}T${activity.endTime}`);
      const createdAt = new Date();
      
      icsLines.push(...[
        'BEGIN:VEVENT',
        `UID:kivity-${activity.id}@kivity.app`,
        `DTSTART:${formatICSDate(startDateTime)}`,
        `DTEND:${formatICSDate(endDateTime)}`,
        `DTSTAMP:${formatICSDate(createdAt)}`,
        `SUMMARY:${activity.title} - ${child.name}`,
        `DESCRIPTION:Child: ${child.name}${activity.location ? `\nLocation: ${activity.location}` : ''}${activity.notes ? `\nNotes: ${activity.notes}` : ''}\n\nCreated by Kivity App - https://kivity.app`,
        activity.location ? `LOCATION:${activity.location}` : '',
        `CATEGORIES:${child.name},Children Activities,Kivity`,
        'STATUS:CONFIRMED',
        'TRANSP:OPAQUE',
        'BEGIN:VALARM',
        'TRIGGER:-PT30M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Reminder: Activity starts in 30 minutes',
        'END:VALARM',
        'END:VEVENT'
      ].filter(line => line.length > 0));
    });
    
    icsLines.push('END:VCALENDAR');
    return icsLines.join('\r\n');
  }

  /**
   * Download ICS file for mobile import
   */
  downloadICSFile(activities: Activity[], children: Child[], filename: string = 'kivity_activities.ics'): void {
    const icsContent = this.generateICSContent(activities, children);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Create mobile-friendly share URLs for popular calendar apps
   */
  createMobileShareUrls(activity: Activity, child: Child): {
    google: string;
    outlook: string;
    apple: string;
    ics: string;
  } {
    const startDateTime = new Date(`${activity.date}T${activity.startTime}`);
    const endDateTime = new Date(`${activity.date}T${activity.endTime}`);
    
    // Format for Google Calendar URL
    const formatGoogleDate = (date: Date): string => {
      return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    };
    
    // Google Calendar URL
    const googleUrl = new URL('https://calendar.google.com/calendar/render');
    googleUrl.searchParams.set('action', 'TEMPLATE');
    googleUrl.searchParams.set('text', `${activity.title} - ${child.name}`);
    googleUrl.searchParams.set('dates', `${formatGoogleDate(startDateTime)}/${formatGoogleDate(endDateTime)}`);
    googleUrl.searchParams.set('details', `Child: ${child.name}${activity.location ? `\nLocation: ${activity.location}` : ''}${activity.notes ? `\nNotes: ${activity.notes}` : ''}\n\nCreated by Kivity App`);
    if (activity.location) {
      googleUrl.searchParams.set('location', activity.location);
    }
    
    // Outlook.com URL
    const outlookUrl = new URL('https://outlook.live.com/calendar/0/deeplink/compose');
    outlookUrl.searchParams.set('subject', `${activity.title} - ${child.name}`);
    outlookUrl.searchParams.set('startdt', startDateTime.toISOString());
    outlookUrl.searchParams.set('enddt', endDateTime.toISOString());
    outlookUrl.searchParams.set('body', `Child: ${child.name}${activity.location ? `\nLocation: ${activity.location}` : ''}${activity.notes ? `\nNotes: ${activity.notes}` : ''}\n\nCreated by Kivity App`);
    if (activity.location) {
      outlookUrl.searchParams.set('location', activity.location);
    }
    
    // Apple Calendar (webcal protocol for iOS)
    const icsContent = this.generateICSContent([activity], [child]);
    const icsBlob = new Blob([icsContent], { type: 'text/calendar' });
    const icsUrl = URL.createObjectURL(icsBlob);
    
    return {
      google: googleUrl.toString(),
      outlook: outlookUrl.toString(),
      apple: icsUrl.replace('blob:', 'webcal://kivity.app/calendar/'),
      ics: icsUrl
    };
  }

  /**
   * Detect mobile platform and provide appropriate calendar integration
   */
  getMobileCalendarIntegration(activity: Activity, child: Child): {
    platform: 'ios' | 'android' | 'desktop';
    primaryAction: string;
    secondaryActions: string[];
    urls: { google: string; outlook: string; apple: string; ics: string };
  } {
    const userAgent = navigator.userAgent;
    const urls = this.createMobileShareUrls(activity, child);
    
    if (/iPad|iPhone|iPod/.test(userAgent)) {
      return {
        platform: 'ios',
        primaryAction: 'Add to Apple Calendar',
        secondaryActions: ['Add to Google Calendar', 'Download .ics File'],
        urls
      };
    } else if (/Android/.test(userAgent)) {
      return {
        platform: 'android',
        primaryAction: 'Add to Google Calendar',
        secondaryActions: ['Add to Outlook', 'Download .ics File'],
        urls
      };
    } else {
      return {
        platform: 'desktop',
        primaryAction: 'Download .ics File',
        secondaryActions: ['Add to Google Calendar', 'Add to Outlook'],
        urls
      };
    }
  }
}

// Export singleton instance
export const calendarIntegrationService = new CalendarIntegrationService();
export default calendarIntegrationService; 