const LOCAL_AGENT_URL = 'http://127.0.0.1:5055';

export interface LocalAgentStatus {
  agent_available: boolean;
  monitoring: boolean;
  mic_name: string;
  custom_sounds: string[];
  volume_reduced: boolean;
  last_detection: string | null;
  last_error: string | null;
}

export interface LocalEnrollResult {
  status: string;
  sound_name: string;
  training_inputs: number;
  profile_path: string;
  available_sounds: string[];
}

async function agentFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${LOCAL_AGENT_URL}${path}`, options);
  } catch {
    throw new Error(
      'EchoSense Desktop Agent is not running on this computer. Install and start the Desktop Agent first.'
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Desktop Agent request failed (${response.status})`);
  }
  return data as T;
}

export const localAgent = {
  getStatus: (): Promise<LocalAgentStatus> => agentFetch<LocalAgentStatus>('/status'),

  startMonitoring: (): Promise<LocalAgentStatus> =>
    agentFetch<LocalAgentStatus>('/monitoring/start', { method: 'POST' }),

  stopMonitoring: (): Promise<LocalAgentStatus> =>
    agentFetch<LocalAgentStatus>('/monitoring/stop', { method: 'POST' }),

  enrollSound: async (soundName: string, samples: Blob[]): Promise<LocalEnrollResult> => {
    const formData = new FormData();
    formData.append('sound_name', soundName);
    samples.forEach((blob, idx) => {
      formData.append('audio', blob, `sample_${idx + 1}.webm`);
    });
    return agentFetch<LocalEnrollResult>('/enroll', {
      method: 'POST',
      body: formData,
    });
  },
};
