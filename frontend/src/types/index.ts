export interface IdentifyRequest {
  email?: string;
  phoneNumber?: string;
}

export interface ConsolidatedContact {
  primaryContatctId: number;
  emails: string[];
  phoneNumbers: string[];
  secondaryContactIds: number[];
}

export interface IdentifyResponse {
  contact: ConsolidatedContact;
}

export interface ApiError {
  error: string;
  message: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: Date;
  request: IdentifyRequest;
  response: ConsolidatedContact;
  isNew: boolean;
}
