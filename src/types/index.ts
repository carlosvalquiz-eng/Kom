export type ActionType = 'shortcut' | 'media' | 'app' | 'command' | 'link';
export type MetricType = 'ram_percent' | 'cpu_percent';
export type WidgetType =
  | 'clock'
  | 'weather'
  | 'clock_weather'
  | 'sys_stats'
  | 'social'
  | 'calendar'
  | 'gmail'
  | 'notes'
  | 'mascot'
  | 'photo'
  | 'embed';

export interface MonitorConfig {
  metricType: MetricType;
  intervalMs: number;
}

export interface WidgetConfig {
  city?: string;
  showSeconds?: boolean;
  imageUrl?: string;
  embedUrl?: string;
  socialPlatform?: 'youtube' | 'tiktok' | 'instagram' | 'twitch';
  socialHandle?: string;
  socialApiKey?: string;
  socialFollowers?: string;
  socialViews?: string;
  calendarIcsUrl?: string;
  gmailEndpoint?: string;
  notesItems?: string[];
}

export interface ButtonConfig {
  id: string;
  label: string;
  showLabel?: boolean;
  icon: string;
  emoji?: string;
  backgroundColor: string;
  actionType: ActionType;
  buttonKind?: 'action' | 'monitor' | 'mascot' | 'widget';
  widgetType?: WidgetType;
  widgetConfig?: WidgetConfig;
  buttonStyle?: 'elgato' | 'solid';
  monitorConfig?: MonitorConfig;
  shortcutValue?: string;
  mediaAction?: string;
  appPath?: string;
  commandValue?: string;
  linkUrl?: string;
  iconSizing?: 'normal' | 'cover' | 'contain' | 'fill';
  colSpan?: 1 | 2 | 3;
  rowSpan?: 1 | 2;
  genshinFrame?: number;
}

export interface Page {
  id: string;
  name?: string;
  buttons: ButtonConfig[];
}

export interface Layout {
  rows: number;
  cols: number;
  buttons: ButtonConfig[];
  pages?: Page[];
  theme?: string;
}

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface InstalledApp {
  name: string;
  path: string;
  icon?: string;
  publisher?: string;
}

export interface WSMessage {
  type: 'auth' | 'ping' | 'pong' | 'press' | 'sync_layout' | 'toast' | 'metric_update' | 'device_info' | 'auth_failed';
  payload?: any;
}
