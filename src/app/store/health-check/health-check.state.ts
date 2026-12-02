export const HEALTH_CHECK_FEATURE_KEY = 'healthCheck';

export interface HealthCheckState {
  checking: boolean;
}

export const initialHealthCheckState: HealthCheckState = {
  checking: false,
};
