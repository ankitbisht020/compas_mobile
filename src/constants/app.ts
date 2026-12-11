import Constants from 'expo-constants';

/** From app.json `version`. Company details, policies and help come from the API. */
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
