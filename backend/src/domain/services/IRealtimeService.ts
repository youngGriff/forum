import { RealtimeMessage } from '../types/RealtimeMessage';

export interface IRealtimeService {
  send(data: RealtimeMessage): Promise<void>;
}
