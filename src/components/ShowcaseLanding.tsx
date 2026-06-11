import React, { useState, useEffect, useRef } from "react";
import {
  Cpu,
  Tv,
  Database,
  Terminal,
  FileCode,
  Activity,
  ArrowRight,
  TrendingUp,
  Sliders,
  CheckCircle,
  HelpCircle,
  AlertTriangle,
  Layers,
  Wrench,
  BookOpen,
} from "lucide-react";
import { WorkOrder, MaintState, LiveTelemetryLog } from "../types";

interface ShowcaseLandingProps {
  workOrder: WorkOrder;
  maintState: MaintState;
  activeScreen: string;
  setActiveScreen: (scr: string) => void;
  telemetryLogs: LiveTelemetryLog[];
  setTelemetryLogs: React.Dispatch<React.SetStateAction<LiveTelemetryLog[]>>;
  addTelemetry: (
    sender: "SYSTEM" | "PDA" | "OPERATOR" | "MAINT" | "AI",
    msg: string,
    action?: string,
    details?: string
  ) => void;
  isAiKeyConfigured: boolean;
}

export default function ShowcaseLanding({
  workOrder,
  maintState,
  activeScreen,
  setActiveScreen,
  telemetryLogs,
  setTelemetryLogs,
  addTelemetry,
  isAiKeyConfigured,
}: ShowcaseLandingProps) {
  const [activeTab, setActiveTab] = useState<"telemetry" | "analytics">("telemetry");

  // Code mapping comparison snippets
  const codeSnippets = {
    python: `class Guide(Screen):
    def build(self):
        steps = sorted_steps()
        # 原因排序
        reason_rank = format_reason_rank(steps)
        # 1.已解决(红色)；2.未解决(绿色)；3.选中(蓝)
        for idx, step in enumerate(steps, 1):
            done_set = set(STATE.get("completed_steps", []))
            completed = idx in done_set
            is_problem = (idx == STATE.get("problem_step", 0))
            if is_problem:
                bg = (1.00, 0.88, 0.88, 1) # 红色
                mark = "■"
            elif completed:
                bg = (0.90, 0.97, 0.90, 1) # 绿色
                mark = "☑"
            else:
                bg = (1, 1, 1, 1)          # 白色
    
    def open_ai_assistant(self, *_):
        # 启动 be_ai_assistant 外部套壳 python
        launch_be_ai_assistant(self.manager, "guide")`,
    react: `// 在 React / TypeScript 中，使用动态原子状态进行解构与组合
export default function PDAGuideScreen({ maintState, setMaintState }) {
  const steps = RAW_STEPS.sort((a,b) => b.count - a.count); // 核心主因自动置顶排序
  
  return (
    <div className="space-y-3">
      {steps.map((step, idx) => {
        const stepNo = idx + 1;
        const isCompleted = maintState.completed_steps.includes(stepNo);
        const isProblem = maintState.problem_step === stepNo;
        
        return (
          <div className={cn(
            "p-3 rounded-xl border-2 transition-all",
            isProblem ? "bg-rose-950/20 border-rose-500 text-rose-200" :
            isCompleted ? "bg-emerald-950/20 border-emerald-500 text-slate-300" : 
            "bg-slate-900/40 border-slate-800"
          )}>
            <span className="font-mono text-lg">{isProblem ? "■" : isCompleted ? "☑" : "◻"}</span>
            <p>步骤 {stepNo}: {step.title}</p>
          </div>
        );
      })}
    </div>
  );
}`,
  };

  return (
    <div className="flex-1 flex flex-col space-y-5 lg:space-y-6">
      {/* Grid Tabs: Dynamic Logging, Code Comparison & Metrics Dashboard */}
      <div className="flex-1 flex flex-col bg-white border border-slate-200 rounded-3xl overflow-hidden min-h-[380px] shadow-sm">
        {/* Tab Headers */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-3 gap-2">
          {[
            { id: "telemetry", text: "调试操作台", icon: Terminal },
            { id: "analytics", text: "智慧封测车间看板", icon: Activity },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-t-2 ${
                activeTab === tab.id
                  ? "bg-white border-blue-600 text-blue-600 font-extrabold shadow-sm"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.text}
            </button>
          ))}
        </div>

        {/* Tab Content Panels */}
        <div className="flex-1 flex flex-col p-5 overflow-y-auto bg-white">
          {activeTab === "telemetry" && (
            /* ========================================================
               TAB 1: TELEMETRY STREAM & REMOTE SIMULATOR CONTROLS
               ======================================================== */
            <div className="flex-1 flex flex-col space-y-5">
              {/* Remote control desk jumper */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-[11px] font-bold text-slate-500 font-mono tracking-wider uppercase flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-blue-600" />
                    演示中枢快捷键 (DEMO REMOTE CONTROL DECK)
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono">免扫码快速跳跃</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {[
                    { text: "🔌 1. 报修表单", target: "report_form", desc: "主控申报" },
                    { text: "📥 2. 维修工程师单", target: "maint_detail", desc: "排异研判" },
                    { text: "🔧 3. 5步智检向导", target: "guide", desc: "卡扣调试" },
                    { text: "🤝 4. 生产代表放行", target: "prod_confirm_detail", desc: "复测释锁" },
                  ].map((btn, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setActiveScreen(btn.target);
                        addTelemetry("SYSTEM", `通过演示中枢遥控跳跃至 [${btn.text}] 平面`, "DEMO_MAGIC");
                      }}
                      className={`p-2.5 rounded-xl text-[11px] font-bold text-left border transition-all flex flex-col justify-between ${
                        activeScreen === btn.target
                          ? "bg-blue-50 border-blue-600 text-blue-700 font-extrabold shadow-sm"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-350 hover:bg-slate-50"
                      }`}
                    >
                      <span>{btn.text}</span>
                      <span className="text-[8px] font-mono text-slate-400 leading-none mt-1">{btn.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Config state monitor database */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center font-bold text-[9px] ${isAiKeyConfigured ? "bg-emerald-500 text-white" : "bg-purple-600 text-white animate-pulse"}`}>
                    AI
                  </span>
                  <div>
                    <span className="font-bold text-slate-700 font-sans">
                      {isAiKeyConfigured ? "Gemini 3.5 AI 诊断模型：在线" : "Gemini 3.5：本地专家离线模式"}
                    </span>
                    <p className="text-[10px] text-slate-500 font-sans mt-0.5">
                      {isAiKeyConfigured
                        ? "支持无尘车间超写实诊断及向导智能问答，参数极度拟合"
                        : "可在 Settings > Secrets 中配置 GEMINI_API_KEY 以解锁完整智慧大脑"}
                    </p>
                  </div>
                </div>

                <div className="text-[10px] text-slate-600 font-mono bg-white px-2.5 py-1.5 rounded-xl border border-slate-250 shadow-sm">
                  📄 工单号: {workOrder.id} | 状态: {workOrder.finished ? "已完成" : workOrder.submitted ? "处理中" : "待处理"}
                </div>
              </div>
            </div>
          )}



          {activeTab === "analytics" && (
            /* ========================================================
               TAB 3: INTEGRATED INDUSTRIAL WORKSHOP TELEMETRY MONITOR
               ======================================================== */
            <div className="flex-1 flex flex-col space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Metric 1: Air gas pressure */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm">
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                    <span>Cylinder Gas Pressure</span>
                    <span className="text-emerald-600 font-bold">稳定</span>
                  </div>
                  <div className="my-2.5">
                    <span className="text-2xl font-black font-mono text-slate-850">0.58 Mpa</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full w-[82%]" />
                  </div>
                  <p className="text-[9px] text-slate-400 font-sans mt-2">打标气缸行程主控压力门槛: 0.5Mpa</p>
                </div>

                {/* Metric 2: Vision ROI Lens Temp */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm">
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                    <span>VISION Lens Lens Temp</span>
                    <span className="text-emerald-600 font-bold">良好</span>
                  </div>
                  <div className="my-2.5">
                    <span className="text-2xl font-black font-mono text-slate-850">32.6 °C</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full w-[45%]" />
                  </div>
                  <p className="text-[9px] text-slate-400 font-sans mt-2">精密制像CCD防抖镜头防温极限: 45°C</p>
                </div>

                {/* Metric 3: Machine Yield OEE */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm">
                  <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                    <span>Machine Yield OEE</span>
                    <span className="text-[#a55eed] font-bold">运行良好</span>
                  </div>
                  <div className="my-2.5">
                    <span className="text-2xl font-black font-mono text-slate-850">92.4 %</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-[#a55eed] h-full w-[92.4%]" />
                  </div>
                  <p className="text-[9px] text-slate-400 font-sans mt-2">设备稼动指标 OEE 合格门槛: 85%</p>
                </div>
              </div>

              {/* Bar-chart mapping using styled nested div blocks */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700 font-sans">
                    设备历史故障点频次分布 (QMA-10 // 年累计 // 封测大盘)
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">统计来源: 现场维修回填</span>
                </div>

                <div className="space-y-2">
                  {[
                    { label: "L/F来料变形卡料 (第5步)", frequency: 8, pct: "90%", color: "bg-red-500" },
                    { label: "LOAD入料压料轮打滑 (第4步)", frequency: 3, pct: "50%", color: "bg-orange-500" },
                    { label: "光源强度过曝/衰浅 (第1步)", frequency: 1, pct: "25%", color: "bg-amber-500" },
                    { label: "VISION位置及模板漂移 (第2步)", frequency: 0, pct: "10%", color: "bg-blue-500" },
                  ].map((row, i) => (
                    <div key={i} className="flex items-center text-[11px] gap-2">
                      <span className="w-44 text-slate-500 truncate text-left">{row.label}</span>
                      <div className="flex-1 bg-slate-200 h-3 rounded-full overflow-hidden relative">
                        <div className={`${row.color} h-full rounded-full transition-all duration-1000`} style={{ width: row.pct }} />
                      </div>
                      <span className="w-16 text-right font-mono text-slate-700 font-bold">
                        {row.frequency} 次 (高频)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
