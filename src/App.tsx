import React, { useState, useEffect } from "react";
import {
  Wrench,
  Sparkles,
  Layers,
  Terminal,
  Activity,
  Cpu,
  RefreshCw,
  Sliders,
  ChevronRight,
  Database,
  FileCode,
} from "lucide-react";
import {
  LoginUser,
  DeviceInfo,
  WorkOrder,
  MaintState,
  LiveTelemetryLog,
} from "./types";
import {
  INITIAL_LOGIN_USER,
  INITIAL_DEVICE_INFO,
  getInitialWorkOrder,
  getInitialMaintState,
} from "./data";
import PDAMockup from "./components/PDAMockup";
import ShowcaseLanding from "./components/ShowcaseLanding";

export default function App() {
  // Master states
  const [loginUser] = useState<LoginUser>(INITIAL_LOGIN_USER);
  const [deviceInfo] = useState<DeviceInfo>(INITIAL_DEVICE_INFO);
  const [workOrder, setWorkOrder] = useState<WorkOrder>(getInitialWorkOrder());
  const [maintState, setMaintState] = useState<MaintState>(getInitialMaintState());
  const [activeScreen, setActiveScreen] = useState<string>("home");

  // Server state key detection
  const [isAiKeyConfigured, setIsAiKeyConfigured] = useState(false);

  // Check backend configuration
  useEffect(() => {
    async function checkConfig() {
      try {
        const response = await fetch("/api/config");
        const data = await response.json();
        setIsAiKeyConfigured(data.hasGeminiKey);
      } catch (e) {
        console.error("Failed to query API config status:", e);
      }
    }
    checkConfig();
  }, []);

  // Live telemetry logging bank
  const [telemetryLogs, setTelemetryLogs] = useState<LiveTelemetryLog[]>([
    {
      timestamp: new Date().toLocaleTimeString(),
      sender: "SYSTEM",
      message: "半导体封测产线设备智校 PDA 调试网道载入完毕。",
    },
    {
      timestamp: new Date().toLocaleTimeString(),
      sender: "SYSTEM",
      message: "等待生产二维码 QMA-10 激活触发扫码事件...",
    },
  ]);

  const addTelemetry = (
    sender: "SYSTEM" | "PDA" | "OPERATOR" | "MAINT" | "AI",
    message: string,
    action?: string,
    details?: string
  ) => {
    setTelemetryLogs((prev) => [
      ...prev,
      {
        timestamp: new Date().toLocaleTimeString(),
        sender,
        message,
        action,
        details,
      },
    ]);
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col font-sans">


      {/* MAIN TWO-PANEL GRID LAYOUT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* LEFT COLUMN: GORGEOUS IN-HAND RUGGED PDA EMULATOR (5 COLUMNS ON DESKTOP) */}
        <div className="col-span-1 lg:col-span-5 flex flex-col items-center justify-center">


          <div className="relative w-full flex justify-center">
            {/* Soft decorative neon glow behind the phone mockup */}
            <div className="absolute inset-x-0 top-12 bottom-12 bg-blue-500/5 rounded-[48px] blur-3xl pointer-events-none scale-90" />
            
            <PDAMockup
              loginUser={loginUser}
              deviceInfo={deviceInfo}
              workOrder={workOrder}
              setWorkOrder={setWorkOrder}
              maintState={maintState}
              setMaintState={setMaintState}
              activeScreen={activeScreen}
              setActiveScreen={setActiveScreen}
              addTelemetry={addTelemetry}
            />
          </div>
        </div>

        {/* RIGHT COLUMN: PROFESSIONAL MARKETING PRESENTATION LANDING PANEL & CONSOLE DECK */}
        <div className="col-span-1 lg:col-span-7 h-full flex flex-col justify-start">
          <ShowcaseLanding
            workOrder={workOrder}
            maintState={maintState}
            activeScreen={activeScreen}
            setActiveScreen={setActiveScreen}
            telemetryLogs={telemetryLogs}
            setTelemetryLogs={setTelemetryLogs}
            addTelemetry={addTelemetry}
            isAiKeyConfigured={isAiKeyConfigured}
          />
        </div>
      </main>


    </div>
  );
}
