export interface LoginUser {
  id: string;
  name: string;
}

export interface DeviceInfo {
  device_code: string;
  model: string;
  area: string;
  process: string;
  alarm_text: string;
}

export interface WorkOrder {
  id: string;
  device_code: string;
  area: string;
  process: string;
  alarm_code: string;
  alarm_text: string;
  fault_area: string;
  problem_type: string;
  description: string;
  report_photo: string;
  repair_photo: string;
  repair_desc: string;
  repair_time: string;
  finish_time: string;
  production_confirmed: boolean;
  submitted: boolean;
  finished: boolean;
  other_problem_photos: string[];
  no_repair_desc: string;
  no_repair_photos: string[];
}

export interface FeedbackItem {
  step?: number;
  text: string;
  photo: string;
  time: string;
}

export interface GuideStep {
  title: string;
  position: string;
  fault: string;
  desc: string;
  details: string[];
  count: number;
}

export interface MaintState {
  current_step: number;
  selected_step: number;
  problem_step: number;
  feedbacks: FeedbackItem[];
  photos: string[];
  completed_steps: number[];
}

export interface LiveTelemetryLog {
  timestamp: string;
  sender: "SYSTEM" | "PDA" | "OPERATOR" | "MAINT" | "AI";
  message: string;
  action?: string;
  details?: string;
}
