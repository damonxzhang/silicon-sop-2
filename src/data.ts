import { LoginUser, DeviceInfo, GuideStep, WorkOrder, MaintState } from "./types";

export const INITIAL_LOGIN_USER: LoginUser = {
  id: "PDA10086",
  name: "张三",
};

export const INITIAL_DEVICE_INFO: DeviceInfo = {
  device_code: "QMA-10",
  model: "ER",
  area: "Leaded",
  process: "Marking",
  alarm_text: "",
};

export const AREA_OPTIONS = ["设备", "VISION", "RFID", "系统/印字对比软件"];

export const MODULE_CODE_OPTIONS: Record<string, string[]> = {
  设备: ["M001", "M002"],
  VISION: ["V001", "V002"],
  RFID: ["R001", "R002"],
  "系统/印字对比软件": ["S001", "S002"],
};

export const CODE_RULES: Record<string, string> = {
  M001: "LD Cassette料盒出口卡料偵測",
  M002: "蓋印下壓汽缸下限沒定位",
  V001: "Pin1區QC產品檢查結果異常",
  V002: "品質檢測系統檢測失敗该产品已於自主檢查區取出",
  R001: "LD RFID Fail",
  R002: "E90读取弹匣失败",
  S001: "电脑死机",
  S002: "印字对比软件核对失败",
};

export const RAW_STEPS: GuideStep[] = [
  {
    title: "光源强度调整",
    position: "VISION光源组件",
    fault: "光源强度调整",
    desc: "检查VISION光源亮度、角度和稳定性，按标准图像效果微调光源强度。",
    details: [
      "进入VISION调试/维护画面，观察当前图像亮度、对比度和反光情况。",
      "检查光源是否闪烁、松动、污染或亮度衰减。",
      "按标准样品图像效果调整光源强度，避免过曝、欠曝或局部反光。",
      "保存参数前记录原始值，调整后使用良品与异常样品进行复测。",
    ],
    count: 1,
  },
  {
    title: "VISION检测位置校准",
    position: "VISION相机/检测ROI位置",
    fault: "VISION检测位置校准",
    desc: "确认相机取像位置、检测ROI和产品定位是否偏移，必要时执行位置校准。",
    details: [
      "确认产品在检测位定位稳定，无偏移、翘起或未到位。",
      "打开VISION检测画面，检查ROI/模板位置是否覆盖正确检测区域。",
      "如检测框偏移，按设备标准流程执行相机/ROI位置校准。",
      "使用标准样品连续测试，确认检测结果稳定且无误判。",
    ],
    count: 0,
  },
  {
    title: "LOAD入料轨道处理",
    position: "LOAD入料轨道",
    fault: "LOAD入料轨道",
    desc: "检查LOAD入料轨道宽度、平行度、异物和导向状态，确认入料路径无阻挡。",
    details: [
      "检查LOAD入料轨道内是否有碎屑、异物、污染或产品残留。",
      "确认轨道宽度和平行度与当前L/F规格匹配。",
      "检查轨道导向块、限位块和固定螺丝是否松动或干涉。",
      "清洁轨道后低速点动入料，确认产品移动顺畅且位置稳定。",
    ],
    count: 0,
  },
  {
    title: "LOAD入料压料轮处理",
    position: "LOAD入料压料轮",
    fault: "LOAD入料压料轮",
    desc: "检查LOAD入料压料轮压力、间隙、转动状态和表面污染，确认产品入料是否顺畅。",
    details: [
      "停机并确认运动部件安全后，检查压料轮是否有污染、磨损、偏斜或卡滞。",
      "检查压料轮与L/F之间的压紧间隙，确认压力不会过大导致变形，也不会过小导致打滑。",
      "清洁压料轮表面及周边碎屑，必要时调整压料轮高度/压力。",
      "手动低速入料，确认L/F通过压料轮时无打滑、偏移和卡料。",
    ],
    count: 3,
  },
  {
    title: "L/F来料变形处理",
    position: "L/F来料与LOAD入料交接区",
    fault: "L/F来料变形",
    desc: "检查L/F来料平整度、翘曲和变形情况，确认来料是否影响LOAD入料及VISION检测。",
    details: [
      "取出当前报警产品/料框，目视检查L/F是否有翘曲、弯折、变形或毛边。",
      "对比良品L/F，确认变形位置是否会卡在LOAD入料轨道或压料轮位置。",
      "将变形L/F隔离并反馈生产/品质，不要直接强行入料。",
      "更换正常L/F后重新入料，空跑或试跑确认报警是否解除。",
    ],
    count: 8,
  },
];

export function getInitialWorkOrder(): WorkOrder {
  return {
    id: "WO-20260526-001",
    device_code: INITIAL_DEVICE_INFO.device_code,
    area: INITIAL_DEVICE_INFO.area,
    process: INITIAL_DEVICE_INFO.process,
    alarm_code: "",
    alarm_text: INITIAL_DEVICE_INFO.alarm_text,
    fault_area: AREA_OPTIONS[0],
    problem_type: "设备报警",
    description: "",
    report_photo: "",
    repair_photo: "",
    repair_desc: "",
    repair_time: "",
    finish_time: "",
    production_confirmed: false,
    submitted: false,
    finished: false,
    other_problem_photos: ["", "", "", ""],
    no_repair_desc: "",
    no_repair_photos: ["", "", "", ""],
  };
}

export function getInitialMaintState(): MaintState {
  return {
    current_step: 1,
    selected_step: 0,
    problem_step: 0,
    feedbacks: [],
    photos: [],
    completed_steps: [],
  };
}

// Generates a mock industrial photograph dynamically as SVG or inline styled Canvas data URL
export function makeStepDiagramSvg(stepNo: number, seq: number, title: string, fault: string, position: string, count: number): string {
  const width = 640;
  const height = 300;
  // Dynamic color matching the step index for high fidelity illustration feel
  const themeColors = [
    { primary: "#2563eb", bg: "#eff6ff", text: "#1e3a8a" }, // blue
    { primary: "#0d9488", bg: "#f0fdfa", text: "#115e59" }, // teal
    { primary: "#7c3aed", bg: "#faf5ff", text: "#581c87" }, // purple
    { primary: "#ea580c", bg: "#fff7ed", text: "#7c2d12" }, // orange
    { primary: "#e11d48", bg: "#fff1f2", text: "#881337" }, // rose
  ];
  const color = themeColors[(stepNo - 1) % themeColors.length];

  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="${color.bg}"/>
    <rect x="20" y="20" width="600" height="260" rx="14" fill="%23ffffff" stroke="${color.primary}" stroke-width="3" stroke-dasharray="2,2"/>
    
    <!-- Header -->
    <text x="50" y="60" font-family="system-ui, sans-serif" font-weight="bold" font-size="22" fill="${color.text}">示意图 ${seq}: ${title}</text>
    <text x="50" y="90" font-family="system-ui, sans-serif" font-size="14" fill="%236b7280" font-weight="600">检测部位: ${position}</text>

    <!-- UI Wireframe illustration content -->
    <g transform="translate(50, 110)">
      <!-- Panel bar -->
      <rect x="0" y="0" width="540" height="120" rx="8" fill="%23f3f4f6" stroke="%23d1d5db" stroke-width="1.5"/>
      <line x1="0" y1="35" x2="540" y2="35" stroke="%23e5e7eb" stroke-width="1.5"/>
      <circle cx="15" cy="18" r="5" fill="%23ef4444"/>
      <circle cx="30" cy="18" r="5" fill="%23f59e0b"/>
      <circle cx="45" cy="18" r="5" fill="%2310b981"/>
      <text x="65" y="22" font-family="monospace" font-size="11" fill="%239ca3af">QMA-10 // MARKING_SYS_v2.4</text>
      
      <!-- Graphic Content -->
      <g transform="translate(15, 45)">
        <!-- Waveform / Inspection box -->
        <rect x="10" y="10" width="120" height="50" rx="4" fill="%23ffffff" stroke="${color.primary}" stroke-width="2"/>
        <path d="M 15 35 Q 45 15, 75 45 T 125 25" fill="none" stroke="${color.primary}" stroke-width="1.5"/>
        <text x="15" y="22" font-family="monospace" font-size="9" fill="${color.text}">WAVE_ANALYSIS</text>

        <!-- Mechanical model graphic -->
        <rect x="160" y="10" width="160" height="25" rx="3" fill="%23374151"/>
        <line x1="240" y1="35" x2="240" y2="60" stroke="%234b5563" stroke-width="6"/>
        <polygon points="230,60 250,60 240,70" fill="%23ef4444"/>
        <text x="330" y="25" font-family="system-ui" font-size="12" fill="%234b5563" font-weight="bold">主要故障: ${fault}</text>
        <text x="330" y="45" font-family="system-ui" font-size="11" fill="%23dc2626" font-weight="bold">历史发生频次: ${count} 次</text>
      </g>
    </g>

    <!-- Footer timestamp -->
    <text x="50" y="260" font-family="monospace" font-size="11" fill="%239ca3af">TS: ${new Date().toISOString().replace('T', ' ').substring(0, 19)} // INDUSTRIAL CLOSED-LOOP STANDARDS</text>
  </svg>`;
}

// Generates a mock work site photograph dynamically representing machine views or reports 
export function makeLivePhotoSvg(title: string, subtitle: string = "现场采集设备状态"): string {
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
    <rect width="100%" height="100%" fill="%231f2937"/>
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:%233b82f6;stop-opacity:0.1" />
        <stop offset="100%" style="stop-color:%231d4ed8;stop-opacity:0.3" />
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(%23grad)" />
    
    <!-- Camera Overlay HUD -->
    <rect x="20" y="20" width="560" height="360" fill="none" stroke="%2310b981" stroke-width="1.5" stroke-opacity="0.6"/>
    <!-- Corners -->
    <path d="M 20 50 L 20 20 L 50 20" fill="none" stroke="%2310b981" stroke-width="4"/>
    <path d="M 580 50 L 580 20 L 550 20" fill="none" stroke="%2310b981" stroke-width="4"/>
    <path d="M 20 350 L 20 380 L 50 380" fill="none" stroke="%2310b981" stroke-width="4"/>
    <path d="M 580 350 L 580 380 L 550 380" fill="none" stroke="%2310b981" stroke-width="4"/>

    <!-- Crosshair -->
    <circle cx="300" cy="200" r="40" fill="none" stroke="%2310b981" stroke-width="1" stroke-opacity="0.4"/>
    <line x1="300" y1="150" x2="300" y2="250" stroke="%2310b981" stroke-dasharray="5,5" stroke-opacity="0.4"/>
    <line x1="250" y1="200" x2="350" y2="200" stroke="%2310b981" stroke-dasharray="5,5" stroke-opacity="0.4"/>

    <!-- Labels -->
    <text x="40" y="60" font-family="monospace" font-size="16" fill="%2310b981" font-weight="bold">REC â— LIVE</text>
    <text x="40" y="90" font-family="monospace" font-size="12" fill="%239ca3af">ISO 800 | 1/120s | f2.8</text>
    <text x="40" y="110" font-family="monospace" font-size="12" fill="%239ca3af">BATTERY: 94%</text>

    <!-- Big Center Stamp text indicating status -->
    <g transform="translate(300, 200)" text-anchor="middle">
      <rect x="-210" y="-40" width="420" height="80" rx="10" fill="%23111827" fill-opacity="0.85" stroke="%2310b981" stroke-width="2"/>
      <text x="0" y="-12" font-family="system-ui, sans-serif" font-size="20" font-weight="bold" fill="%23ffffff">${title}</text>
      <text x="0" y="20" font-family="system-ui, sans-serif" font-size="14" fill="%239ca3af">${subtitle}</text>
    </g>

    <!-- Datetime stamp -->
    <text x="40" y="350" font-family="monospace" font-size="14" fill="%2310b981" font-weight="bold">TIMESTAMP: ${new Date().toISOString().replace('T', ' ').substring(0, 19)}</text>
    <text x="40" y="370" font-family="monospace" font-size="12" fill="%239ca3af">DEVICE: ERP_QMA10_MARKING</text>
  </svg>`;
}
