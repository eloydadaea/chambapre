export type ThemePreference = 'light' | 'dark' | 'system';
export type AlertsChannel = 'email' | 'whatsapp' | 'both';
export type TargetPracticeType = 'pre' | 'pro' | 'ambas';
export type AuthProviderType = 'email' | 'google' | 'local';

export interface AuthUser {
  id: string;
  email: string;
  provider: AuthProviderType;
}

export interface UserProfile {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  career: string;
  cycle: string;
  university: string;
  targetType: TargetPracticeType;
  linkedinUrl: string;
  themePreference: ThemePreference;
  alertsEnabled: boolean;
  alertsChannel: AlertsChannel;
  updatedAt: string;
}

export type UserProfileUpdate = Partial<
  Omit<UserProfile, 'id' | 'email' | 'updatedAt'>
>;
