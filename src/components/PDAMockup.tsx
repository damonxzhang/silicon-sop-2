import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Smartphone,
  Cpu,
  Camera,
  CheckCircle,
  AlertTriangle,
  Send,
  Loader2,
  Maximize2,
  ArrowLeft,
  ScanLine,
  Image as ImageIcon,
  CheckSquare,
  HelpCircle,
  Check,
  Clipboard,
  MessageSquare,
  Wrench,
  ThumbsUp,
  RotateCcw,
  RefreshCw,
  LogOut,
  Sliders,
  Sparkles,
} from "lucide-react";
import {
  WorkOrder,
  MaintState,
  LoginUser,
  DeviceInfo,
  GuideStep,
  FeedbackItem,
  LiveTelemetryLog,
} from "../types";
import {
  AREA_OPTIONS,
  CODE_RULES,
  MODULE_CODE_OPTIONS,
  RAW_STEPS,
  getInitialMaintState,
  getInitialWorkOrder,
  makeLivePhotoSvg,
  makeStepDiagramSvg,
} from "../data";

interface PDAMockupProps {
  loginUser: LoginUser;
  deviceInfo: DeviceInfo;
  workOrder: WorkOrder;
  setWorkOrder: React.Dispatch<React.SetStateAction<WorkOrder>>;
  maintState: MaintState;
  setMaintState: React.Dispatch<React.SetStateAction<MaintState>>;
  activeScreen: string;
  setActiveScreen: (scr: string) => void;
  addTelemetry: (sender: "SYSTEM" | "PDA" | "OPERATOR" | "MAINT" | "AI", msg: string, action?: string, details?: string) => void;
}

export default function PDAMockup({
  loginUser,
  deviceInfo,
  workOrder,
  setWorkOrder,
  maintState,
  setMaintState,
  activeScreen,
  setActiveScreen,
  addTelemetry,
}: PDAMockupProps) {
  // Navigation states
  const [showOtherCodeDesc, setShowOtherCodeDesc] = useState("");
  const [zoomImgUrl, setZoomImgUrl] = useState<string | null>(null);
  const [zoomImgTitle, setZoomImgTitle] = useState("");

  // Step Detail Dialog Mode
  const [activeStepDetailNo, setActiveStepDetailNo] = useState<number | null>(null);
  const [stepFeedbackText, setStepFeedbackText] = useState("");
  const [showStepFeedbackDialog, setShowStepFeedbackDialog] = useState(false);

  // PDA Local AI Assist Chat window inside the device screen
  const [showAIChatScreen, setShowAIChatScreen] = useState(false);
  const [aiChatQuery, setAiChatQuery] = useState("");
  const [aiHistory, setAiHistory] = useState<Array<{ role: "user" | "ai"; text: string }>>([
    {
      role: "ai",
      text: "您好！我是半导体设备智维 AI 助手。已为您载入 QMA-10 设备（Marking 工序）的当前现场上下文。请问有什么可以帮您？",
    },
  ]);
  const [aiLoading, setAiLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [aiHistory, aiLoading]);

  // Handle generic alert message
  const [pdaAlert, setPdaAlert] = useState<{ title: string; text: string } | null>(null);

  const showMsg = (title: string, text: string) => {
    setPdaAlert({ title, text });
  };

  // Helper to trigger camera simulator
  const [cameraFlashing, setCameraFlashing] = useState(false);
  const triggerCameraFlash = (onCapture: () => void) => {
    setCameraFlashing(true);
    addTelemetry("PDA", "触发毫米级镜头防抖快门", "TAKE_PHOTO");
    setTimeout(() => {
      setCameraFlashing(false);
      onCapture();
    }, 450);
  };

  // Build AI context string for prompt
  const buildAIContext = () => {
    const completed = new Set(maintState.completed_steps);
    const stepLines = RAW_STEPS.map((step, idx) => {
      const state = completed.has(idx + 1) ? "已试排查（未成功）" : "未排查";
      const problemState = maintState.problem_step === idx + 1 ? "【确认为故障根源】" : "";
      return `步骤 ${idx + 1} (${state}${problemState}): ${step.title} | 部位: ${step.position} | 根因分类: ${step.fault} | 历史复位率: ${step.count}次 | 核心指南: ${step.details.join("；")}`;
    });

    const feedbacks = maintState.feedbacks.map(
      (f) => `[反馈 ${f.time}] 步骤 ${f.step || "通用"}: ${f.text}`
    );

    return `【半导体精密产线工单上下文】
工单号: ${workOrder.id}
设备号: ${workOrder.device_code} (${deviceInfo.model}机型)
产片工艺区: ${workOrder.area} | 工序: ${workOrder.process}
设定的故障区域: ${workOrder.fault_area}
当前扫描代码: ${workOrder.alarm_code || "未提供码"}
关联故障诊断: ${workOrder.problem_type}
问题补充描述: ${workOrder.description || "无"}

【已载入的5个排查和校准向导】
${stepLines.join("\n")}

【车间维修工况反馈日志】
${feedbacks.length ? feedbacks.join("\n") : "暂无"}`;
  };

  // Call node server backend for actual Gemini API or offline mode
  const sendAIChatMessage = async (queryText: string) => {
    if (!queryText.trim()) return;
    const userMsg = queryText.trim();
    setAiHistory((prev) => [...prev, { role: "user", text: userMsg }]);
    setAiChatQuery("");
    setAiLoading(true);
    addTelemetry("PDA", `BE-AI 咨询: "${userMsg}"`, "AI_ASK");

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: userMsg,
          context: buildAIContext(),
        }),
      });
      const data = await response.json();
      setAiHistory((prev) => [
        ...prev,
        { role: "ai", text: data.text || "AI 忙碌中，请稍后再试。" },
      ]);
      addTelemetry("AI", "智能助手给出针对性分析排查意见", "AI_REPLY");
    } catch (err: any) {
      console.error(err);
      setAiHistory((prev) => [
        ...prev,
        { role: "ai", text: "调用诊断接口出错，请检查是否处于离线状态。" },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // Quick preset questions for rapid cleanroom operations
  const aiQuickQuestions = [
    "光源出现异常过曝可能原因？",
    "轨道出口卡料如何调整电感距离？",
    "当前工单的主因排序和优先步骤？",
    "气缸下压到位气阀压力要求是多少？",
  ];

  // Logic map for Kivy rules
  const handleAreaChange = (area: string) => {
    const codes = MODULE_CODE_OPTIONS[area] || [];
    const defaultCode = codes[0] || "";
    const pType = CODE_RULES[defaultCode] || "机械异常";
    setWorkOrder((prev) => ({
      ...prev,
      fault_area: area,
      alarm_code: defaultCode,
      problem_type: pType,
    }));
    addTelemetry("PDA", `切换故障所属模块: [${area}]`, "SELECTION_CHANGE", `推荐关联基础故障码 ${defaultCode}`);
  };

  const handleCodeChange = (code: string) => {
    const pType = CODE_RULES[code] || "机械异常";
    setWorkOrder((prev) => ({
      ...prev,
      alarm_code: code,
      problem_type: pType,
    }));
    addTelemetry("PDA", `选择故障诊断代码: [${code}]`, "SELECTION_CHANGE", `自动载入对应规约内容 ${pType}`);
  };

  // Simulated scan triggers
  const executeScanSimulator = (targetSc: string) => {
    addTelemetry("PDA", "启动红外扫描模块", "SCAN");
    setTimeout(() => {
      if (targetSc === "report_form") {
        setWorkOrder((prev) => ({
          ...prev,
          device_code: "QMA-10",
          repair_time: new Date().toISOString().replace("T", " ").substring(0, 19),
        }));
        setActiveScreen("report_form");
        addTelemetry("PDA", "扫描 QMA-10 设备二维码成功。读入工位：Leaded/Marking", "SCAN_SUCCESS");
      } else if (targetSc === "no_repair_finish") {
        setActiveScreen("no_repair_finish");
        addTelemetry("PDA", "验证 QMA-10 物理工签成功", "SCAN_SUCCESS");
      } else if (targetSc === "guide") {
        // Init checklist
        setMaintState(getInitialMaintState());
        setActiveScreen("guide");
        addTelemetry("PDA", "验证 QMA-10 物理安全挂挂签成功，解锁智能引导向导", "SCAN_SUCCESS");
      }
    }, 600);
  };

  return (
    <div className="relative mx-auto flex flex-col items-center">
      {/* Physical Hardware Frame of Rugged PDA */}
      <div className="relative w-[398px] h-[780px] rounded-[48px] bg-slate-900 border-[10px] border-slate-800 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden select-none">
        {/* Glowing Warning bar at the top - Industrial style */}
        <div className="w-full h-2.5 bg-slate-800 flex justify-center gap-0.5 px-6">
          <div className={`w-12 h-1 rounded-b-full transition-all duration-300 ${activeScreen === "maint_detail" || activeScreen === "guide" ? "bg-amber-500 animate-pulse shadow-[0_0_8px_#f59e0b]" : workOrder.finished ? "bg-emerald-500 shadow-[0_0_8px_#10b981]" : "bg-blue-600 shadow-[0_0_8px_#2563eb]"}`} />
          <div className="w-6 h-0.5 rounded-b-full bg-slate-700" />
        </div>

        {/* Status Bar */}
        <div className="h-6 bg-slate-100 border-b border-slate-200 px-6 flex justify-between items-center text-[11px] text-slate-600 font-mono">
          <span className="font-bold tracking-tight text-blue-600">🚨 PDA_SHIELD_V4.2</span>
          <div className="flex items-center gap-2">
            <span>🔋 98%</span>
            <span>📶 CleanRoom-5G</span>
          </div>
        </div>

        {/* Industrial Device Header Banner */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex justify-between items-center z-10">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
              <span className="text-[13px] font-bold text-slate-800 font-sans tracking-tight">半导体智维终端</span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">工签ID: {loginUser.id} | OP: {loginUser.name}</span>
          </div>
          <div className="flex gap-1.5">
            {/* Quick BE-AI bubble shortcut */}
            {!showAIChatScreen && (
              <button
                onClick={() => {
                  setShowAIChatScreen(true);
                  addTelemetry("PDA", "呼出智能维护助手窗口", "NAVIGATE");
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1 shadow-md transition-all font-sans"
              >
                <Sparkles className="w-3 h-3 text-amber-300 fill-amber-300" />
                AI助手
              </button>
            )}
            {showAIChatScreen && (
              <button
                onClick={() => {
                  setShowAIChatScreen(false);
                  addTelemetry("PDA", "关闭智能助手，回退工作流", "NAVIGATE");
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center gap-1 font-sans"
              >
                <ArrowLeft className="w-3 h-3" />
                返回系统
              </button>
            )}
          </div>
        </div>

        {/* SCREEN CANVAS AREA */}
        <div className="flex-1 bg-white flex flex-col relative overflow-hidden font-sans text-slate-800">
          {/* CAMERA SHUTTER EFFECT FLASH */}
          <AnimatePresence>
            {cameraFlashing && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.1 }}
                className="absolute inset-0 bg-white z-50 pointer-events-none flex items-center justify-center"
              >
                <Camera className="w-16 h-16 text-slate-900 animate-bounce" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* INTERNAL ROUTED SCREEN OR SMART CHAT OVERLAY */}
          {showAIChatScreen ? (
            /* ==========================================
               BE-AI INTERACTIVE ASSISTANT WINDOW
               ========================================== */
            <div className="absolute inset-0 bg-white flex flex-col z-30 text-slate-800">
              {/* Context bar inside chat */}
              <div className="bg-slate-100 p-2 border-b border-slate-200 text-[10px] text-slate-600 font-mono flex items-center justify-between">
                <span>🎯 机台: QMA-10 [Marking]</span>
                <span className="text-blue-600 font-semibold">已自动抓取实时工单信息组装上下文</span>
              </div>

              {/* Chat Message Box */}
              <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 font-sans text-[12px] scrollbar-thin">
                {aiHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl p-2.5 ${
                        msg.role === "user"
                          ? "bg-blue-600 text-white rounded-tr-none shadow-sm"
                          : "bg-slate-50 text-slate-800 border border-slate-200 rounded-tl-none whitespace-pre-wrap leading-relaxed shadow-sm"
                      }`}
                    >
                      <div className="flex items-center gap-1 mb-1 font-mono text-[9px] opacity-75">
                        <Sparkles className="w-2.5 h-2.5 text-blue-600" />
                        <span>{msg.role === "user" ? "ME // MAINT" : "BE-AI_EXPERT_BOT"}</span>
                      </div>
                      <p className="leading-relaxed leading-6">{msg.text}</p>
                    </div>
                  </div>
                ))}
                {aiLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-none p-3 flex items-center gap-2 text-slate-600 shadow-sm">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                      <span className="font-mono text-[11px] animate-pulse">Gemini 3.5 智能模型演算排查动作中...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Quick Prompt Selector */}
              <div className="p-2 border-t border-slate-200 bg-slate-50">
                <p className="text-[9px] text-slate-500 font-mono mb-1.5 uppercase tracking-wider">🎯 快捷诊断预案推荐</p>
                <div className="flex flex-wrap gap-1">
                  {aiQuickQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      disabled={aiLoading}
                      onClick={() => sendAIChatMessage(q)}
                      className="px-2 py-0.5 rounded text-[10px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-all font-sans text-left truncate max-w-full"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Send Controls */}
              <div className="p-2 bg-slate-50 border-t border-slate-200 flex gap-2">
                <input
                  type="text"
                  disabled={aiLoading}
                  value={aiChatQuery}
                  onChange={(e) => setAiChatQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendAIChatMessage(aiChatQuery)}
                  placeholder="询问清洁室机台方案 or 反馈现场故障..."
                  className="flex-1 bg-white rounded border border-slate-200 px-3 py-1.5 text-[12px] text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-sans"
                />
                <button
                  onClick={() => sendAIChatMessage(aiChatQuery)}
                  disabled={aiLoading || !aiChatQuery.trim()}
                  className="bg-blue-600 hover:bg-blue-500 text-white p-1.5 rounded disabled:opacity-40 transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* ==========================================
               STANDARD WORKFLOW ROUTER CHANNELS
               ========================================== */
            <AnimatePresence mode="wait">
              {activeScreen === "home" && (
                /* 1. SCREEN: HOME (生产开票主页) */
                <motion.div
                  key="home"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="flex-1 p-3.5 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="space-y-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center shadow-sm">
                      <div>
                        <h3 className="text-xs font-bold text-slate-400 font-mono tracking-wider uppercase">CURRENT AREA STATE</h3>
                        <p className="text-lg font-black text-slate-800 tracking-tight">Leaded / Marking 产线</p>
                      </div>
                      <Sliders className="w-5 h-5 text-blue-500" />
                    </div>

                    {/* Entry Grid */}
                    <div>
                      <h4 className="text-[11px] font-bold text-slate-500 mb-2 font-mono tracking-wide">OPERATIVE MODUL ENTRANCE // 功能模块</h4>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { text: "报修", target: "prod_scan", color: "bg-blue-600 border border-blue-500 text-white", desc: "Scan Barcode" },
                          { text: "备件", target: null, color: "bg-slate-50 border border-slate-200 text-slate-700", desc: "Warehouse" },
                          { text: "设备", target: null, color: "bg-slate-50 border border-slate-200 text-slate-700", desc: "Status" },
                          { text: "模具", target: null, color: "bg-slate-50 border border-slate-200 text-slate-700", desc: "Tooling" },
                        ].map((btn, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              if (btn.target) {
                                setActiveScreen(btn.target);
                                addTelemetry("PDA", `操作员点击 [${btn.text}]`, "NAVIGATE");
                              } else {
                                showMsg(btn.text, `${btn.text} 功能模块插槽已预留，供整厂MES系统升级扩容。`);
                              }
                            }}
                            className={`${btn.color} h-[68px] rounded-lg p-1.5 flex flex-col justify-between hover:brightness-110 active:scale-95 transition-all text-left group shadow-sm`}
                          >
                            <span className="text-xs font-bold font-sans">{btn.text}</span>
                            <span className="text-[8px] font-mono text-slate-400 tracking-tighter block truncate group-hover:text-blue-300">
                              {btn.desc}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Pending Confirmation list (Kivy production checkback) */}
                    <div className="border border-slate-200 bg-slate-50 p-2.5 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                        <h4 className="text-[11px] font-bold text-amber-600 font-mono tracking-wider">★ 生产人员确认栏 (CONFIRM_LIST)</h4>
                        {workOrder.finished && !workOrder.production_confirmed && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 animate-pulse font-mono font-bold">待确认</span>
                        )}
                      </div>

                      {workOrder.finished && !workOrder.production_confirmed ? (
                        <div
                          onClick={() => {
                            setActiveScreen("prod_confirm_detail");
                            addTelemetry("PDA", "操作员点击待确认详情单进行审核", "NAVIGATE");
                          }}
                          className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 hover:bg-amber-100/50 active:scale-98 transition-all cursor-pointer space-y-1"
                        >
                          <div className="flex justify-between text-xs font-bold text-slate-700">
                            <span>📋 工单: {workOrder.id}</span>
                            <span className="text-amber-600 font-mono">QMA-10</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-tight">
                            设备报警已标记维修完成。请生产操作员调试验证制程后，点击在此放行关机锁定。
                          </p>
                          <p className="text-[9px] font-mono text-emerald-600 font-semibold">完成结果: {workOrder.repair_desc}</p>
                        </div>
                      ) : (
                        <div className="text-center py-4 text-xs font-mono text-slate-400">
                          暂无生产待确认的设备维修报告痕迹
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Operational Switcher for Demo Purposes */}
                  <div className="mt-8 border-t border-slate-200 pt-4 space-y-2 bg-slate-50 p-3 rounded-xl">
                    <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">⚙️ 模拟角色权限切换开关</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          if (workOrder.submitted && !workOrder.finished) {
                            setActiveScreen("maint_list");
                            addTelemetry("SYSTEM", "切换至 维修工程师 视角收件箱", "VIEW_SWITCH");
                          } else {
                            showMsg("通道提示", "当前尚无可排查工单。请按【报修流】先扫描设备并提交一份维修单。");
                          }
                        }}
                        className="p-2 rounded bg-white hover:bg-slate-100 border border-slate-200 text-[10px] text-slate-700 flex items-center justify-center gap-1.5 font-bold transition-all"
                      >
                        <Wrench className="w-3" />
                        维修发件箱 {workOrder.submitted && !workOrder.finished && "🔴"}
                      </button>
                      <button
                        onClick={() => {
                          setWorkOrder(getInitialWorkOrder());
                          setMaintState(getInitialMaintState());
                          setActiveScreen("home");
                          addTelemetry("SYSTEM", "全局重置工单演示状态", "RESET");
                        }}
                        className="p-2 rounded bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-[10px] text-rose-600 flex items-center justify-center gap-1.5 font-bold transition-all"
                      >
                        <RotateCcw className="w-3" />
                        一键复位工单
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeScreen === "prod_scan" && (
                /* 2. SCREEN: SCANNER FOR REPORTING */
                <motion.div
                  key="prod_scan"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 p-4 flex flex-col justify-between align-middle text-center"
                >
                  <div className="space-y-6 my-auto">
                    <h3 className="text-sm font-bold text-slate-500 font-mono uppercase tracking-wider">二维码红外扫码核心 (SCANNER)</h3>
                    <div className="relative w-40 h-40 mx-auto rounded-3xl border-2 border-dashed border-blue-500 animate-pulse bg-blue-50 flex items-center justify-center overflow-hidden">
                      <ScanLine className="w-20 h-20 text-blue-600" />
                      {/* Laser scanning bar */}
                      <div className="absolute left-0 w-full h-1 bg-red-500 top-0 shadow-[0_0_8px_red] animate-scan-line-physics" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs text-slate-600 font-sans px-4">
                        将 PDA 顶部的二维码防差错扫描窗对准封装贴标二维码 [QMA-10] 进行定位
                      </p>
                      <span className="inline-block px-3 py-1 bg-slate-100 rounded-full border border-slate-200 text-[11px] font-mono text-blue-600">
                        TARGET UNIT // Marking QMA-10
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      onClick={() => executeScanSimulator("report_form")}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 active:scale-95 text-white shadow-sm flex items-center justify-center gap-2 transition-all font-sans cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      模拟扫描读码：QMA-10
                    </button>
                    <button
                      onClick={() => setActiveScreen("home")}
                      className="w-full py-2.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all font-sans cursor-pointer"
                    >
                      返回首页
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "report_form" && (
                /* 3. SCREEN: REPORT FORM COMPONENT */
                <motion.div
                  key="report_form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-3">
                    {/* Device context */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center">
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono font-bold bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded text-blue-600 font-bold">
                          QMA-10 制程卡片
                        </span>
                        <p className="text-xs text-slate-700 leading-normal font-sans">
                          机型: ER | 区域: Leaded | 工工序: Marking
                        </p>
                      </div>
                      <Cpu className="w-5 h-5 text-slate-500" />
                    </div>

                    {/* Section 1: Modules ( fault area ) */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono tracking-wider uppercase block">
                        故障区域选择 (单选模块)
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {AREA_OPTIONS.map((area) => (
                          <button
                            key={area}
                            type="button"
                            onClick={() => handleAreaChange(area)}
                            className={`p-2 rounded text-xs font-bold border transition-all cursor-pointer ${
                              workOrder.fault_area === area
                                ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {area}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Section 2: Code configuration */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="text-[11px] font-bold text-slate-500 font-mono tracking-wider uppercase">
                          故障代码触发选择
                        </label>
                        <span className="text-[10px] text-blue-600 font-mono font-semibold">
                          对应区块默认快选
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {MODULE_CODE_OPTIONS[workOrder.fault_area]?.map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => handleCodeChange(code)}
                            className={`p-1.5 rounded text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                              workOrder.alarm_code === code
                                ? "bg-emerald-600 border-emerald-650 text-white shadow-sm"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {code}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={workOrder.alarm_code}
                        onChange={(e) => handleCodeChange(e.target.value.toUpperCase().trim())}
                        placeholder="或手动输入故障代码 / 如 V001"
                        className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-800 placeholder-slate-400 font-mono tracking-wider text-center"
                      />
                    </div>

                    {/* Section 3: PROBLEM TYPE FROM CODE */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-550 text-slate-500 font-mono tracking-wider uppercase block">
                        根据关联规范智能翻译内容
                      </label>
                      <div className="bg-slate-50 border border-slate-200 rounded p-2.5 min-h-[42px] flex items-center text-xs text-amber-600 font-bold font-sans">
                        ⚠️{" "}
                        {CODE_RULES[workOrder.alarm_code] ||
                          "未配置映射关联内容，请检查故障码格式或点击下方进行手动描述！"}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2">
                    <p className="text-[10px] text-slate-500 font-mono text-center">工单编号: {workOrder.id}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setActiveScreen("other_problem");
                          addTelemetry("PDA", "操作员因特殊问题点击 [其它问题] 独立开票", "NAVIGATE");
                        }}
                        className="py-2.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-950 border border-slate-850 text-amber-400 transition-all font-sans"
                      >
                        ➕ 其它问题开票
                      </button>
                      <button
                        onClick={() => {
                          triggerCameraFlash(() => {
                            const inlineSvgUrl = makeLivePhotoSvg(
                              `[前置反馈] ${workOrder.fault_area} 报警现象`,
                              `故障代码: ${workOrder.alarm_code || "自定义型"}`
                            );
                            setWorkOrder((prev) => ({ ...prev, report_photo: inlineSvgUrl }));
                            setMaintState((prev) => ({ ...prev, photos: [inlineSvgUrl] }));
                            showMsg("拍照成功", "故障区域照片已完成毫秒级抓图，并保存为本层诊断存根。");
                          });
                        }}
                        className={`py-2.5 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-1.5 font-sans ${
                          workOrder.report_photo
                            ? "bg-slate-800 border-emerald-600 text-emerald-400"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {workOrder.report_photo ? "已存图 1 张" : "拍摄现场抓图"}
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        if (!workOrder.fault_area || !workOrder.alarm_code) {
                          showMsg("提示", "请选择故障区域以及对应故障代码才能提交正规卡扣工单。如果是自定义问题，请使用“其它问题开票”页面提交。");
                          return;
                        }
                        setWorkOrder((prev) => ({ ...prev, submitted: true }));
                        setActiveScreen("maint_list");
                        addTelemetry(
                          "OPERATOR",
                          `[成功派单] 提交设备保运申请，主控卡扣: [${workOrder.alarm_code}] -> [${CODE_RULES[workOrder.alarm_code]}]`,
                          "SUBMIT_ORDER"
                        );
                      }}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-lg transition-all font-sans"
                    >
                      🚀 提交保运派单
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "other_problem" && (
                /* 4. SCREEN: OTHER PROBLEM SUBMISSION */
                <motion.div
                  key="other_problem"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-4">
                    <div className="flex gap-2 items-center">
                      <button onClick={() => setActiveScreen("report_form")} className="p-1 rounded bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h3 className="text-sm font-bold text-slate-800">非标准自定义报修通道</h3>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                        输入故障/异常情况详细文字陈述 (必填)
                      </label>
                      <textarea
                        value={workOrder.description}
                        onChange={(e) => setWorkOrder((prev) => ({ ...prev, description: e.target.value }))}
                        placeholder="请输入出现故障的迹象、异常气压、红外感应灯状态等信息..."
                        rows={4}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-sans"
                      />
                    </div>

                    {/* Four grid photo upload */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                        采集四宫格图片实景诊断存根
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {workOrder.other_problem_photos.map((photoUrl, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              triggerCameraFlash(() => {
                                const newPhotos = [...workOrder.other_problem_photos];
                                newPhotos[idx] = makeLivePhotoSvg(`[自定义图 ${idx + 1}] 现场剖面采集`);
                                setWorkOrder((prev) => ({ ...prev, other_problem_photos: newPhotos }));
                                showMsg("采集提示", `已成功记录第 ${idx + 1} 块区域图像快照！`);
                              });
                            }}
                            className="aspect-[4/3] rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex flex-col items-center justify-center p-2 text-center relative overflow-hidden group cursor-pointer transition-all"
                          >
                            {photoUrl ? (
                              <>
                                <img src={photoUrl} className="w-full h-full object-cover rounded" alt="uploaded" />
                                <div className="absolute inset-x-0 bottom-0 bg-slate-800/90 text-[8px] py-0.5 text-center text-emerald-400 font-mono">
                                  IMAGE_ACTIVE #{idx + 1}
                                </div>
                              </>
                            ) : (
                              <>
                                <Camera className="w-5 h-5 text-slate-400 mb-1 group-hover:text-blue-500 transition-all animate-pulse" />
                                <span className="text-[10px] font-semibold text-slate-500">相机插槽 {idx + 1}</span>
                                <span className="text-[8px] font-mono text-slate-400">点击抓图</span>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2">
                    <button
                      onClick={() => {
                        if (!workOrder.description.trim()) {
                          showMsg("提交被拒", "文字说明为核心参数，不可为空，请补充设备异响等文字描述。");
                          return;
                        }
                        setWorkOrder((prev) => ({
                          ...prev,
                          submitted: true,
                          alarm_code: "OTHER_CUSTOM",
                          problem_type: "自定义未知诊断",
                        }));
                        setActiveScreen("maint_list");
                        addTelemetry(
                          "OPERATOR",
                          `[成功派单] 提交非防差错自定义紧急报修。说明: "${workOrder.description}"`,
                          "SUBMIT_ORDER"
                        );
                      }}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-amber-600 hover:bg-amber-500 text-white shadow-lg transition-all font-sans"
                    >
                      🚀 提交自定义紧急报修
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "maint_list" && (
                /* 5. SCREEN: MAINTENANCE WORKER INBOX (维修待收件箱) */
                <motion.div
                  key="maint_list"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 p-3.5 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-slate-50 border border-slate-200 rounded-xl p-3 shadow-sm">
                      <div>
                        <h3 className="text-[11px] font-bold text-slate-400 font-mono">WORKSPACE: PDA_INBOX</h3>
                        <p className="text-base font-extrabold text-blue-650 font-mono">未结抢修工单收件箱</p>
                      </div>
                      <span className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center border border-blue-500/20 text-xs font-bold font-mono text-blue-600">
                        {workOrder.submitted && !workOrder.finished ? "1" : "0"}
                      </span>
                    </div>

                    {workOrder.submitted && !workOrder.finished ? (
                      <div
                        onClick={() => {
                          setActiveScreen("maint_detail");
                          addTelemetry("PDA", "接收并下载当前工单离线包，进入故障树根因研判面", "NAVIGATE");
                        }}
                        className="bg-white hover:bg-slate-50 border-2 border-slate-200 hover:border-blue-500/40 rounded-xl p-3.5 cursor-pointer relative overflow-hidden transition-all duration-300 transform hover:-translate-y-0.5 shadow-sm group"
                      >
                        {/* Red blink tag */}
                        <div className="absolute top-0 right-0 w-16 h-16 pointer-events-none">
                          <div className="absolute top-2 right-2 w-3 h-3 rounded-full bg-red-500 animate-ping" />
                          <div className="absolute top-2 right-2 w-3 h-3 rounded-full bg-red-500" />
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold font-mono tracking-wide text-blue-650 group-hover:text-amber-600">
                              📑 {workOrder.id}
                            </span>
                            <span className="text-[10px] font-mono font-black text-rose-700 tracking-wide uppercase px-2 py-0.5 rounded bg-rose-50 border border-rose-200 font-sans">
                              进行中
                            </span>
                          </div>

                          <div className="text-xs text-slate-705 space-y-1 text-left">
                            <p>机台: <span className="font-semibold text-slate-800">QMA-10</span> | 区域: <span className="text-slate-850">{workOrder.fault_area}</span></p>
                            <p>排除缺陷代码: <span className="font-mono text-rose-600 font-bold">{workOrder.alarm_code}</span></p>
                            <p className="text-slate-550 font-sans truncate leading-normal">
                              概述: "{workOrder.description}"
                            </p>
                          </div>
                        </div>

                        {/* Stethoscope decor line */}
                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-mono">
                          <span>智维终端专属双向诊断链</span>
                          <span className="text-blue-600 font-bold group-hover:underline">加载离线诊断向导 ➔</span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-10 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-white space-y-2.5">
                        <CheckCircle className="w-12 h-12 text-slate-300 mx-auto animate-pulse" />
                        <p className="text-xs text-slate-500 font-sans">
                          完美！当前收件箱未收到待维保挂签新任务，您可放心进行例行点巡检。
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 border-t border-slate-200 shrink-0">
                    <button
                      onClick={() => setActiveScreen("home")}
                      className="w-full py-2.5 rounded-lg text-xs font-bold bg-white border border-slate-250 hover:bg-slate-100 text-slate-700 transition-all font-sans cursor-pointer"
                    >
                      返回主页
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "maint_detail" && (
                /* 6. SCREEN: MAINTENANCE WORK REPORT & STATS REASON RATING */
                <motion.div
                  key="maint_detail"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-3.5">
                    {/* Header */}
                    <div className="flex gap-2 items-center">
                      <button onClick={() => setActiveScreen("maint_list")} className="p-1 rounded bg-slate-50 border border-slate-200 text-slate-650 hover:bg-slate-100">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h3 className="text-xs font-bold font-mono text-slate-800">工单包详情 & 故障研判</h3>
                    </div>

                    {/* Stats details context metadata */}
                    <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs space-y-1 font-sans text-slate-700">
                      <p>
                        单号: <span className="font-mono text-slate-900 font-bold">{workOrder.id}</span>
                      </p>
                      <p>
                        制程分区: <span className="font-mono text-slate-900 font-semibold">{workOrder.fault_area}</span>
                      </p>
                      <p>
                        触发代码: <span className="font-mono text-slate-900 font-semibold">{workOrder.alarm_code}</span>
                      </p>
                      <p className="text-amber-600 font-bold">
                        分析根因: <span>{workOrder.problem_type}</span>
                      </p>
                    </div>

                    {/* Reason priority list block - Highly structured */}
                    <div className="border border-slate-200 bg-slate-50 p-2.5 rounded-lg space-y-1.5">
                      <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wide">
                        ★ 历史频次主灾根因优先级推荐排序 (PRIORITY_RANK)
                      </p>
                      <div className="space-y-1 text-xs">
                        {/* Sorted steps matches Kivy order logic */}
                        {RAW_STEPS.slice()
                          .sort((a, b) => b.count - a.count)
                          .map((st, i) => (
                            <div
                              key={i}
                              className={`flex justify-between items-center p-1.5 rounded ${
                                i === 0
                                  ? "bg-red-50 border border-red-200 text-rose-800 font-bold"
                                  : "bg-white border border-slate-100 text-slate-650"
                              }`}
                            >
                              <span>
                                {i + 1}. {st.fault}
                              </span>
                              <span className="font-mono text-[10px] opacity-75">处理：{st.count}次</span>
                            </div>
                          ))}
                      </div>
                      <p className="text-[9px] text-rose-600 leading-normal font-sans pt-1 font-bold">
                        ⚠ 智能系统提示：已自动分析该报警。本次最可能发生的硬件卡扣点为：
                        <span className="font-bold underline">{RAW_STEPS.slice().sort((a, b) => b.count - a.count)[0]?.fault}</span>（频率高居首位，请先检查该步骤）。
                      </p>
                    </div>

                    {/* Diagnostic Photo slots clickable zoom */}
                    <div className="space-y-1.5">
                      <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wide block font-semibold">视觉采集现场图示 (点击放大视窗)</p>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { title: "前置报警抓图", src: workOrder.report_photo },
                          { title: "设备整体状态", src: makeLivePhotoSvg("设备整体状态", "整体全景采集") },
                          { title: "报警位置剖析", src: makeLivePhotoSvg("报警位置剖析", "报警位置剖析") },
                          { title: "产品/治具状态", src: makeLivePhotoSvg("产品/治具状态", "检测极化分析") },
                        ].map((img, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              if (img.src) {
                                setZoomImgUrl(img.src);
                                setZoomImgTitle(img.title);
                                addTelemetry("PDA", `放大查看现场图片: ${img.title}`, "ZOOM_IMAGE");
                              } else {
                                showMsg("空白插槽", "前置保运未上传图片，请点击其余3张系统实机采集图示。");
                              }
                            }}
                            className="aspect-[4/3] rounded-lg border border-slate-200 bg-slate-50 overflow-hidden relative group cursor-pointer hover:border-blue-500 transition-all"
                          >
                            {img.src ? (
                              <>
                                <img src={img.src} className="w-full h-full object-cover" alt={img.title} />
                                <div className="absolute inset-x-0 bottom-0 bg-slate-800/95 text-[8px] py-1 text-center font-mono text-slate-300 group-hover:text-amber-400">
                                  {img.title}
                                </div>
                              </>
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                                <ImageIcon className="w-6 h-6 mb-1" />
                                <span className="text-[9px]">未拍摄</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Trigger buttons */}
                  <div className="p-3.5 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        setActiveScreen("no_repair_scan");
                        addTelemetry("PDA", "点击[无需维修]，启动验证设备读码流程", "NAVIGATE");
                      }}
                      className="py-2.5 rounded-lg text-xs font-bold bg-white hover:bg-slate-100 border border-slate-200 text-amber-600 transition-all font-sans"
                    >
                      ⚠️ 无需维修 (跳过)
                    </button>
                    <button
                      onClick={() => {
                        setActiveScreen("maint_scan");
                        addTelemetry("PDA", "点击[维修诊断]，启动人身安全防护验证读码", "NAVIGATE");
                      }}
                      className="py-2.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg transition-all font-sans"
                    >
                      🔧 执行维修向导
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "no_repair_scan" && (
                /* 7. SCREEN: NO REPAIR SCAN DIALOG */
                <motion.div
                  key="no_repair_scan"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 p-4 flex flex-col justify-between text-center align-middle"
                >
                  <div className="space-y-6 my-auto">
                    <h3 className="text-sm font-bold text-slate-550 font-mono uppercase tracking-wider">无需维修验证扫码</h3>
                    <div className="relative w-40 h-40 mx-auto rounded-3xl border-2 border-dashed border-amber-500 bg-amber-50 flex items-center justify-center overflow-hidden">
                      <ScanLine className="w-20 h-20 text-amber-600" />
                      <div className="absolute left-0 w-full h-1 bg-red-500 top-0 shadow-[0_0_8px_red] animate-scan-line-physics" />
                    </div>
                    <p className="text-xs text-slate-600 px-4">
                      扫描 QMA-10 贴标以确认设备物理实体一致，确保不偏离执行无需维修安全机制。
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      onClick={() => executeScanSimulator("no_repair_finish")}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-gradient-to-r from-amber-600 to-orange-600 hover:brightness-110 active:scale-95 text-white shadow-lg transition-all font-sans"
                    >
                      模拟扫码确认：QMA-10
                    </button>
                    <button
                      onClick={() => setActiveScreen("maint_detail")}
                      className="w-full py-2.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all font-sans"
                    >
                      返回详情页
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "no_repair_finish" && (
                /* 8. SCREEN: NO REPAIR FINISH CONFIRM */
                <motion.div
                  key="no_repair_finish"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-4">
                    <div className="flex gap-2 items-center">
                      <button onClick={() => setActiveScreen("no_repair_scan")} className="p-1 rounded bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h3 className="text-sm font-bold text-slate-800">无需维修物理释放申报</h3>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-550 font-mono uppercase tracking-wider block">
                        无需维修原因陈词说明 (核心必填)
                      </label>
                      <textarea
                        value={workOrder.no_repair_desc}
                        onChange={(e) => setWorkOrder((prev) => ({ ...prev, no_repair_desc: e.target.value }))}
                        placeholder="请输入跳过排查的具体原因 (例如: 自行跑料恢复、信号源偶发闪烁误报等)..."
                        rows={5}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-sans shadow-sm"
                      />
                    </div>

                    {/* Photos list Optional */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-555 font-mono uppercase block">
                        可选择抓图存根备案 (可选)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {workOrder.no_repair_photos.map((photoUrl, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              triggerCameraFlash(() => {
                                const newPhotos = [...workOrder.no_repair_photos];
                                newPhotos[idx] = makeLivePhotoSvg(`[关闭痕迹 ${idx + 1}]`);
                                setWorkOrder((prev) => ({ ...prev, no_repair_photos: newPhotos }));
                                showMsg("通知", `图片备案成功 #${idx + 1}`);
                              });
                            }}
                            className="aspect-[4/3] rounded-lg border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-2 text-center overflow-hidden cursor-pointer hover:border-blue-400 transition-all"
                          >
                            {photoUrl ? (
                              <img src={photoUrl} className="w-full h-full object-cover" alt="photourl" />
                            ) : (
                              <>
                                <Camera className="w-4 h-4 text-slate-400 mb-1" />
                                <span className="text-[9px] text-slate-400">存根插槽 {idx + 1}</span>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2">
                    <button
                      onClick={() => {
                        const desc = workOrder.no_repair_desc.trim();
                        if (!desc) {
                          showMsg("未结原因", "请填写核心原因以通过整厂流程体系质检审核。");
                          return;
                        }
                        setWorkOrder((prev) => ({
                          ...prev,
                          finished: true,
                          finish_time: new Date().toISOString().replace("T", " ").substring(0, 19),
                          repair_desc: `[无需维修释放] ${desc}`,
                        }));
                        setActiveScreen("result");
                        addTelemetry(
                          "MAINT",
                          `[因无故不需而快速释放] 工单 WO-2026 结案申报已发出。原因说明: "${desc}"`,
                          "COMPLETE_FIX"
                        );
                      }}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-amber-655 hover:bg-amber-600 text-white shadow-lg transition-all font-sans cursor-pointer"
                    >
                      🏁 备案并解锁设备完成
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "maint_scan" && (
                /* 9. SCREEN: MAINT SCAN BEFORE GUIDE */
                <motion.div
                  key="maint_scan"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 p-4 flex flex-col justify-between text-center align-middle"
                >
                  <div className="space-y-6 my-auto">
                    <h3 className="text-sm font-bold text-slate-500 font-mono uppercase tracking-wider">人命资产安全挂牌锁扫置</h3>
                    <div className="relative w-40 h-40 mx-auto rounded-3xl border-2 border-dashed border-red-500 bg-red-50 flex items-center justify-center overflow-hidden">
                      <ScanLine className="w-20 h-20 text-red-600 animate-pulse" />
                      <div className="absolute left-0 w-full h-1 bg-red-500 top-0 shadow-[0_0_8px_red] animate-scan-line-physics" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs text-rose-600 px-4 font-sans font-extrabold">
                        ⚠️ 强制停机确认安全挂签机制 (LOTO)
                      </p>
                      <p className="text-[11px] text-slate-600 px-3 font-sans leading-relaxed">
                        对 QMA-10 上锁挂牌：请在物理挂锁拉环上挂置好工签条，对准条码完成无尘室二次验签验证。
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      onClick={() => executeScanSimulator("guide")}
                      className="w-full py-3 rounded-lg font-bold text-xs bg-red-600 hover:bg-red-500 hover:shadow-red-550/20 text-white shadow-md transition-all font-sans uppercase tracking-widest cursor-pointer"
                    >
                      确认停机锁闭，进入维修树向导 ⚡
                    </button>
                    <button
                      onClick={() => setActiveScreen("maint_detail")}
                      className="w-full py-2.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all font-sans cursor-pointer"
                    >
                      返回
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "guide" && (
                /* 10. SCREEN: MASTER INTERACTIVE CHECKLIST向导 */
                <motion.div
                  key="guide"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-3.5">
                    {/* Alarm banner */}
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-mono font-bold text-blue-600 uppercase tracking-widest mb-1">
                        ACTIVE GUIDE // QMA-10 // ER MODEL
                      </span>
                      <p className="text-sm font-bold text-slate-800 font-sans">
                        报警代码: {workOrder.alarm_code || "自定义"} | 制程: VISION
                      </p>
                    </div>

                    {/* Intro label */}
                    <div className="flex justify-between items-center text-[11px] text-slate-500 font-mono">
                      <span>故障排查推荐诊断向导树 (可自由挑选无约束)</span>
                      <span className="text-blue-600 font-bold">{maintState.completed_steps.length} / 5 完成</span>
                    </div>

                    {/* Step Cards Checklist list matching Kivy styles */}
                    <div className="space-y-2.5">
                      {RAW_STEPS.map((step, idx) => {
                        const stepNo = idx + 1;
                        const isCompleted = maintState.completed_steps.includes(stepNo);
                        const isProblemStep = maintState.problem_step === stepNo;
                        const isSelected = maintState.selected_step === stepNo;

                        let cardStyle = "bg-white border-slate-200 text-slate-600 shadow-xs";
                        let mark = "◻";
                        let bannerTag = "排查引导推荐";
                        let buttonText = "执行与考证详情";
                        let btnColor = "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200";

                        if (isProblemStep) {
                          cardStyle = "bg-red-50 border-red-300 text-red-700 shadow-xs";
                          mark = "■";
                          bannerTag = "确定关键卡扣点 root_cause";
                          buttonText = "确认根因细化详情";
                          btnColor = "bg-red-600 hover:bg-red-500 text-white shadow-sm";
                        } else if (isCompleted) {
                          cardStyle = "bg-emerald-50 border-emerald-250 text-slate-700 shadow-xs";
                          mark = "☑";
                          bannerTag = "已尝试复测：无显著变化";
                          buttonText = "查看排查记录详情";
                          btnColor = "bg-emerald-600 hover:bg-emerald-700 text-white";
                        } else if (isSelected) {
                          cardStyle = "bg-blue-50 border-blue-200 text-slate-800";
                          mark = "▣";
                          bannerTag = "当前准备步骤";
                          btnColor = "bg-blue-600 hover:bg-blue-500 text-white shadow-xs";
                        }

                        return (
                          <div
                            key={idx}
                            onClick={() => {
                              setMaintState((prev) => ({ ...prev, selected_step: stepNo }));
                              addTelemetry("PDA", `选择推荐第 ${stepNo} 步: [${step.title}]`, "STEP_SELECT");
                            }}
                            className={`p-3 rounded-xl border-2 transition-all cursor-pointer ${cardStyle} space-y-2`}
                          >
                            <div className="flex justify-between items-start">
                              <div className="flex gap-2">
                                <span className="font-mono text-lg font-black text-blue-600 mt-0.5">{mark}</span>
                                <div>
                                  <h4 className="text-xs font-bold leading-tight font-sans text-slate-800">
                                    第 {stepNo} 步: {step.title}
                                  </h4>
                                  <p className="text-[10px] text-slate-500 font-mono uppercase mt-0.5 tracking-wider">
                                    分类: {step.fault} | 复位件: {step.count} 次
                                  </p>
                                </div>
                              </div>
                              <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                {bannerTag}
                              </span>
                            </div>

                            <p className="text-[11px] leading-relaxed font-sans">{step.desc}</p>

                            <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                              <span className="text-[9px] font-mono text-slate-500">检测范围: {step.position}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMaintState((prev) => ({ ...prev, selected_step: stepNo }));
                                  setActiveStepDetailNo(stepNo);
                                  addTelemetry("PDA", `进入排查明细向导: [第${stepNo}步 - ${step.title}]`, "STEP_OPEN");
                                }}
                                className={`px-2.5 py-1 text-[11px] font-bold rounded flex items-center gap-1 transition-all ${btnColor} font-sans cursor-pointer`}
                              >
                                {buttonText}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Unsolved AI expert prompt panel if everything checked but not resolved */}
                    {maintState.completed_steps.length >= 5 && !maintState.problem_step && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-amber-50 border-2 border-amber-200 rounded-xl p-3.5 space-y-2"
                      >
                        <AlertTriangle className="w-5 h-5 text-amber-600 animate-bounce" />
                        <h4 className="text-xs font-black text-amber-700 font-sans">
                          ⚠️ 已尝试向导中所有5个核心步骤，系统仍亮高亮红灯？
                        </h4>
                        <p className="text-[11px] text-slate-700 leading-normal font-sans">
                          如果按标准维保预案进行“光源微调、检测ROI、LOAD压紧轮”检测后无明显改变，可能属于极低频复合故障，建议立即连线 BE-AI 智能助手获取实时 Gemini 深度推导报告。
                        </p>
                        <button
                          onClick={() => {
                            setShowAIChatScreen(true);
                            addTelemetry("PDA", "工单未见好转，紧急启动车间AI联轴诊断", "AI_ASK");
                          }}
                          className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-lg shadow-md flex items-center justify-center gap-1 transition-all uppercase tracking-wider font-sans cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                          呼叫晶圆智检模型助力
                        </button>
                      </motion.div>
                    )}
                  </div>

                  {/* Guide screen bottom triggers */}
                  <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center gap-2">
                    <button
                      onClick={() => {
                        setActiveScreen("repair_submit");
                        addTelemetry("PDA", "跳过向导树直接手工申报结果", "NAVIGATE");
                      }}
                      className="flex-1 py-2.5 rounded-lg text-xs font-bold bg-white border border-slate-250 hover:bg-slate-50 text-slate-700 transition-all font-sans text-center cursor-pointer shadow-sm"
                    >
                      跳过向导
                    </button>

                    {maintState.problem_step ? (
                      <button
                        onClick={() => {
                          setActiveScreen("repair_finish_form");
                          addTelemetry("PDA", "以确定硬件故障为前提提交结束单报告", "NAVIGATE");
                        }}
                        className="flex-1 py-2.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all font-sans text-center cursor-pointer"
                      >
                        已排妥：维修完成提交
                      </button>
                    ) : (
                      <div className="flex-1 py-2 rounded-lg text-[10px] text-slate-500 text-center font-mono border border-slate-200 bg-white leading-3 font-semibold">
                        确定故障点后
                        <br />
                        显示快速完工单提交
                      </div>
                    )}

                    <button
                      onClick={() => {
                        setActiveScreen("feedback");
                        addTelemetry("PDA", "进入通用意见反馈模块", "NAVIGATE");
                      }}
                      className="flex-1 py-2.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all font-sans text-center cursor-pointer"
                    >
                      问题反馈
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "repair_submit" && (
                /* 11. SCREEN: Standard manual closeout ( skipped flow ) */
                <motion.div
                  key="repair_submit"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-3.5">
                    <div className="flex gap-2 items-center">
                      <button onClick={() => setActiveScreen("guide")} className="p-1 rounded bg-slate-550 border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h3 className="text-sm font-bold text-slate-800 font-sans">维修结果非规范快速申报</h3>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                        采集更换元器件/复位后状态照片 (必填)
                      </label>
                      <button
                        onClick={() => {
                          triggerCameraFlash(() => {
                            const inlineSvgUrl = makeLivePhotoSvg(
                              `[维保妥协] 维修效果二次对焦确认`,
                              `工单标识: WO-2026`
                            );
                            setWorkOrder((prev) => ({ ...prev, repair_photo: inlineSvgUrl }));
                            setMaintState((prev) => ({ ...prev, photos: [...prev.photos, inlineSvgUrl] }));
                            showMsg("通知", "二次拍摄维保后实景状态成功，已在工位存档备案。");
                          });
                        }}
                        className={`w-full py-4 rounded-xl border flex flex-col items-center justify-center p-3 text-center transition-all cursor-pointer ${
                          workOrder.repair_photo
                            ? "bg-emerald-50 border-emerald-400 text-emerald-800"
                            : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {workOrder.repair_photo ? (
                          <>
                            <img src={workOrder.repair_photo} className="max-h-24 object-contain rounded" alt="repair" />
                            <span className="text-[10px] text-emerald-700 font-mono tracking-tight mt-1 font-bold">
                              ✔ 工位完好度快照存档生效
                            </span>
                          </>
                        ) : (
                          <>
                            <Camera className="w-6 h-6 mb-1 text-slate-400" />
                            <span className="text-xs font-bold text-slate-700">拍摄现场修完照片</span>
                            <span className="text-[8px] font-mono text-slate-500 block">防死机/漏锁状态对焦</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                        手动录入解决细节描述 (必填)
                      </label>
                      <textarea
                        value={workOrder.repair_desc}
                        onChange={(e) => setWorkOrder((prev) => ({ ...prev, repair_desc: e.target.value }))}
                        placeholder="请输入执行了哪些动作? 是否进行了微米跑偏对光调试、气感点动以及连续10片良品卡料空跑测试..."
                        rows={4}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-sans"
                      />
                    </div>

                    {/* Clipboard action matches Kivy "粘贴中文维修说明" */}
                    <button
                      onClick={() => {
                        const defaultChineseTemplate = "已按标准维保规范完成气路吹扫、机械轨道平整对光、微调汽缸传感器限位并进行連續15片跑料QC验证，设备释放点灯。";
                        setWorkOrder((prev) => ({
                          ...prev,
                          repair_desc: defaultChineseTemplate,
                        }));
                        addTelemetry("PDA", "执行预置模板说明粘贴", "TEMPLATE_PASTE");
                        showMsg("模板粘贴", "预置国家标准维保记录动作已完美覆盖至文本输入框！");
                      }}
                      className="w-full py-1.5 rounded bg-slate-100 border border-slate-200 text-xs text-slate-700 hover:bg-slate-200 flex items-center justify-center gap-1 font-sans cursor-pointer"
                    >
                      <Clipboard className="w-3.5 h-3.5" />
                      粘贴中文标准说明预制板
                    </button>
                  </div>

                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2">
                    <button
                      onClick={() => {
                        if (!workOrder.repair_photo) {
                          showMsg("审核拦截", "根据无尘环境精密管理规定，必须附带一张设备结业状态拍照才可通过锁扣体系校验！");
                          return;
                        }
                        if (!workOrder.repair_desc.trim()) {
                          showMsg("提示", "必须填写维修详细过程内容，写明具体动作。");
                           return;
                        }
                        setWorkOrder((prev) => ({
                          ...prev,
                          finished: true,
                          finish_time: new Date().toISOString().replace("T", " ").substring(0, 19),
                        }));
                        setActiveScreen("result");
                        addTelemetry(
                          "MAINT",
                          `[工单已提交结案] 已通过快速通道申报。动作总结: "${workOrder.repair_desc}"`,
                          "COMPLETE_FIX"
                        );
                      }}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all font-sans cursor-pointer"
                    >
                      🏁 完工并释放主线挂锁
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "repair_finish_form" && (
                /* 12. SCREEN: Standard Resolved checklist guide submit */
                <motion.div
                  key="repair_finish_form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-4">
                    <div className="flex gap-2 items-center">
                      <button onClick={() => setActiveScreen("guide")} className="p-1 rounded bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h3 className="text-sm font-bold text-slate-800 font-sans">维修根因闭环完工单</h3>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs space-y-1 font-sans">
                      <p className="text-slate-600">已对准故障码: <span className="font-mono text-slate-800 font-bold">{workOrder.alarm_code}</span></p>
                      <p className="text-slate-600 font-semibold">确立故障根源点: 
                        <span className="text-red-600 font-bold ml-1">
                          步骤 {maintState.problem_step} - {RAW_STEPS[maintState.problem_step - 1]?.title}
                        </span>
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                        补充手工复位维护调试总结
                      </label>
                      <textarea
                        value={workOrder.repair_desc}
                        onChange={(e) => setWorkOrder((prev) => ({ ...prev, repair_desc: e.target.value }))}
                        placeholder={`请输入基于排查步骤 ${maintState.problem_step} 进行物理处置的具体总结记录...`}
                        rows={4}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-sans"
                      />
                    </div>

                    {/* Camera */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                        最终确认维保后制程状态拍照
                      </label>
                      <button
                        onClick={() => {
                          triggerCameraFlash(() => {
                            const inlineSvgUrl = makeLivePhotoSvg(
                              `[维保就位] ${RAW_STEPS[maintState.problem_step - 1]?.title} 故障处置完毕`,
                              `确定卡扣部位: ${RAW_STEPS[maintState.problem_step - 1]?.position}`
                            );
                            setWorkOrder((prev) => ({ ...prev, repair_photo: inlineSvgUrl }));
                            setMaintState((prev) => ({ ...prev, photos: [...prev.photos, inlineSvgUrl] }));
                            showMsg("通知", "维保实物图像已打包装盒。");
                          });
                        }}
                        className={`w-full py-4 rounded-xl border flex flex-col items-center justify-center p-3 text-center transition-all cursor-pointer ${
                          workOrder.repair_photo
                            ? "bg-emerald-50 border-emerald-400 text-emerald-800"
                            : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {workOrder.repair_photo ? (
                          <div className="text-center">
                            <img src={workOrder.repair_photo} className="max-h-24 mx-auto rounded" alt="repair" />
                            <span className="text-[10px] text-emerald-700 block mt-1 font-bold">✔ 诊断存照生效</span>
                          </div>
                        ) : (
                          <>
                            <Camera className="w-5 h-5 text-slate-400 mb-1" />
                            <span className="text-xs font-bold text-slate-705 font-sans">点击上传最终验收影像</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2">
                    <button
                      onClick={() => {
                        const final_desc = workOrder.repair_desc.trim() || `针对诊断向导步骤 ${maintState.problem_step} "${RAW_STEPS[maintState.problem_step - 1]?.title}" 进行校平、对光 and 弹爪限位力矩复调。实机跑片，指示灯恢复恒绿通。`;
                        setWorkOrder((prev) => ({
                          ...prev,
                          finished: true,
                          finish_time: new Date().toISOString().replace("T", " ").substring(0, 19),
                          repair_desc: final_desc,
                        }));
                        setActiveScreen("result");
                        addTelemetry(
                          "MAINT",
                          `[提交闭环结案申请] 绑定原点 [向导步骤 ${maintState.problem_step}]. 实录: "${final_desc}"`,
                          "COMPLETE_FIX"
                        );
                      }}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all font-sans cursor-pointer"
                    >
                      🚀 提交并发送现场验证包
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "feedback" && (
                /* 13. SCREEN: FEEDBACK (意见反馈) */
                <motion.div
                  key="feedback"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-4">
                    <div className="flex gap-2 items-center">
                      <button onClick={() => setActiveScreen("guide")} className="p-1 rounded bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h3 className="text-sm font-bold text-slate-800">标准维保树库反馈补录</h3>
                    </div>

                    <p className="text-xs text-slate-600 leading-normal font-sans">
                      为了优化向导准确偏离差，请在現場提交步骤不足记录或改进建议。经整厂知识库审核通过后将即时更新专家权重。
                    </p>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
                        反馈建议细节陈词描述
                      </label>
                      <textarea
                        value={stepFeedbackText}
                        onChange={(e) => setStepFeedbackText(e.target.value)}
                        placeholder="请输入您的补充意见 (如: 该型轨道可增加 0.2mm 微型弹片、某一说明参数建议微调)..."
                        rows={5}
                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-sans"
                      />
                    </div>
                  </div>

                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2">
                    <button
                      onClick={() => {
                        if (!stepFeedbackText.trim()) {
                          showMsg("提示", "内容字数不可空。");
                          return;
                        }
                        const fbObj: FeedbackItem = {
                          text: stepFeedbackText,
                          photo: "",
                          time: new Date().toISOString().replace("T", " ").substring(0, 19),
                        };
                        setMaintState((prev) => ({
                          ...prev,
                          feedbacks: [...prev.feedbacks, fbObj],
                        }));
                        setStepFeedbackText("");
                        setActiveScreen("guide");
                        addTelemetry(
                          "MAINT",
                          `[提交改进反馈] 提交内容至晶圆维保知识库。反馈: "${fbObj.text}"`,
                          "SUBMIT_FEEDBACK"
                        );
                        showMsg("反馈提交成功", "反馈已并入整厂 MES 知识库备份审核，感谢您的贡献！");
                      }}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-purple-600 hover:bg-purple-500 text-white shadow-md transition-all font-sans cursor-pointer"
                    >
                      🚀 递交反馈数据库
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "prod_confirm_detail" && (
                /* 14. SCREEN: PRODUCTION CONFIRM DETAIL (生产确认复测) */
                <motion.div
                  key="prod_confirm_detail"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col justify-between overflow-y-auto"
                >
                  <div className="p-3.5 space-y-4">
                    <h3 className="text-sm font-black font-mono text-amber-700 uppercase tracking-wider">
                      ★ 生产作业员主控验证放行 (RELEASE_STRIKE)
                    </h3>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 text-xs text-slate-705 font-sans leading-relaxed">
                      <div className="flex justify-between font-mono font-bold border-b border-slate-200 pb-1.5 text-slate-800 text-sm">
                        <span>📋 检测摘要</span>
                        <span>WO-2026</span>
                      </div>
                      <p>报警机台: <span className="font-mono text-slate-800 font-bold">QMA-10 // MARKING_UNIT</span></p>
                      <p>排除缺陷代码: <span className="font-mono text-slate-800">{workOrder.alarm_code}</span></p>
                      <p>诊断翻译规约: <span className="font-bold text-[#e11d48]">{workOrder.problem_type}</span></p>
                      <p className="border-t border-slate-200/60 pt-2 text-[#2563eb] font-bold font-sans">
                        ※ 抢修工程师处理说明总结:
                      </p>
                      <p className="bg-white p-2 rounded text-slate-850 border border-slate-200 whitespace-pre-wrap leading-relaxed shadow-xs">
                        "{workOrder.repair_desc}"
                      </p>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="text-[10px] text-slate-505 font-mono tracking-wide uppercase font-bold">智维存根验证链</p>
                      <div className="bg-slate-100 p-2 rounded border border-slate-200 space-y-1 font-mono text-[10px] text-slate-600">
                        <p>📸 抓图数量: {maintState.photos.length} 张</p>
                        <p>📁 关联建议反馈: {maintState.feedbacks.length} 条已并入</p>
                        <p>⚡ 解锁模式: {maintState.problem_step ? "专家引导向导模式" : "非标准手动抢跑模式"}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2">
                    <p className="text-[10px] text-slate-505 font-sans text-center">
                      确认设备调试跑料 QC 正常，即刻放行物理挂签 LOTO
                    </p>
                    <button
                      onClick={() => {
                        setWorkOrder((prev) => ({ ...prev, production_confirmed: true }));
                        setActiveScreen("home");
                        addTelemetry(
                          "OPERATOR",
                          "生产代表复调跑片QC完美通过，点击主控验证，一键放行挂签机台释放",
                          "CONFIRM_RELEASE"
                        );
                        showMsg("验证解锁成功", "制程机台 QMA-10 工位正式解锁，绿灯拉起重新供料，已通告排班调度！");
                      }}
                      className="w-full py-3 rounded-lg font-bold text-sm bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 active:scale-95 text-white shadow-md transition-all font-sans cursor-pointer"
                    >
                      ✔ 设备复跑OK 放行释锁
                    </button>
                  </div>
                </motion.div>
              )}

              {activeScreen === "result" && (
                /* 15. SCREEN: STATS SUMMARY DASHBOARD (总结) */
                <motion.div
                  key="result"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 p-3.5 flex flex-col justify-between overflow-y-auto text-center bg-white text-slate-850 animate-fade-in"
                >
                  <div className="space-y-6 my-auto">
                    <CheckSquare className="w-16 h-16 text-emerald-500 mx-auto animate-bounce" />
                    <div className="space-y-1">
                      <h3 className="text-lg font-black text-slate-950 font-sans">
                        工单闭环全要素完结!
                      </h3>
                      <p className="text-xs text-slate-505 font-mono">
                        STANDARDS CLOSE-LOOP COMPLETED
                      </p>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-xs text-left text-slate-705 font-sans space-y-2">
                       <p className="border-b border-slate-200 pb-1.5 font-bold font-mono text-slate-900 text-[13px]">
                        📋 MES 数据备份链一览
                      </p>
                      <p>
                        单号: <span className="font-mono text-slate-900">{workOrder.id}</span>
                      </p>
                      <p>
                        故障卡扣区: <span className="text-slate-900">{workOrder.fault_area}</span>
                      </p>
                      <p>
                        触发代码: <span className="text-slate-900 font-mono">{workOrder.alarm_code}</span>
                      </p>
                      <p>
                        处理对焦动作:{" "}
                        <span className="text-emerald-700 font-bold underline leading-relaxed">
                          {workOrder.repair_desc}
                        </span>
                      </p>
                      <p>
                        完工时间: <span className="text-slate-900 font-mono">{workOrder.finish_time}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setActiveScreen("home");
                      addTelemetry("PDA", "工单彻底流转闭合，回退首界面", "NAVIGATE");
                    }}
                    className="w-full py-3 rounded-lg font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-md transition-all font-sans cursor-pointer"
                  >
                    返回首页领受新单
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Physical Device Hardware Buttons */}
        <div className="h-16 bg-slate-950 border-t border-slate-800 px-8 flex justify-between items-center gap-4 z-10 shrink-0">
          {/* Key 1: Return key */}
          <button
            onClick={() => {
              if (activeScreen !== "home") {
                if (showAIChatScreen) {
                  setShowAIChatScreen(false);
                } else if (activeScreen === "prod_scan" || activeScreen === "maint_list") {
                  setActiveScreen("home");
                } else if (activeScreen === "report_form" || activeScreen === "other_problem") {
                  setActiveScreen("prod_scan");
                } else if (activeScreen === "maint_detail" || activeScreen === "no_repair_scan" || activeScreen === "maint_scan") {
                  setActiveScreen("maint_list");
                } else if (activeScreen === "guide" || activeScreen === "no_repair_finish" || activeScreen === "repair_submit" || activeScreen === "repair_finish_form" || activeScreen === "feedback") {
                  setActiveScreen("maint_detail");
                } else if (activeScreen === "prod_confirm_detail") {
                  setActiveScreen("home");
                } else if (activeScreen === "result") {
                  setActiveScreen("home");
                }
                addTelemetry("PDA", "按压实体物理 [返回键]", "HW_BUTTON");
              }
            }}
            className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-600 transition-all active:scale-90 shadow-md cursor-pointer"
            title="实体返回键"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {/* Key 2: Scanner physical hardware bar */}
          <button
            onClick={() => {
              if (activeScreen === "prod_scan") {
                executeScanSimulator("report_form");
              } else if (activeScreen === "no_repair_scan") {
                executeScanSimulator("no_repair_finish");
              } else if (activeScreen === "maint_scan") {
                executeScanSimulator("guide");
              } else {
                showMsg("提示", "激光扫描枪仅在具有“设备扫码”标识的对应页面方可按压执行读码流程，以防偶误触发。");
              }
              addTelemetry("PDA", "按压侧部实体红外「扫描激活键」", "HW_BUTTON");
            }}
            className="flex-1 h-10 rounded-2xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 flex items-center justify-center gap-2 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-red-950/40 border border-red-500 active:scale-95 transition-all cursor-pointer"
            title="激光读码键"
          >
            <ScanLine className="w-4 h-4 animate-pulse" />
            <span>激光枪红控键</span>
          </button>

          {/* Key 3: Direct Toggle helper menu */}
          <button
            onClick={() => {
              showMsg(
                "PDA 维保专家助手系统",
                "本设备集成了封闭制程管理算法：\n1. 支持在诊断过程中随时在右上角呼出 Gemini AI 智能助手进行答疑。\n2. 5个故障步骤向导采用极简设计，点击步骤内“已解决”即标志根因完成闭环。\n3. 所有过程已连线 MES 全要素监测记录，可在屏幕外围面板读取实时状态报表。"
              );
              addTelemetry("PDA", "按压实体物理 [信息键]", "HW_BUTTON");
            }}
            className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:border-slate-600 transition-all active:scale-90 shadow-md cursor-pointer"
            title="信息帮助键"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* =======================================================
         MODAL ZOOM LIGHTBOX FOR INSPECTING PHOTOGRAPHS IN HD
         ======================================================= */}
       <AnimatePresence>
        {zoomImgUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomImgUrl(null)}
            className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-xl w-full bg-white rounded-2xl border border-slate-200 p-4 space-y-4 relative shadow-2xl text-slate-800 animate-zoom-in"
            >
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <span className="text-xs font-mono font-bold text-blue-600">🔍 高清实景分析放大器</span>
                <span className="text-xs font-sans text-slate-800 font-bold">{zoomImgTitle}</span>
              </div>
              <img src={zoomImgUrl} className="w-full h-auto aspect-[4/3] object-cover rounded-xl border border-slate-200" alt="zoom" />
              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono pt-1">
                <span>对焦校验: ERP_VERIFY_O_STAMP</span>
                <button
                  onClick={() => setZoomImgUrl(null)}
                  className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded font-bold text-xs border border-slate-200 transition-all font-sans cursor-pointer"
                >
                  关闭
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =======================================================
         PDA DIALOG FOR RECOMMEND DIRECT STEPS INSTRUCTIONS POPUP
         ======================================================= */}
      <AnimatePresence>
        {activeStepDetailNo !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 flex items-center justify-center z-40 p-3"
          >
            <motion.div
              initial={{ y: 50, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 50, scale: 0.95 }}
              className="max-w-[390px] w-full bg-white rounded-3xl border border-slate-200 h-[660px] flex flex-col overflow-hidden text-slate-800 shadow-2xl animate-fade-in relative"
            >
              {/* Box title & details */}
              {(() => {
                const step = RAW_STEPS[activeStepDetailNo - 1];
                const isCompleted = maintState.completed_steps.includes(activeStepDetailNo);
                const isProblem = maintState.problem_step === activeStepDetailNo;

                return (
                  <>
                    {/* Header */}
                    <div className="bg-slate-55 p-4 border-b border-slate-200 flex justify-between items-center shrink-0">
                      <div>
                        <h3 className="text-xs font-mono text-blue-600 uppercase tracking-widest font-bold">
                          向导明细 // STEP #{activeStepDetailNo}
                        </h3>
                        <p className="text-base font-black text-slate-950 font-sans tracking-tight">{step.title}</p>
                      </div>
                      <span className="text-[10px] bg-white border border-slate-200 px-2 py-0.5 rounded font-mono text-slate-600">
                        处理次数: {step.count}
                      </span>
                    </div>

                    {/* Content Section scroll */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs font-sans scrollbar-thin">
                      {/* Top quick checklist position */}
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                        <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                          检测分析部位
                        </p>
                        <p className="font-bold text-slate-800 text-sm">{step.position}</p>
                        <p className="text-[10px] text-slate-600 pt-1 leading-normal">
                          工作要求: {step.desc}
                        </p>
                      </div>

                      {/* Detail list mapping */}
                      <div className="space-y-2">
                        <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                          ★ 维保标准处置动作分解 (PROCESS_LIST)
                        </p>
                        <div className="space-y-1.5 leading-relaxed">
                          {step.details.map((detail, idx) => (
                            <div key={idx} className="flex gap-2.5 p-2 bg-slate-50 border border-slate-100 rounded-lg">
                              <span className="w-5 h-5 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center font-mono font-bold text-blue-600 text-[10px] shrink-0">
                                {idx + 1}
                              </span>
                              <p className="text-slate-705 leading-normal">{detail}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Schematic drawings carousel */}
                      <div className="space-y-2">
                        <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                          实况对焦原理参考图示 (FIGURE_MAP)
                        </p>
                        <div className="space-y-2.5">
                          {[1, 2, 3, 4].map((seq) => {
                            const svgUrl = makeStepDiagramSvg(
                              activeStepDetailNo,
                              seq,
                              step.title,
                              step.fault,
                              step.position,
                              step.count
                            );
                            return (
                              <div
                                key={seq}
                                onClick={() => {
                                  setZoomImgUrl(svgUrl);
                                  setZoomImgTitle(`步骤 ${activeStepDetailNo} -> 图 ${seq}: ${step.title}`);
                                }}
                                className="border border-slate-200 bg-slate-50 p-2 rounded-xl text-center cursor-pointer hover:border-blue-500 transition-all overflow-hidden"
                              >
                                <p className="text-[10px] font-bold text-slate-400 mb-1">图示片段 {seq}</p>
                                <img src={svgUrl} className="w-full h-28 object-cover rounded-lg border border-slate-200 hover:scale-[1.01] transition-all" alt="svg_diagram" />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Operational Action buttons of popup dialog */}
                    <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col gap-2 shrink-0">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            const currentDone = [...maintState.completed_steps];
                            if (!currentDone.includes(activeStepDetailNo)) {
                              currentDone.push(activeStepDetailNo);
                            }
                            setMaintState((prev) => ({
                              ...prev,
                              completed_steps: currentDone,
                              problem_step: prev.problem_step === activeStepDetailNo ? 0 : prev.problem_step, // Clear resolution if unrecovered
                            }));
                            setActiveStepDetailNo(null);
                            addTelemetry(
                              "MAINT",
                              `第 ${activeStepDetailNo} 步 "${step.title}" 判定为：未解决（该部位良好无需大幅校调）`,
                              "STEP_CLOSE",
                              "标记为已执完未解决，寻找其余步骤"
                            );
                          }}
                          className={`py-2 rounded-lg text-xs font-bold font-sans border transition-all cursor-pointer ${
                            isCompleted && !isProblem
                              ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                              : "bg-white border-slate-250 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          标记为「未解决」{isCompleted && !isProblem && "✔"}
                        </button>

                        <button
                          onClick={() => {
                            const currentDone = [...maintState.completed_steps];
                            if (!currentDone.includes(activeStepDetailNo)) {
                              currentDone.push(activeStepDetailNo);
                            }
                            setMaintState((prev) => ({
                              ...prev,
                              completed_steps: currentDone,
                              problem_step: activeStepDetailNo,
                            }));
                            setActiveStepDetailNo(null);
                            addTelemetry(
                              "MAINT",
                              `🎯 第 ${activeStepDetailNo} 步 "${step.title}" 确定复测解决！锁定为原点罪魁祸首根因`,
                              "STEP_CLOSE",
                              "成功解决，激发完工单快速结案提交"
                            );
                            showMsg("锁定故障成功", "您已确立此步骤为硬件故障原点，请在底栏进行“维修完成提交”！");
                          }}
                          className={`py-2 rounded-lg text-xs font-bold font-sans border transition-all cursor-pointer ${
                            isProblem
                              ? "bg-rose-600 border-rose-500 text-white"
                              : "bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white"
                          }`}
                        >
                          标记为「已解决」{isProblem && "✔"}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            setShowStepFeedbackDialog(true);
                          }}
                          className="py-1.5 rounded text-[11px] font-bold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 transition-all font-sans cursor-pointer"
                        >
                          改进建议反馈
                        </button>
                        <button
                          onClick={() => {
                            setActiveStepDetailNo(null);
                            addTelemetry("PDA", "关闭步骤详情面板", "STEP_CLOSE");
                          }}
                          className="py-1.5 rounded text-[11px] font-bold bg-white border border-slate-200 hover:bg-slate-55 text-slate-705 transition-all font-sans cursor-pointer"
                        >
                          返回
                        </button>
                      </div>
                    </div>

                    {/* Local Embedded Suggestion feedback form step inside popup details */}
                    <AnimatePresence>
                      {showStepFeedbackDialog && (
                        <motion.div
                          initial={{ opacity: 0, y: 30 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 30 }}
                          className="absolute inset-0 bg-white z-50 p-4 flex flex-col justify-between"
                        >
                          <div className="space-y-4">
                            <h4 className="text-sm font-bold text-slate-800">
                              针对步骤 #{activeStepDetailNo} 反馈建议改善
                            </h4>
                            <textarea
                              value={stepFeedbackText}
                              onChange={(e) => setStepFeedbackText(e.target.value)}
                              placeholder={`补充该步骤说明 or 由于当前硬件改型导致的参数出入...`}
                              rows={6}
                              className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-sans"
                            />
                            <button
                              onClick={() => {
                                triggerCameraFlash(() => {
                                  showMsg("通知", "反馈图片采集成功");
                                });
                              }}
                              className="w-full py-2 bg-slate-50 border border-slate-200 text-xs text-slate-755 rounded flex items-center justify-center gap-1.5 hover:bg-slate-100 transition-all font-sans cursor-pointer"
                            >
                              <Camera className="w-4 h-4" />
                              拍照上传故障图示（可选）
                            </button>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                if (!stepFeedbackText.trim()) return;
                                const fbObj: FeedbackItem = {
                                  step: activeStepDetailNo,
                                  text: stepFeedbackText,
                                  photo: "",
                                  time: new Date().toISOString().replace("T", " ").substring(0, 19),
                                };
                                setMaintState((prev) => ({
                                  ...prev,
                                  feedbacks: [...prev.feedbacks, fbObj],
                                }));
                                addTelemetry(
                                  "MAINT",
                                  `对向导步骤 ${activeStepDetailNo} 标记补载反馈并提单: "${fbObj.text}"`,
                                  "SUBMIT_FEEDBACK"
                                );
                                setStepFeedbackText("");
                                setShowStepFeedbackDialog(false);
                                showMsg("反馈录入", "步骤改善点已成功载入 MES 离线暂存区！");
                              }}
                              className="flex-1 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-style font-sans cursor-pointer"
                            >
                              递交
                            </button>
                            <button
                              onClick={() => setShowStepFeedbackDialog(false)}
                              className="flex-1 py-2 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-250 font-bold text-xs transition-style font-sans cursor-pointer"
                            >
                              取消
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =======================================================
         PDA DIALOG FOR GENERIC MESSAGE POPUPS ( msg )
         ======================================================= */}
      <AnimatePresence>
        {pdaAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/75 z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4 max-w-[290px] w-full text-center shadow-2xl font-sans text-slate-800"
            >
              <h4 className="text-sm font-bold text-blue-600 font-mono tracking-wide uppercase">
                ⚙️ {pdaAlert.title}
              </h4>
              <p className="text-xs text-slate-650 leading-relaxed whitespace-pre-wrap">
                {pdaAlert.text}
              </p>
              <button
                onClick={() => setPdaAlert(null)}
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer"
              >
                我知道了
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
