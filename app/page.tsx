"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import nerdamer from "nerdamer/all";
import { evaluate } from "mathjs";

const Plot: any = dynamic(() => import("react-plotly.js"), { ssr: false });

type View = "home" | "login" | "signup" | "dashboard" | "maths" | "graph" | "tutor" | "games" | "reality" | "history";
type Student = { name: string; email: string; xp: number; streak: number; level: number };
type AppearanceTheme = "midnight" | "light" | "ocean" | "sunset";
type AppearanceAccent = "violet" | "teal" | "rose";
type Appearance = { theme: AppearanceTheme; accent: AppearanceAccent; waves: boolean; reducedMotion: boolean; textScale: number };
type DailyXp = Record<string, number>;

const defaultAppearance: Appearance = { theme: "midnight", accent: "violet", waves: true, reducedMotion: false, textScale: 100 };
const appearanceThemes: { id: AppearanceTheme; label: string }[] = [
  { id: "midnight", label: "Midnight" },
  { id: "light", label: "Light" },
  { id: "ocean", label: "Ocean" },
  { id: "sunset", label: "Sunset" },
];
const appearanceAccents: { id: AppearanceAccent; label: string; color: string }[] = [
  { id: "violet", label: "Violet", color: "#7c72ff" },
  { id: "teal", label: "Teal", color: "#0faaa4" },
  { id: "rose", label: "Rose", color: "#e65391" },
];
const appearanceChartThemes: Record<AppearanceTheme, { panel: string; text: string; grid: string }> = {
  midnight: { panel: "#11162a", text: "#f4f7ff", grid: "#29304a" },
  light: { panel: "#ffffff", text: "#17203a", grid: "#d9deea" },
  ocean: { panel: "#0d2f39", text: "#e9fbff", grid: "#20505a" },
  sunset: { panel: "#35202b", text: "#fff3ec", grid: "#5a3b48" },
};
const appearanceChartAccents: Record<AppearanceAccent, { line: string; fill: string }> = {
  violet: { line: "#7c72ff", fill: "rgba(124,114,255,.12)" },
  teal: { line: "#0faaa4", fill: "rgba(15,170,164,.12)" },
  rose: { line: "#e65391", fill: "rgba(230,83,145,.12)" },
};

function isAppearance(value: unknown): value is Appearance {
  if (typeof value !== "object" || value === null) return false;
  const saved = value as Record<string, unknown>;
  return ["midnight", "light", "ocean", "sunset"].includes(String(saved.theme))
    && ["violet", "teal", "rose"].includes(String(saved.accent))
    && typeof saved.waves === "boolean"
    && typeof saved.reducedMotion === "boolean"
    && typeof saved.textScale === "number"
    && [90, 100, 110, 120].includes(saved.textScale);
}

const lessons = [
  ["1", "Mathematical Foundations", "Variables, functions, domain and ranges", "Locked"],
  ["2", "Limits and Continuity", "Limits, continuity and discontinuity", "Locked"],
  ["3", "Introduction to Differentiation", "Rate of change, secants and tangents", "Locked"],
  ["4", "Basic Differentiation Rules", "Power, product and quotient rules", "Active"],
  ["5", "Advanced Techniques", "Chain, implicit and parametric differentiation", "Locked"],
  ["6", "Higher-Order Differentiation", "Second derivatives and nth derivatives", "Locked"],
  ["7", "Multivariable Differentiation", "Partial derivatives and gradients", "Locked"],
  ["8", "Applications", "Optimisation, maxima and related rates", "Locked"],
  ["9", "Advanced Applications", "Taylor series and L'Hôpital's rule", "Locked"],
];

const challenge = [
  ["Beginner", "What is the derivative of x?", "1"],
  ["Beginner", "What is d/dx (5)?", "0"],
  ["Easy", "Differentiate x².", "2*x"],
  ["Easy", "Differentiate 3x³.", "9*x^2"],
  ["Intermediate", "Differentiate sin(x).", "cos(x)"],
  ["Intermediate", "Differentiate x·x³.", "4*x^3"],
  ["Advanced", "Differentiate (x²+1)³.", "6*x*(x^2+1)^2"],
  ["Advanced", "Differentiate ln(x).", "1/x"],
  ["Expert", "Differentiate sin(x²).", "2*x*cos(x^2)"],
  ["Expert", "Differentiate e^(2x).", "2*e^(2*x)"],
];

type DailyChallengeQuestion = { tier: string; prompt: string; answer: string; hint: string };
const challengeLevelNames = ["Basic", "Intermediate", "Advanced"] as const;
const dailyChallengeLevels: DailyChallengeQuestion[][] = [
  [
    { tier: "BASIC · POWER RULE", prompt: "What is the derivative of x?", answer: "1", hint: "The derivative of x is 1." },
    { tier: "BASIC · CONSTANTS", prompt: "Differentiate f(x) = 5.", answer: "0", hint: "A constant does not change as x changes." },
    { tier: "BASIC · POWER RULE", prompt: "Differentiate x².", answer: "2*x", hint: "Bring the exponent down, then subtract 1 from it." },
    { tier: "BASIC · POWER RULE", prompt: "Differentiate 3x³.", answer: "9*x^2", hint: "Multiply the coefficient by the exponent." },
    { tier: "BASIC · POWER RULE", prompt: "Differentiate x⁴.", answer: "4*x^3", hint: "Use d/dx(xⁿ) = n·xⁿ⁻¹." },
    { tier: "BASIC · CONSTANT MULTIPLE", prompt: "Differentiate 5x².", answer: "10*x", hint: "Keep the 5, then apply the power rule to x²." },
    { tier: "BASIC · SUM RULE", prompt: "Differentiate 2x³ + 3x.", answer: "6*x^2+3", hint: "Differentiate each term separately." },
    { tier: "BASIC · LINEAR FUNCTIONS", prompt: "Differentiate 7x - 4.", answer: "7", hint: "The slope of ax + b is a." },
    { tier: "BASIC · SUM RULE", prompt: "Differentiate 4x² - 3x + 1.", answer: "8*x-3", hint: "Differentiate each term; the constant becomes zero." },
    { tier: "BASIC · POWER RULE", prompt: "Differentiate 6x⁵.", answer: "30*x^4", hint: "Multiply 6 by 5 and lower the exponent by one." },
  ],
  [
    { tier: "INTERMEDIATE · TRIGONOMETRY", prompt: "Differentiate sin(x).", answer: "cos(x)", hint: "The derivative of sine is cosine." },
    { tier: "INTERMEDIATE · TRIGONOMETRY", prompt: "Differentiate cos(x).", answer: "-sin(x)", hint: "The derivative of cosine is negative sine." },
    { tier: "INTERMEDIATE · EXPONENTIALS", prompt: "Differentiate eˣ.", answer: "e^x", hint: "The natural exponential is its own derivative." },
    { tier: "INTERMEDIATE · LOGARITHMS", prompt: "Differentiate ln(x).", answer: "1/x", hint: "The derivative of ln(x) is 1/x." },
    { tier: "INTERMEDIATE · PRODUCT RULE", prompt: "Differentiate x² sin(x).", answer: "2*x*sin(x)+x^2*cos(x)", hint: "Use (uv)' = u'v + uv'." },
    { tier: "INTERMEDIATE · SIMPLIFY FIRST", prompt: "Differentiate (x² + 1) / x.", answer: "1-1/x^2", hint: "Rewrite it as x + 1/x before differentiating." },
    { tier: "INTERMEDIATE · PRODUCT RULE", prompt: "Differentiate (x + 1)(x - 2).", answer: "2*x-1", hint: "Expand first, or use the product rule." },
    { tier: "INTERMEDIATE · NEGATIVE POWERS", prompt: "Differentiate 1/x².", answer: "-2/x^3", hint: "Rewrite 1/x² as x⁻²." },
    { tier: "INTERMEDIATE · ROOTS", prompt: "Differentiate √x.", answer: "1/(2*sqrt(x))", hint: "Rewrite √x as x^(1/2), then use the power rule." },
    { tier: "INTERMEDIATE · COMBINED RULES", prompt: "Differentiate 2x⁴ - 3x² + 5x.", answer: "8*x^3-6*x+5", hint: "Apply the power rule term by term." },
  ],
  [
    { tier: "ADVANCED · CHAIN RULE", prompt: "Differentiate (x² + 1)³.", answer: "6*x*(x^2+1)^2", hint: "Differentiate the outside power, then multiply by the derivative of x² + 1." },
    { tier: "ADVANCED · CHAIN RULE", prompt: "Differentiate sin(x²).", answer: "2*x*cos(x^2)", hint: "The chain rule adds the derivative of the inside, x²." },
    { tier: "ADVANCED · CHAIN RULE", prompt: "Differentiate e^(2x).", answer: "2*e^(2*x)", hint: "Differentiate eᵘ as eᵘ·u′." },
    { tier: "ADVANCED · CHAIN RULE", prompt: "Differentiate ln(3x + 1).", answer: "3/(3*x+1)", hint: "For ln(u), the derivative is u′/u." },
    { tier: "ADVANCED · PRODUCT RULE", prompt: "Differentiate x²eˣ.", answer: "e^x*(x^2+2*x)", hint: "Use the product rule; eˣ stays eˣ when differentiated." },
    { tier: "ADVANCED · QUOTIENT RULE", prompt: "Differentiate (x² + 1) / (x - 1).", answer: "(x^2-2*x-1)/(x-1)^2", hint: "Use (u/v)' = (u'v - uv') / v²." },
    { tier: "ADVANCED · CHAIN RULE", prompt: "Differentiate cos(x² + 1).", answer: "-2*x*sin(x^2+1)", hint: "Differentiate cosine, then multiply by the derivative of x² + 1." },
    { tier: "ADVANCED · CHAIN RULE", prompt: "Differentiate (3x² - 2)⁴.", answer: "24*x*(3*x^2-2)^3", hint: "The outside derivative contributes 4(3x² - 2)³; the inside derivative is 6x." },
    { tier: "ADVANCED · PRODUCT RULE", prompt: "Differentiate x ln(x).", answer: "ln(x)+1", hint: "Use the product rule on x and ln(x)." },
    { tier: "ADVANCED · CHAIN RULE", prompt: "Differentiate √(2x + 5).", answer: "1/sqrt(2*x+5)", hint: "Rewrite as (2x + 5)^(1/2) and apply the chain rule." },
  ],
];

function cleanExpression(raw: string) {
  return raw.trim().replace(/^y\s*=\s*/i, "").replace(/^f\s*\(\s*x\s*\)\s*=\s*/i, "");
}
function evaluateNumber(expr: string, x: number): number | null {
  try {
    const value = Number(evaluate(expr, { x }));
    return Number.isFinite(value) ? value : null;
  } catch { return null; }
}
function formatNumber(n: number) { return Number(n.toFixed(4)).toString(); }
function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function readDailyXp(raw: string | null): DailyXp {
  if (!raw) return {};
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Saved daily XP history has an unexpected format.");
  }
  const valid = Object.entries(parsed).every(([date, points]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(date) && typeof points === "number" && Number.isFinite(points) && points >= 0
  );
  if (!valid) throw new Error("Saved daily XP history contains invalid entries.");
  return parsed as DailyXp;
}
function dailyXpKey(email: string) {
  return `pithon-daily-xp-${email.toLowerCase()}`;
}
function equivalentMathExpressions(left:string,right:string) {
  const difference=nerdamer(`(${cleanExpression(left)})-(${cleanExpression(right)})`).toString();
  return nerdamer(difference).toString()==="0";
}

export default function Pithon() {
  const [view, setView] = useState<View>("home");
  const [appearance, setAppearance] = useState<Appearance>(defaultAppearance);
  const [appearanceReady, setAppearanceReady] = useState(false);
  const [appearanceNotice, setAppearanceNotice] = useState("");
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [activityWarning, setActivityWarning] = useState("");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("pithon-student");
    if (saved) setStudent(JSON.parse(saved));
    const hash = window.location.hash.replace("#", "") as View;
    if (["home","login","signup","dashboard","maths","graph","tutor","games","reality","history"].includes(hash)) setView(hash);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pithon-appearance");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (isAppearance(parsed)) setAppearance(parsed);
        else setAppearanceNotice("Saved appearance settings were invalid; using the default look.");
      }
    } catch {
      setAppearanceNotice("Appearance settings could not be loaded; using the default look for this visit.");
    } finally {
      setAppearanceReady(true);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = appearance.theme;
    root.dataset.accent = appearance.accent;
    root.dataset.waves = String(appearance.waves);
    root.dataset.motion = appearance.reducedMotion ? "reduce" : "full";
    root.style.fontSize = `${appearance.textScale}%`;
    if (!appearanceReady) return;
    try {
      localStorage.setItem("pithon-appearance", JSON.stringify(appearance));
    } catch {
      setAppearanceNotice("Your appearance is active for this visit but could not be saved in this browser.");
    }
  }, [appearance, appearanceReady]);

  function updateAppearance(update: Partial<Appearance>) {
    setAppearance(current => ({ ...current, ...update }));
    setAppearanceNotice("");
  }

  function navigate(next: View) {
    if (next === "dashboard" && !student) {
      setView("login");
      window.location.hash = "login";
      return;
    }
    setView(next);
    window.location.hash = next;
  }
  function clickSound() {
    if (!sound || typeof window.AudioContext === "undefined") return;
    const context = audioContextRef.current ?? new window.AudioContext();
    audioContextRef.current = context;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startTime = context.currentTime;
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(720, startTime);
    oscillator.frequency.exponentialRampToValueAtTime(380, startTime + 0.035);
    gain.gain.setValueAtTime(0.018, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.035);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    const play = () => {
      oscillator.start();
      oscillator.stop(context.currentTime + 0.035);
    };
    if (context.state === "suspended") {
      void context.resume().then(play).catch(error => console.error("Could not resume click audio.", error));
    } else {
      play();
    }
  }
  function handleButtonClick(event: MouseEvent<HTMLElement>) {
    if (event.target instanceof Element && event.target.closest("button")) clickSound();
  }
  function award(points: number) {
    if (!student) return;
    const updated = { ...student, xp: student.xp + points, level: 1 + Math.floor((student.xp + points) / 250) };
    setStudent(updated);
    localStorage.setItem("pithon-student", JSON.stringify(updated));
    try {
      const key = dailyXpKey(student.email);
      const dailyXp = readDailyXp(localStorage.getItem(key));
      const today = localDateKey(new Date());
      dailyXp[today] = (dailyXp[today] || 0) + points;
      localStorage.setItem(key, JSON.stringify(dailyXp));
      setActivityWarning("");
    } catch {
      setActivityWarning("XP was added, but the weekly activity chart could not be updated in this browser.");
    }
  }
  function register() {
    setAuthError("");
    if (!authName.trim() || !authEmail.includes("@") || authPassword.length < 6) {
      setAuthError("Enter a name, valid email and a password of at least 6 characters.");
      return;
    }
    const newStudent = { name: authName.trim(), email: authEmail.trim(), xp: 120, streak: 3, level: 1 };
    setStudent(newStudent);
    localStorage.setItem("pithon-student", JSON.stringify(newStudent));
    localStorage.setItem(`pithon-password-${authEmail}`, btoa(authPassword));
    setView("dashboard");
    window.location.hash = "dashboard";
  }
  function login() {
    setAuthError("");
    const stored = localStorage.getItem(`pithon-password-${authEmail}`);
    if (!authEmail.includes("@") || (stored && atob(stored) !== authPassword)) {
      setAuthError("Email or password is incorrect.");
      return;
    }
    const saved = localStorage.getItem("pithon-student");
    const profile = saved ? JSON.parse(saved) : { name: authEmail.split("@")[0], email: authEmail, xp: 120, streak: 3, level: 1 };
    setStudent(profile);
    localStorage.setItem("pithon-student", JSON.stringify(profile));
    setView("dashboard");
    window.location.hash = "dashboard";
  }
  function logout() { setStudent(null); setActivityWarning(""); localStorage.removeItem("pithon-student"); navigate("home"); }

  const authenticated = student !== null;

  return (
    <main className="app-shell" onClickCapture={handleButtonClick}>
      <div className="ambient-waves" aria-hidden="true">
        <svg className="wave-layer wave-layer-back" viewBox="0 0 3200 900" preserveAspectRatio="none">
          <path d="M0 400 C100 300 300 300 400 400 C500 500 700 500 800 400 C900 300 1100 300 1200 400 C1300 500 1500 500 1600 400 C1700 300 1900 300 2000 400 C2100 500 2300 500 2400 400 C2500 300 2700 300 2800 400 C2900 500 3100 500 3200 400 V900 H0Z" />
        </svg>
        <svg className="wave-layer wave-layer-front" viewBox="0 0 3200 900" preserveAspectRatio="none">
          <path d="M0 560 C100 470 300 470 400 560 C500 650 700 650 800 560 C900 470 1100 470 1200 560 C1300 650 1500 650 1600 560 C1700 470 1900 470 2000 560 C2100 650 2300 650 2400 560 C2500 470 2700 470 2800 560 C2900 650 3100 650 3200 560 V900 H0Z" />
        </svg>
      </div>
      <div className="math-symbol-field" aria-hidden="true">
        {["∑", "∫", "π", "∂", "√", "∞", "Δ", "θ", "λ", "∇", "f′(x)"].map((symbol, index) => (
          <span key={index} className={`math-symbol math-symbol-${index + 1}`}>{symbol}</span>
        ))}
      </div>
      <nav className="top-nav">
        <button className="brand" onClick={() => navigate("home")} aria-label="PI-THON home"><span className="brand-mark">±</span><span>PI-THON</span></button>
        <div className="nav-links">
          {authenticated ? (
            <>
              <button className={view === "dashboard" ? "active" : ""} onClick={() => navigate("dashboard")}>Dashboard</button>
              <button className={view === "maths" ? "active" : ""} onClick={() => navigate("maths")}>Maths Cracks</button>
              <button className={view === "reality" ? "active" : ""} onClick={() => navigate("reality")}>Reality Problems</button>
              <button className={view === "games" ? "active" : ""} onClick={() => navigate("games")}>Games</button>
            </>
          ) : (
            <>
              <button onClick={() => navigate("home")}>Home</button>
              <button className={view === "maths" ? "active" : ""} onClick={() => navigate("maths")}>Learn</button>
              <button className={view === "reality" ? "active" : ""} onClick={() => navigate("reality")}>Experiments</button>
              <button className={view === "games" ? "active" : ""} onClick={() => navigate("games")}>Games</button>
              <button onClick={() => navigate("login")}>Login</button>
            </>
          )}
        </div>
        <div className="nav-actions">
          <button className="icon-button" onClick={() => updateAppearance({ theme: appearance.theme === "light" ? "midnight" : "light" })} title="Toggle light and dark theme" aria-label="Toggle light and dark theme">{appearance.theme === "light" ? "☀" : "☾"}</button>
          <button className="icon-button" onClick={() => setSound(!sound)} title="Toggle click sounds" aria-label="Toggle click sounds">{sound ? "🔊" : "🔇"}</button>
          <button className="customize-trigger" onClick={() => setCustomizeOpen(value => !value)} aria-expanded={customizeOpen} aria-controls={customizeOpen ? "appearance-panel" : undefined}>Customize</button>
          {authenticated && <button className="avatar" onClick={() => navigate("dashboard")}>{student.name.charAt(0).toUpperCase()}<small>{student.level}</small></button>}
        </div>
      </nav>
      {customizeOpen && <AppearancePanel appearance={appearance} onChange={updateAppearance} notice={appearanceNotice} onClose={() => setCustomizeOpen(false)} />}

      {view === "home" && <Home navigate={navigate} />}
      {view === "login" && <Auth mode="login" name={authName} setName={setAuthName} email={authEmail} setEmail={setAuthEmail} password={authPassword} setPassword={setAuthPassword} error={authError} submit={login} navigate={navigate} />}
      {view === "signup" && <Auth mode="signup" name={authName} setName={setAuthName} email={authEmail} setEmail={setAuthEmail} password={authPassword} setPassword={setAuthPassword} error={authError} submit={register} navigate={navigate} />}
      {authenticated && view === "dashboard" && <Dashboard student={student} navigate={navigate} logout={logout} activityWarning={activityWarning} />}
      {!authenticated && view === "dashboard" && <Auth mode="login" name={authName} setName={setAuthName} email={authEmail} setEmail={setAuthEmail} password={authPassword} setPassword={setAuthPassword} error={authError} submit={login} navigate={navigate} />}
      {view === "maths" && <MathsLab award={award} navigate={navigate} signedIn={authenticated} />}
      {view === "graph" && <GraphStudioInteractive award={award} appearance={appearance} />}
      {view === "tutor" && <MathCoach student={student} />}
      {view === "games" && <Games award={award} signedIn={authenticated} />}
      {view === "reality" && <RealityLab appearance={appearance} />}
      {view === "history" && <HistoryInteractive />}

      <button className="floating assistant-float" onClick={() => {setAssistantOpen(open=>!open);setCalculatorOpen(false);}} aria-label={assistantOpen?"Close Math Coach":"Open offline Math Coach"} aria-pressed={assistantOpen} title="Math Coach with voice assistant">∂<span>Math Coach</span></button>
      <button className="floating calculator-float" onClick={() => {setCalculatorOpen(open=>!open);setAssistantOpen(false);}} aria-label={calculatorOpen?"Close calculator":"Open calculator"} aria-pressed={calculatorOpen} title="Scientific calculator">⌨<span>Calculator</span></button>
      {calculatorOpen && <Calculator onClose={() => setCalculatorOpen(false)} />}
      {assistantOpen && <AssistantPanel student={student} onClose={() => setAssistantOpen(false)} navigate={navigate} />}
    </main>
  );
}

function MathsLabLegacy({ award, navigate }: { award:(n:number)=>void; navigate:(v:View)=>void }) {
  const [tab, setTab] = useState<"lesson"|"challenge"|"lab">("lab");
  const [input, setInput] = useState("x^3 + 5*x^2 - 4*x + 7");
  const [original, setOriginal] = useState("");
  const [derivative, setDerivative] = useState("");
  const [second, setSecond] = useState("");
  const [error, setError] = useState("");
  const [x0, setX0] = useState(1);
  const [range, setRange] = useState(6);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");

  function solve() {
    setError("");
    try {
      const expr = cleanExpression(input);
      if (!expr) throw new Error("Enter a function of x.");
      const parsed = nerdamer(expr).toString();
      const diff = nerdamer.diff(expr, "x").toString();
      const diff2 = nerdamer.diff(diff, "x").toString();
      setOriginal(parsed); setDerivative(nerdamer(diff).toString()); setSecond(nerdamer(diff2).toString());
    } catch (e:any) { setError(e?.message || "Check the expression syntax."); }
  }
  const traces = useMemo(() => {
    if (!original || !derivative) return [];
    const xs:number[]=[]; const fs:(number|null)[]=[]; const ds:(number|null)[]=[]; const tangent:(number|null)[]=[];
    const y0=evaluateNumber(original,x0); const slope=evaluateNumber(derivative,x0);
    for(let i=0;i<=300;i++){const x=-range+(2*range*i/300);xs.push(x);fs.push(evaluateNumber(original,x));ds.push(evaluateNumber(derivative,x));tangent.push(y0!==null&&slope!==null?slope*(x-x0)+y0:null);}
    return [{x:xs,y:fs,type:"scatter",mode:"lines",name:"f(x)",line:{color:"#7c8cff",width:3}}, {x:xs,y:ds,type:"scatter",mode:"lines",name:"f′(x)",line:{color:"#22d3ee",width:3}}, {x:xs,y:tangent,type:"scatter",mode:"lines",name:"Tangent",line:{color:"#ff9f43",width:2,dash:"dash"}}];
  },[original,derivative,x0,range]);
  function submitAnswer() {
    const q=challenge[challengeIndex];
    const normalized=(v:string)=>v.toLowerCase().replace(/\s/g,"").replace(/×/g,"*");
    if(normalized(answer)===normalized(q[2])) {
      setFeedback("Correct! +20 XP");
      award(20);
      setTimeout(()=>{setChallengeIndex(i=>(i+1)%challenge.length);setAnswer("");setFeedback("");},700);
    } else setFeedback(`Not quite. Try again — hint: use the ${challengeIndex<4?"power":"appropriate differentiation"} rule.`);
  }
  return (
    <section className="platform-page">
      <aside className="side-nav compact">
        <button onClick={()=>navigate("dashboard")}>← <span>Dashboard</span></button>
        <div className="side-label">MATHS CRACKS</div>
        <button className={tab==="lesson"?"selected":""} onClick={()=>setTab("lesson")}>▦ <span>Lessons</span></button>
        <button className={tab==="challenge"?"selected":""} onClick={()=>setTab("challenge")}>◎ <span>Daily 10</span></button>
        <button className={tab==="lab"?"selected":""} onClick={()=>setTab("lab")}>∂ <span>Differentiation Lab</span></button>
        <button onClick={()=>navigate("graph")}>⌁ <span>Graph Academy</span></button>
      </aside>
      <div className="content module-page">
        {tab==="lesson" && <><header className="module-header"><div><div className="eyebrow">LEVEL 4 · BASIC RULES</div><h1>Power Rule Mastery</h1></div><button className="secondary" onClick={()=>setTab("lab")}>Open Lab</button></header><div className="lesson-layout"><article className="lesson-card"><small>CONCEPT</small><h2>If f(x) = xⁿ, then f′(x) = nxⁿ⁻¹</h2><p>Bring the original exponent down as a multiplier, then reduce the exponent by one.</p><h3>Example</h3><div className="worked">f(x)=x³<br/>f′(x)=3x³⁻¹=<b>3x²</b></div><h3>Try it</h3><p>Find d/dx (5x⁴).</p><div className="answer-row"><input placeholder="Type your answer"/><button className="primary" onClick={()=>award(10)}>Check</button></div></article><aside className="lesson-progress"><b>Lesson progress</b><div className="progress-ring">61%</div><p>Power rule</p><p>Constant multiple</p><p>Sum and difference</p></aside></div></>}
        {tab==="challenge" && <><header className="module-header"><div><div className="eyebrow">TODAY'S CHALLENGE</div><h1>10 Differentiation Questions</h1></div><b>{challengeIndex+1} / 10</b></header><div className="challenge-card"><div className="challenge-progress"><i style={{width:`${(challengeIndex+1)*10}%`}}/></div><small>{challenge[challengeIndex][0]} · {challengeIndex+1}</small><h2>{challenge[challengeIndex][1]}</h2><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Enter derivative, e.g. 2*x"/><div className="answer-actions"><button className="secondary" onClick={()=>setFeedback(`Hint: remember the ${challengeIndex<4?"power":"chain"} rule.`)}>Show hint</button><button className="primary" onClick={submitAnswer}>Submit answer</button></div>{feedback&&<div className={feedback.startsWith("Correct")?"feedback correct":"feedback"}>{feedback}</div>}</div></>}
        {tab==="lab" && <><header className="module-header"><div><div className="eyebrow">MATHEMATICS LAB</div><h1>Interactive Differentiation Lab</h1></div><button className="secondary" onClick={()=>navigate("graph")}>Open Graph Academy</button></header><div className="lab-grid"><section className="lab-panel"><label>FUNCTION OF x</label><input className="expression" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&solve()} placeholder="e.g. sin(x)*x^2"/><button className="primary full" onClick={solve}>Differentiate <span>→</span></button>{error&&<div className="form-error">{error}</div>}{derivative&&<><div className="answer-box"><small>SOLUTION</small><h2>f′(x) = {derivative}</h2>{second&&<p>Second derivative: f″(x) = {second}</p>}</div><div className="solution-steps"><b>1 · Identify</b><p>Differentiate f(x) = {original} with respect to x.</p><b>2 · Apply the rules</b><p>The symbolic engine identifies the power, chain, product or quotient structures present.</p><b>3 · Verify</b><p>The symbolic result is generated by Nerdamer and checked using the symbolic engine.</p></div></>}</section><section className="lab-panel"><div className="chart-title"><div><small>LIVE EXPLORATION</small><h2>Function &amp; derivative</h2></div><div className="legend-pills"><i/>f(x)<i/>f′(x)</div></div>{derivative?<><Plot data={traces as any} layout={{autosize:true,height:390,paper_bgcolor:"var(--panel)",plot_bgcolor:"var(--panel)",font:{color:"var(--text)"},margin:{l:45,r:20,t:20,b:45},xaxis:{gridcolor:"var(--grid)"},yaxis:{gridcolor:"var(--grid)"},legend:{orientation:"h",y:-.15}}} config={{responsive:true,displaylogo:false,scrollZoom:true}} style={{width:"100%"}} useResizeHandler/><div className="sliders"><label>Selected x <input type="range" min={-range} max={range} step=".1" value={x0} onChange={e=>setX0(Number(e.target.value))}/><b>{formatNumber(x0)}</b></label><label>Graph range <input type="range" min="3" max="12" value={range} onChange={e=>setRange(Number(e.target.value))}/><b>±{range}</b></label></div></>:<div className="empty-chart">Enter a function and select “Differentiate” to generate its graph.</div>}</section></div></>}
      </div>
    </section>
  );
}

function GraphStudio({ award }: { award:(n:number)=>void }) {
  const [formula,setFormula]=useState("a*x^2+b*x+c");const [a,setA]=useState(1);const [b,setB]=useState(0);const [c,setC]=useState(0);const [dim,setDim]=useState<"2D"|"3D">("2D");const [graphTab,setGraphTab]=useState<"function"|"derivative">("function");const [error,setError]=useState("");
  let expression=formula;
  if(graphTab==="derivative"){try{expression=nerdamer.diff(formula,"x").toString();}catch{expression="";}}
  const xs:number[]=[];const ys:(number|null)[]=[];for(let i=0;i<=160;i++){const x=-8+16*i/160;xs.push(x);try{const y=Number(evaluate(expression,{x,a,b,c}));ys.push(Number.isFinite(y)?y:null);}catch{ys.push(null);}}
  const surfaces:number[][]=[];for(let y=-5;y<=5;y+=.5){const row:number[]=[];for(let x=-5;x<=5;x+=.5){try{const z=Number(evaluate(formula,{x,y,a,b,c}));row.push(Number.isFinite(z)?z:NaN);}catch{row.push(NaN);}}surfaces.push(row);}
  const applyGraph=()=>{try{nerdamer(formula);setError("");award(10);}catch{setError("That expression could not be parsed. Try x^2, sin(x), or x^2+y^2.");}};
  return <section className="platform-page"><aside className="side-nav compact"><div className="side-label">GRAPH ACADEMY</div><button className="selected">⌁ <span>Graph Studio</span></button><button>◎ <span>2D Graphs</span></button><button>◈ <span>3D Surfaces</span></button><button>↗ <span>Derivatives</span></button></aside><div className="content module-page"><header className="module-header"><div><div className="eyebrow">GRAPH ACADEMY</div><h1>Interactive Graph Studio</h1></div><div className="segmented"><button className={dim==="2D"?"active":""} onClick={()=>setDim("2D")}>2D</button><button className={dim==="3D"?"active":""} onClick={()=>setDim("3D")}>3D</button></div></header><div className="lab-grid graph-grid"><section className="lab-panel"><label>FUNCTION</label><input className="expression" value={formula} onChange={e=>setFormula(e.target.value)} placeholder="Example: a*x^2+b*x+c"/>{formula.includes("a*x^2")&&<><div className="slider-control"><label>a <b>{a}</b></label><input type="range" min="-3" max="3" step=".1" value={a} onChange={e=>setA(Number(e.target.value))}/></div><div className="slider-control"><label>b <b>{b}</b></label><input type="range" min="-8" max="8" step=".1" value={b} onChange={e=>setB(Number(e.target.value))}/></div><div className="slider-control"><label>c <b>{c}</b></label><input type="range" min="-8" max="8" step=".1" value={c} onChange={e=>setC(Number(e.target.value))}/></div></>}<div className="graph-insight"><b>Graph insight</b><p>{a>0?"The parabola opens upward.":a<0?"The parabola opens downward.":"The graph is linear."} The vertex moves with b and c.</p></div><button className="primary full" onClick={()=>award(10)}>Apply &amp; gain 10 XP</button></section><section className="lab-panel">{dim==="2D"?<Plot data={[{x:xs,y:ys,type:"scatter",mode:"lines",line:{color:"#7c8cff",width:4}},{x:[-8,8],y:[0,0],type:"scatter",mode:"lines",line:{color:"#8993ac",width:1}}]} layout={{autosize:true,height:430,paper_bgcolor:"var(--panel)",plot_bgcolor:"var(--panel)",font:{color:"var(--text)"},margin:{l:45,r:20,t:20,b:45},xaxis:{gridcolor:"var(--grid)",zeroline:false},yaxis:{gridcolor:"var(--grid)",zeroline:false}}} config={{responsive:true,displaylogo:false,scrollZoom:true}} style={{width:"100%"}} useResizeHandler/>:<Plot data={[{z: (()=>{const z:number[][]=[];for(let y=-5;y<=5;y+=.5){const row:number[]=[];for(let x=-5;x<=5;x+=.5)row.push(a*x*x+b*x+c+y*y);z.push(row);}return z;})(),type:"surface",colorscale:"Electric"}]} layout={{autosize:true,height:430,paper_bgcolor:"var(--panel)",plot_bgcolor:"var(--panel)",font:{color:"var(--text)"},margin:{l:0,r:0,t:20,b:20}}} config={{responsive:true,displaylogo:false,scrollZoom:true}} style={{width:"100%"}} useResizeHandler/>}</section></div></div></section>;
}

function GraphStudioInteractive({ award, appearance }: { award:(n:number)=>void; appearance:Appearance }) {
  const [mode,setMode]=useState<"function"|"derivative"|"3D">("function");
  const [formula,setFormula]=useState("a*x^2+b*x+c");
  const [a,setA]=useState(1);const [b,setB]=useState(0);const [c,setC]=useState(0);
  const [error,setError]=useState("");const [rewarded,setRewarded]=useState(false);
  const quadratic=formula.replace(/\s/g,"")==="a*x^2+b*x+c";
  const expression=mode==="derivative"?safeDerivative(formula):formula;
  const chartTheme=appearanceChartThemes[appearance.theme];
  const chartAccent=appearanceChartAccents[appearance.accent];
  const xs:number[]=[];for(let i=0;i<=200;i++)xs.push(-8+16*i/200);
  const ys=xs.map(x=>evaluateNumberWithParameters(expression,x,a,b,c));
  const coords:number[]=[];for(let n=-5;n<=5;n+=.5)coords.push(n);
  const surface=mode==="3D"?coords.map(y=>coords.map(x=>{
    try {const z=Number(evaluate(formula,{x,y,a,b,c}));return Number.isFinite(z)?z:null;}
    catch{return null;}
  })):[];
  const graphValues=mode==="3D"?surface.flat():ys;
  const hasGraphData=graphValues.some(value=>value!==null);
  function chooseMode(next:"function"|"derivative"|"3D"){
    setMode(next);setError("");
    if(next==="3D"&&formula==="a*x^2+b*x+c")setFormula("x^2+y^2");
    if(next==="function"&&formula==="x^2+y^2")setFormula("a*x^2+b*x+c");
    if(next!==mode)setRewarded(false);
  }
  function plot(){
    if(!formula.trim()){setError("Enter a function first.");return;}
    try {
      nerdamer(formula);
      if(mode==="derivative")nerdamer.diff(formula,"x");
    } catch {setError("Could not parse that expression. Try x^2, sin(x), or x^2+y^2.");return;}
    if(!hasGraphData){
      setError(mode==="3D"?"This expression has no real surface values. Use a function of x and y.":"This expression has no real x-values. Use x for 2D graphs, or switch to 3D to graph x and y.");
      return;
    }
    setError("");
    if(!rewarded){award(10);setRewarded(true);}
  }
  return (
    <section className="platform-page">
      <aside className="side-nav compact">
        <div className="side-label">GRAPH ACADEMY</div>
        <button className={mode==="function"?"selected":""} onClick={()=>chooseMode("function")}>◎ <span>2D Graphs</span></button>
        <button className={mode==="3D"?"selected":""} onClick={()=>chooseMode("3D")}>◈ <span>3D Surfaces</span></button>
        <button className={mode==="derivative"?"selected":""} onClick={()=>chooseMode("derivative")}>↗ <span>Derivatives</span></button>
      </aside>
      <div className="content module-page">
        <header className="module-header"><div><div className="eyebrow">GRAPH ACADEMY</div><h1>{mode==="3D"?"3D Surface Studio":mode==="derivative"?"Derivative Graph Explorer":"Interactive Graph Studio"}</h1></div><div className="segmented"><button className={mode!=="3D"?"active":""} onClick={()=>chooseMode("function")}>2D</button><button className={mode==="3D"?"active":""} onClick={()=>chooseMode("3D")}>3D</button></div></header>
        <div className="lab-grid graph-grid">
          <section className="lab-panel graph-controls">
            <label htmlFor="studio-expression">FUNCTION {mode==="3D"?"OF x AND y":"OF x"}</label>
            <input id="studio-expression" className="expression" value={formula} onChange={e=>{setFormula(e.target.value);setError("");setRewarded(false);}} placeholder={mode==="3D"?"Example: x^2+y^2":"Example: sin(x) or x^3-2*x"}/>
            {quadratic&&mode!=="3D"&&(
              <>
                <div className="slider-control"><label>a <b>{a}</b></label><input aria-label="a coefficient" type="range" min="-3" max="3" step=".1" value={a} onChange={e=>setA(Number(e.target.value))}/></div>
                <div className="slider-control"><label>b <b>{b}</b></label><input aria-label="b coefficient" type="range" min="-8" max="8" step=".1" value={b} onChange={e=>setB(Number(e.target.value))}/></div>
                <div className="slider-control"><label>c <b>{c}</b></label><input aria-label="c coefficient" type="range" min="-8" max="8" step=".1" value={c} onChange={e=>setC(Number(e.target.value))}/></div>
              </>
            )}
            <div className="graph-insight"><b>{mode==="derivative"?"Derivative explorer":"Graph controls"}</b><p>{mode==="derivative"?"The displayed curve is f′(x), which gives the slope of your function.":quadratic?a>0?"The parabola opens upward.":a<0?"The parabola opens downward.":"The function is linear when a is zero.":"Enter any supported math expression using x (and y for 3D)."}</p></div>
            <button className="secondary" onClick={()=>{setFormula(mode==="3D"?"x^2+y^2":"a*x^2+b*x+c");setError("");setRewarded(false);}}>Reset example</button>
            <button className="primary full" onClick={plot}>Plot function</button>
            {error&&<div className="graph-error" role="alert">{error}</div>}
          </section>
          <section className="lab-panel graph-output">
            <div className="chart-title"><div><div className="eyebrow">LIVE GRAPH</div><h2>{mode==="3D"?"Surface plot":mode==="derivative"?"Derivative f′(x)":"Function f(x)"}</h2></div></div>
            {hasGraphData?mode==="3D"
              ? <Plot data={[{x:coords,y:coords,z:surface,type:"surface",colorscale:"Electric"}]} layout={{autosize:true,height:380,paper_bgcolor:chartTheme.panel,plot_bgcolor:chartTheme.panel,font:{color:chartTheme.text},margin:{l:0,r:0,t:20,b:20},scene:{xaxis:{title:"x",gridcolor:chartTheme.grid,color:chartTheme.text},yaxis:{title:"y",gridcolor:chartTheme.grid,color:chartTheme.text},zaxis:{title:"z",gridcolor:chartTheme.grid,color:chartTheme.text}}}} config={{responsive:true,displaylogo:false,scrollZoom:true}} style={{width:"100%"}} useResizeHandler/>
              : <Plot data={[{x:xs,y:ys,type:"scatter",mode:"lines",name:mode==="derivative"?"f′(x)":"f(x)",line:{color:mode==="derivative"?"#22d3ee":chartAccent.line,width:4}}]} layout={{autosize:true,height:380,paper_bgcolor:chartTheme.panel,plot_bgcolor:chartTheme.panel,font:{color:chartTheme.text},margin:{l:45,r:20,t:20,b:45},xaxis:{gridcolor:chartTheme.grid,zerolinecolor:chartTheme.grid},yaxis:{gridcolor:chartTheme.grid,zerolinecolor:chartTheme.grid}}} config={{responsive:true,displaylogo:false,scrollZoom:true}} style={{width:"100%"}} useResizeHandler/>
              : <div className="empty-chart graph-empty">{mode==="3D"?"Enter a real function of x and y to see the surface.":mode==="derivative"?"Enter a differentiable function of x to see its derivative.":"Enter a real function of x to see its graph."}</div>}
          </section>
        </div>
      </div>
    </section>
  );
}

function safeDerivative(expression:string) {
  try {return nerdamer.diff(expression,"x").toString();}
  catch {return "";}
}
function evaluateNumberWithParameters(expression:string,x:number,a:number,b:number,c:number):number|null {
  try {const value=Number(evaluate(expression,{x,a,b,c}));return Number.isFinite(value)?value:null;}
  catch {return null;}
}

type GameId = "boss" | "detective" | "slope" | "missing" | "chain";
type GameQuestion = { prompt:string; answer:string; hint:string; explanation:string; aliases?:string[]; mode?:"math"|"text" };
type GameCatalogEntry = { title:string; icon:string; description:string; levels:[GameQuestion[],GameQuestion[],GameQuestion[]] };
const gameOrder:GameId[]=["boss","detective","slope","missing","chain"];

const gameCatalog:Record<GameId,GameCatalogEntry> = {
  boss:{
    title:"Derivative Dragon",icon:"🐉",description:"Clear three increasingly difficult levels to defeat the dragon.",
    levels:[
      [
      {prompt:"The dragon launches x² at you. What is its derivative?",answer:"2*x",hint:"Bring the exponent down, then reduce it by one.",explanation:"d/dx(x²) = 2x."},
      {prompt:"A constant 7 is flying toward you. What is its derivative?",answer:"0",hint:"What is the rate of change of a constant?",explanation:"Constants do not change, so their derivative is zero."},
      {prompt:"Find the derivative of sin(x).",answer:"cos(x)",hint:"Recall the standard derivative of sine.",explanation:"d/dx(sin(x)) = cos(x)."},
      {prompt:"Find the derivative of eˣ.",answer:"e^x",hint:"The exponential eˣ is its own derivative.",explanation:"d/dx(eˣ) = eˣ."},
      ],
      [
        {prompt:"The dragon sends 2x³ - 4x. Differentiate it.",answer:"6*x^2-4",hint:"Differentiate each term with the power rule.",explanation:"The derivative of 2x³ is 6x² and the derivative of -4x is -4."},
        {prompt:"Differentiate x² sin(x).",answer:"2*x*sin(x)+x^2*cos(x)",hint:"Use the product rule: u′v + uv′.",explanation:"Differentiate x² and sin(x) separately, then combine with the product rule."},
        {prompt:"Differentiate (x² + 1)².",answer:"4*x*(x^2+1)",hint:"Use the chain rule on the outer square and inner x² + 1.",explanation:"2(x² + 1)·2x = 4x(x² + 1)."},
        {prompt:"Differentiate 1/x.",answer:"-1/x^2",hint:"Rewrite 1/x as x⁻¹.",explanation:"The power rule gives -x⁻²."},
        {prompt:"Differentiate cos(x).",answer:"-sin(x)",hint:"Cosine differentiates to negative sine.",explanation:"d/dx(cos(x)) = -sin(x)."},
      ],
      [
        {prompt:"Differentiate x²eˣ.",answer:"e^x*(x^2+2*x)",hint:"Use the product rule; eˣ is its own derivative.",explanation:"2xeˣ + x²eˣ = eˣ(x² + 2x)."},
        {prompt:"Differentiate (x³ - 2x)⁵.",answer:"5*(x^3-2*x)^4*(3*x^2-2)",hint:"Differentiate the fifth power, then multiply by the derivative of x³ - 2x.",explanation:"The chain rule gives 5(x³ - 2x)⁴(3x² - 2)."},
        {prompt:"Differentiate ln(sin(x)).",answer:"cos(x)/sin(x)",hint:"For ln(u), use u′/u.",explanation:"The derivative is cos(x)/sin(x), also written cot(x)."},
        {prompt:"Differentiate cos(x² + 1).",answer:"-2*x*sin(x^2+1)",hint:"Differentiate cosine, then multiply by the inner derivative 2x.",explanation:"The chain rule gives -sin(x² + 1)·2x."},
        {prompt:"Differentiate (x² + 1)/(x - 1).",answer:"(x^2-2*x-1)/(x-1)^2",hint:"Apply the quotient rule, keeping the denominator squared.",explanation:"The quotient-rule numerator simplifies to x² - 2x - 1."},
      ],
    ],
  },
  detective:{
    title:"Graph Detective",icon:"🔎",description:"Read the clues and identify what a graph is telling you.",
    levels:[
      [
      {prompt:"A curve has a minimum at x = 2. What is its slope there?",answer:"0",hint:"At a smooth turning point, the tangent is horizontal.",explanation:"The tangent at a smooth minimum is horizontal, so f′(2) = 0."},
      {prompt:"A graph is rising as x increases. What is true about its derivative?",answer:"positive",aliases:["greater than zero","above zero","+"],mode:"text",hint:"A rising curve has an upward slope.",explanation:"A positive derivative means the function is increasing."},
      {prompt:"Which shape matches y = x²?",answer:"upward parabola",aliases:["parabola","u-shaped","opens upward"],mode:"text",hint:"It is U-shaped and has its lowest point at the origin.",explanation:"The positive x² coefficient makes the parabola open upward."},
      ],
      [
        {prompt:"If f′(x) > 0 on an interval, what is f doing there?",answer:"increasing",aliases:["rising","going up"],mode:"text",hint:"A positive derivative means the tangent slopes upward.",explanation:"A positive derivative means the function is increasing."},
        {prompt:"If f″(x) < 0 near a point, which way does the graph curve?",answer:"concave down",aliases:["downward concave","curves downward"],mode:"text",hint:"Negative second derivative means the slope is decreasing.",explanation:"A negative second derivative indicates concave-down curvature."},
        {prompt:"A smooth local maximum occurs at x = a. What is f′(a)?",answer:"0",hint:"At a smooth maximum, the tangent is horizontal.",explanation:"The first derivative is zero at a smooth local maximum."},
        {prompt:"If f′(x) = 2x, where is the function decreasing?",answer:"x<0",aliases:["negative x","x is less than zero"],mode:"text",hint:"Find where 2x is negative.",explanation:"2x < 0 when x < 0, so f decreases there."},
      ],
      [
        {prompt:"If f′(x) = (x - 1)(x + 2), on which intervals is f increasing?",answer:"x<-2 or x>1",aliases:["x<-2 and x>1","(-infinity,-2) and (1,infinity)","outside -2 and 1"],mode:"text",hint:"The product is positive when both factors have the same sign.",explanation:"The derivative is positive for x < -2 and for x > 1."},
        {prompt:"If f″(x) = 6x, where is the possible inflection point?",answer:"0",aliases:["x=0"],hint:"A possible inflection occurs where the second derivative changes sign.",explanation:"6x changes sign at x = 0."},
        {prompt:"The derivative changes from positive to negative at a smooth stationary point. What type of point is it?",answer:"local maximum",aliases:["maximum","relative maximum"],mode:"text",hint:"The function rises before the point and falls after it.",explanation:"A positive-to-negative derivative change identifies a local maximum."},
        {prompt:"If f′(x) < 0 everywhere on an interval, what does the graph do?",answer:"decreases",aliases:["is decreasing","falls"],mode:"text",hint:"A negative derivative means the tangent slopes downward.",explanation:"The function decreases wherever its derivative is negative."},
      ],
    ],
  },
  slope:{
    title:"Slope Master",icon:"📐",description:"Differentiate each function and find the slope at the given point.",
    levels:[
      [
      {prompt:"What is the slope of y = 3x + 2 at x = 5?",answer:"3",hint:"A straight line y = mx + b has slope m.",explanation:"The derivative of 3x + 2 is 3 everywhere."},
      {prompt:"What is the slope of y = x² at x = 4?",answer:"8",hint:"Differentiate x², then substitute x = 4.",explanation:"y′ = 2x, so y′(4) = 8."},
      {prompt:"What is the slope of y = sin(x) at x = 0?",answer:"1",hint:"Differentiate sine, then evaluate cos(0).",explanation:"y′ = cos(x), and cos(0) = 1."},
      ],
      [
        {prompt:"What is the slope of y = x³ - 2x at x = 2?",answer:"10",hint:"Differentiate to get 3x² - 2, then substitute 2.",explanation:"3(2²) - 2 = 10."},
        {prompt:"What is the slope of y = ln(x) at x = e?",answer:"1/e",hint:"The derivative is 1/x.",explanation:"y′(e) = 1/e."},
        {prompt:"What is the slope of y = (x + 1)/(x - 1) at x = 2?",answer:"-2",hint:"Use the quotient rule and then substitute x = 2.",explanation:"The derivative is -2/(x - 1)², which equals -2 at x = 2."},
        {prompt:"What is the slope of y = cos(x) at x = 0?",answer:"0",hint:"Differentiate cosine, then evaluate -sin(0).",explanation:"The slope is -sin(0) = 0."},
      ],
      [
        {prompt:"What is the slope of y = (x² + 1)³ at x = 1?",answer:"24",hint:"The derivative is 6x(x² + 1)².",explanation:"6·1·(1 + 1)² = 24."},
        {prompt:"What is the slope of y = e^(2x) at x = 0?",answer:"2",hint:"Use the chain rule: the derivative is 2e^(2x).",explanation:"2e⁰ = 2."},
        {prompt:"What is the slope of y = sin(x²) at x = √(π/2)?",answer:"0",hint:"The derivative is 2x cos(x²); here x² = π/2.",explanation:"cos(π/2) = 0, so the slope is zero."},
        {prompt:"What is the slope of y = x² ln(x) at x = 1?",answer:"1",hint:"Use the product rule, then substitute x = 1.",explanation:"y′ = 2x ln(x) + x, so y′(1) = 1."},
      ],
    ],
  },
  missing:{
    title:"Missing Function",icon:"🧩",description:"Work backwards from a derivative to find one possible original function.",
    levels:[
      [
      {prompt:"If f′(x) = 2x, what is one possible f(x)?",answer:"x^2",hint:"Reverse the power rule: increase the power and divide by it.",explanation:"The derivative of x² is 2x. Any added constant would also work."},
      {prompt:"If f′(x) = cos(x), what is one possible f(x)?",answer:"sin(x)",hint:"Which function has derivative cos(x)?",explanation:"The derivative of sin(x) is cos(x)."},
      {prompt:"If f′(x) = 3, what is one possible f(x)?",answer:"3*x",hint:"What function has a constant slope of 3?",explanation:"The derivative of 3x is 3."},
      ],
      [
        {prompt:"If f′(x) = 6x² - 4, what is one possible f(x)?",answer:"2*x^3-4*x",hint:"Integrate each power term, increasing its exponent and dividing by the new exponent.",explanation:"The derivative of 2x³ - 4x is 6x² - 4."},
        {prompt:"If f′(x) = 2x + 3, what is one possible f(x)?",answer:"x^2+3*x",hint:"Find an antiderivative of each term separately.",explanation:"The derivative of x² + 3x is 2x + 3."},
        {prompt:"If f′(x) = eˣ + 1/x, what is one possible f(x)?",answer:"e^x+ln(x)",hint:"Integrate eˣ and 1/x separately.",explanation:"An antiderivative is eˣ + ln(x)."},
        {prompt:"If f′(x) = cos(x) - sin(x), what is one possible f(x)?",answer:"sin(x)+cos(x)",hint:"Remember that the derivative of cos(x) is -sin(x).",explanation:"The derivative of sin(x) + cos(x) is cos(x) - sin(x)."},
      ],
      [
        {prompt:"If f′(x) = 4x(2x² + 1)³, what is one possible f(x)?",answer:"(2*x^2+1)^4/4",hint:"Look for an inside function whose derivative is 4x.",explanation:"The derivative of (2x² + 1)⁴/4 is 4x(2x² + 1)³."},
        {prompt:"If f′(x) = 2x e^(x²), what is one possible f(x)?",answer:"e^(x^2)",hint:"The inside x² has derivative 2x.",explanation:"The chain rule gives d/dx(e^(x²)) = 2x e^(x²)."},
        {prompt:"If f′(x) = ln(x) + 1, what is one possible f(x)?",answer:"x*ln(x)",hint:"Try differentiating x ln(x) with the product rule.",explanation:"The derivative of x ln(x) is ln(x) + 1."},
        {prompt:"If f′(x) = (x² - 1)/x², what is one possible f(x)?",answer:"x+1/x",hint:"Rewrite the derivative as 1 - 1/x².",explanation:"The derivative of x + 1/x is 1 - 1/x²."},
      ],
    ],
  },
  chain:{
    title:"Chain Reaction",icon:"⛓️",description:"Unwrap nested functions and keep every chain-rule factor.",
    levels:[
      [
      {prompt:"Differentiate (3x + 1)⁴.",answer:"12*(3*x+1)^3",hint:"Keep the outside power, then multiply by the derivative of 3x + 1.",explanation:"The outer derivative is 4(3x+1)³; multiplying by the inner derivative 3 gives 12(3x+1)³."},
      {prompt:"Differentiate sin(2x).",answer:"2*cos(2*x)",hint:"Differentiate sine, then multiply by the derivative of 2x.",explanation:"The chain rule gives cos(2x)·2."},
      {prompt:"Differentiate √(x² + 1).",answer:"x/sqrt(x^2+1)",hint:"Rewrite the square root as (x² + 1)^(1/2), then use the chain rule.",explanation:"The derivative is ½(x²+1)^(-1/2)·2x = x/√(x²+1)."},
      {prompt:"Differentiate e^(x²).",answer:"2*x*e^(x^2)",hint:"The derivative of e^u is e^u·u′. Here u = x².",explanation:"The chain rule gives e^(x²)·2x."},
      {prompt:"Differentiate ln(2x + 1).",answer:"2/(2*x+1)",hint:"The derivative of ln(u) is u′/u.",explanation:"With u = 2x + 1, the derivative is 2/(2x+1)."},
      ],
      [
        {prompt:"Differentiate (2x² + 3)⁵.",answer:"20*x*(2*x^2+3)^4",hint:"Differentiate the outer fifth power and multiply by 4x.",explanation:"The chain rule gives 5(2x² + 3)⁴·4x."},
        {prompt:"Differentiate cos(3x²).",answer:"-6*x*sin(3*x^2)",hint:"The derivative of cos(u) is -sin(u)·u′.",explanation:"u = 3x² has derivative 6x, so the result is -6x sin(3x²)."},
        {prompt:"Differentiate ln(x² + 4).",answer:"2*x/(x^2+4)",hint:"For ln(u), divide u′ by u.",explanation:"The result is 2x/(x² + 4)."},
        {prompt:"Differentiate √(5x + 1).",answer:"5/(2*sqrt(5*x+1))",hint:"Use the power rule for the square root and multiply by 5.",explanation:"The chain rule gives 5/(2√(5x + 1))."},
      ],
      [
        {prompt:"Differentiate sin((x² + 1)³).",answer:"6*x*(x^2+1)^2*cos((x^2+1)^3)",hint:"There are nested functions: sine, a cube, and x² + 1.",explanation:"Multiply cos((x² + 1)³) by 3(x² + 1)² and then by 2x."},
        {prompt:"Differentiate e^(sin(2x)).",answer:"2*e^(sin(2*x))*cos(2*x)",hint:"Differentiate the exponential, then sin(2x), then 2x.",explanation:"The nested chain gives e^(sin(2x))·cos(2x)·2."},
        {prompt:"Differentiate ln(√(1 + x⁴)).",answer:"2*x^3/(1+x^4)",hint:"Rewrite ln(√u) as ½ ln(u).",explanation:"½·4x³/(1 + x⁴) = 2x³/(1 + x⁴)."},
        {prompt:"Differentiate (2x + 1)⁴(x² + 1).",answer:"8*(2*x+1)^3*(x^2+1)+2*x*(2*x+1)^4",hint:"Use the product rule; the first factor also needs the chain rule.",explanation:"Differentiate each factor in turn, then add the two products."},
      ],
    ],
  },
};

function Games({ award, signedIn }: { award:(n:number)=>void; signedIn:boolean }) {
  const [game,setGame]=useState<GameId>("boss");
  const [scores,setScores]=useState<Record<GameId,number>>({boss:0,detective:0,slope:0,missing:0,chain:0});
  const [level,setLevel]=useState(1);
  const [unlockedLevels,setUnlockedLevels]=useState<Record<GameId,number>>({boss:1,detective:1,slope:1,missing:1,chain:1});
  const [round,setRound]=useState(0);
  const [answer,setAnswer]=useState("");
  const [feedback,setFeedback]=useState("");
  const [progressNotice,setProgressNotice]=useState("");
  const [showHint,setShowHint]=useState(false);
  const [cleared,setCleared]=useState<Set<string>>(new Set());
  const current=gameCatalog[game];
  const questions=current.levels[level-1]??current.levels[0];
  const question=questions[Math.min(round,questions.length-1)];
  const complete=round===questions.length;

  useEffect(()=>{
    try {
      const savedLevels=localStorage.getItem("pithon-games-unlocked-levels");
      if(savedLevels){
        const parsed:unknown=JSON.parse(savedLevels);
        if(typeof parsed!=="object"||parsed===null||Array.isArray(parsed))throw new Error("Saved game levels have an unexpected format.");
        const values=parsed as Record<string,unknown>;
        const next:Record<GameId,number>={boss:1,detective:1,slope:1,missing:1,chain:1};
        for(const id of gameOrder){
          const value=values[id];
          if(value!==undefined){
            if(typeof value!=="number"||!Number.isInteger(value)||value<1||value>3)throw new Error("Saved game levels contain an invalid level.");
            next[id]=value;
          }
        }
        setUnlockedLevels(next);
      }
    } catch {setProgressNotice("Saved game levels could not be loaded; Level 1 remains available.");}
    if(!signedIn)return;
    try {
      const saved=JSON.parse(localStorage.getItem("pithon-games-cleared")||"[]");
      if(!Array.isArray(saved))throw new Error("Saved game progress has an unexpected format.");
      setCleared(new Set(saved.filter((item):item is string=>typeof item==="string")));
    } catch {setFeedback("Saved game progress could not be read; your current round still works normally.");}
  },[signedIn]);

  function choose(next:GameId){
    setGame(next);setLevel(1);setRound(0);setAnswer("");setFeedback("");setProgressNotice("");setShowHint(false);
  }
  function chooseLevel(next:number){
    if(next>unlockedLevels[game])return;
    setLevel(next);setRound(0);setAnswer("");setFeedback("");setShowHint(false);
  }
  function check(value=answer){
    if(complete||feedback.startsWith("Correct"))return;
    let correct=false;
    if(question.mode==="text"){
      const normalize=(text:string)=>text.toLowerCase().replace(/[\s.,!?]/g,"").replace(/×/g,"*").replace(/−/g,"-");
      correct=[question.answer,...(question.aliases||[])].some(item=>normalize(item)===normalize(value));
    }else{
      try { correct=equivalentMathExpressions(value,question.answer); }
      catch { correct=false; }
    }
    if(!correct){setFeedback("Not quite yet. Try the hint, then check your answer again.");return;}
    const key=level===1?`${game}:${round}`:`${game}:level-${level}:${round}`;
    if(signedIn&&!cleared.has(key)){
      const next=new Set(cleared);next.add(key);setCleared(next);
      localStorage.setItem("pithon-games-cleared",JSON.stringify([...next]));
      award(15);
    }
    setScores(previous=>({...previous,[game]:previous[game]+100}));
    setFeedback(`Correct! ${question.explanation}${signedIn&&!cleared.has(key)?" · +15 XP":""}`);
  }
  function advance(){
    if(round+1<questions.length){setRound(value=>value+1);setAnswer("");setFeedback("");setShowHint(false);return;}
    setRound(questions.length);setAnswer("");setFeedback("");setShowHint(false);
    if(level<current.levels.length&&unlockedLevels[game]<level+1){
      const next={...unlockedLevels,[game]:level+1};
      setUnlockedLevels(next);
      try {localStorage.setItem("pithon-games-unlocked-levels",JSON.stringify(next));}
      catch {setProgressNotice(`Level ${level+1} is unlocked for this visit but could not be saved in this browser.`);}
    }
  }
  function restart(){
    setRound(0);setAnswer("");setFeedback("");setShowHint(false);
  }

  return (
    <section className="platform-page">
      <aside className="side-nav compact">
        <div className="side-label">GAME HALL</div>
        {gameOrder.map(id=><button key={id} className={game===id?"selected":""} onClick={()=>choose(id)}>{gameCatalog[id].icon} <span>{id==="boss"?"Boss Battle":gameCatalog[id].title}</span></button>)}
      </aside>
      <div className="content module-page game-hall">
        <header className="module-header"><div><div className="eyebrow">MATHS GAME HALL · {signedIn?"XP SAVED ON THIS BROWSER":"PLAY AS A GUEST"}</div><h1>{complete?`Level ${level} complete`:current.title}</h1><p className="game-intro">{current.description}</p></div><div className="game-score"><strong>{scores[game]}</strong><span>POINTS</span></div></header>
        <div className="game-picker">{gameOrder.map(id=><button key={id} className={game===id?"selected":""} onClick={()=>choose(id)}><span>{gameCatalog[id].icon}</span><b>{id==="boss"?"Boss Battle":gameCatalog[id].title}</b><small>{gameCatalog[id].levels.reduce((total,items)=>total+items.length,0)} challenges · {unlockedLevels[id]}/3 levels</small></button>)}</div>
        <div className="game-level-picker" aria-label={`${current.title} levels`}>
          {current.levels.map((_,index)=>{
            const next=index+1;
            const locked=next>unlockedLevels[game];
            return <button key={next} className={level===next?"selected":""} onClick={()=>chooseLevel(next)} disabled={locked} aria-pressed={level===next}>{locked?"🔒":`LEVEL ${next}`}<small>{["Basics","Intermediate","Advanced"][index]}{locked?" · Clear previous level":""}</small></button>;
          })}
        </div>
        {progressNotice&&<p className="form-error" role="status">{progressNotice}</p>}
        <div className={`game-stage ${game==="boss"?"dragon-stage":""}`}>
          <section className="game-character">
            <div className={`game-character-art ${complete?"victory":""}`}>{complete?"🏆":current.icon}</div>
            <div className="game-character-title">{complete?(level===current.levels.length?"All levels cleared!":"Level unlocked!"):`${current.title} · Level ${level}`}</div>
            <p>{complete?(level===current.levels.length?"You mastered every difficulty in this game.":`You cleared the ${["Basic","Intermediate","Advanced"][level-1]} level. The next level is ready.`):"Solve each challenge to unlock the next level."}</p>
            {game==="boss"&&<><div className="health"><i style={{width:`${complete?0:Math.max(8,100-round/questions.length*100)}%`}}/></div><small>{complete?"LEVEL CLEARED":`${questions.length-round} challenges left`}</small></>}
          </section>
          <section className="game-question-card">
            {!complete?<><div className="game-question-meta"><span>LEVEL {level} · CHALLENGE {round+1} / {questions.length}</span><span>{scores[game]} POINTS</span></div><div className="challenge-progress"><i style={{width:`${round/questions.length*100}%`}}/></div><h2>{question.prompt}</h2><label className="game-answer-label" htmlFor="game-answer">Your answer</label><input id="game-answer" value={answer} onChange={event=>setAnswer(event.target.value)} onKeyDown={event=>event.key==="Enter"&&check()} placeholder="Type an answer, e.g. 2*x" disabled={feedback.startsWith("Correct")}/><div className="game-actions"><button className="secondary" onClick={()=>setShowHint(value=>!value)}>{showHint?"Hide hint":"Get a hint"}</button><button className="primary" onClick={()=>check()} disabled={feedback.startsWith("Correct")}>Check answer</button></div>{showHint&&<div className="game-hint"><b>HINT</b><p>{question.hint}</p></div>}{feedback&&<div className={`feedback ${feedback.startsWith("Correct")?"correct":""}`} role="status">{feedback}</div>}{feedback.startsWith("Correct")&&<button className="primary next-game-question" onClick={advance}>{round+1===questions.length?`Finish Level ${level}`:"Next challenge"} →</button>}</>:<div className="game-complete"><div className="eyebrow">{level===current.levels.length?"ALL LEVELS COMPLETE":`LEVEL ${level} COMPLETE`}</div><h2>{current.title} cleared!</h2><p>You earned {scores[game]} points in this visit.{level<current.levels.length?" The next difficulty level is now unlocked.":""}</p><div className="answer-actions"><button className="secondary" onClick={restart}>Replay Level {level}</button>{level<current.levels.length&&<button className="primary" onClick={()=>chooseLevel(level+1)}>Start Level {level+1} →</button>}<button className="secondary" onClick={()=>choose(gameOrder[(gameOrder.indexOf(game)+1)%gameOrder.length])}>Try another game</button></div></div>}
          </section>
        </div>
      </div>
    </section>
  );
}

function Reality() {
  const [speed,setSpeed]=useState(25);const [angle,setAngle]=useState(45);const [running,setRunning]=useState(false);
  const rad=angle*Math.PI/180;const range=(speed*speed*Math.sin(2*rad))/9.81;const max=(speed*speed*Math.sin(rad)*Math.sin(rad))/(2*9.81);
  const xs=[] as number[];const ys=[] as number[];for(let i=0;i<=80;i++){const t=i/80*(2*speed*Math.sin(rad)/9.81);xs.push(speed*Math.cos(rad)*t);ys.push(speed*Math.sin(rad)*t-4.905*t*t);}
  return <section className="platform-page"><aside className="side-nav compact"><div className="side-label">REALITY PROBLEMS</div><button className="selected">↗ <span>Projectile Motion</span></button><button>⇆ <span>Forces</span></button><button>∿ <span>Simple Harmonic</span></button><button>⌁ <span>Waves</span></button></aside><div className="content module-page"><header className="module-header"><div><div className="eyebrow">REAL-WORLD MATHEMATICS</div><h1>Projectile Motion Lab</h1></div><button className="secondary" onClick={()=>setRunning(!running)}>{running?"Pause":"Replay"}</button></header><div className="lab-grid"><section className="lab-panel"><div className="slider-control"><label>Launch speed <b>{speed} m/s</b></label><input type="range" min="5" max="50" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></div><div className="slider-control"><label>Launch angle <b>{angle}°</b></label><input type="range" min="5" max="85" value={angle} onChange={e=>setAngle(Number(e.target.value))}/></div><div className="stats-grid reality-stats"><div className="stat-card"><small>RANGE</small><strong>{range.toFixed(1)} m</strong></div><div className="stat-card"><small>MAX HEIGHT</small><strong>{max.toFixed(1)} m</strong></div></div><div className="graph-insight"><b>Mathematical model</b><p>x = v cos(θ)t<br/>y = v sin(θ)t − ½gt²</p></div></section><section className="lab-panel"><Plot data={[{x:xs,y:ys,type:"scatter",mode:"lines",line:{color:"#22d3ee",width:4},fill:"tozeroy",fillcolor:"rgba(34,211,238,.12)"},{x:[speed*Math.cos(rad)*(2*speed*Math.sin(rad)/9.81)],y:[0],type:"scatter",mode:"markers",marker:{size:12,color:"#ff9f43"}}]} layout={{autosize:true,height:430,paper_bgcolor:"var(--panel)",plot_bgcolor:"var(--panel)",font:{color:"var(--text)"},margin:{l:45,r:20,t:20,b:45},xaxis:{title:"Horizontal distance (m)",gridcolor:"var(--grid)"},yaxis:{title:"Height (m)",gridcolor:"var(--grid)"}}} config={{responsive:true,displaylogo:false}} style={{width:"100%"}} useResizeHandler/></section></div></div></section>;
}

function RealityLab({ appearance }: { appearance: Appearance }) {
  type Experiment="projectile"|"force"|"oscillation"|"wave"|"circular"|"energy"|"momentum"|"circuit";
  const [experiment,setExperiment]=useState<Experiment>("projectile");
  const [parameter,setParameter]=useState(25);
  const [secondParameter,setSecondParameter]=useState(45);
  const [playing,setPlaying]=useState(false);
  const [elapsed,setElapsed]=useState(0);
  const [answer,setAnswer]=useState("");
  const [missionFeedback,setMissionFeedback]=useState("");
  const settings={
    projectile:{title:"Projectile Motion",first:"Launch speed",firstUnit:"m/s",second:"Launch angle",secondUnit:"°",prompt:"What happens to the range when the launch angle moves closer to 45°?",answers:["maximum","max","greatest","farthest","more range","maximum range"]},
    force:{title:"Force & Acceleration",first:"Mass",firstUnit:"kg",second:"Acceleration",secondUnit:"m/s²",prompt:"If the mass doubles while acceleration stays fixed, what happens to the force?",answers:["double","doubles","twice","2x","two times"]},
    oscillation:{title:"Simple Harmonic Motion",first:"Amplitude",firstUnit:"m",second:"Angular frequency",secondUnit:"rad/s",prompt:"If the angular frequency doubles, does the period get longer or shorter?",answers:["shorter","decrease","decreases","get smaller"]},
    wave:{title:"Wave Explorer",first:"Amplitude",firstUnit:"m",second:"Wave number",secondUnit:"rad/m",prompt:"If the wave number increases, what happens to the wavelength?",answers:["shorter","decrease","decreases","get smaller"]},
    circular:{title:"Circular Motion",first:"Radius",firstUnit:"m",second:"Angular speed",secondUnit:"rad/s",prompt:"If angular speed doubles while radius stays fixed, how does centripetal acceleration change?",answers:["four times","fourfold","quadruples","4x","four times greater"]},
    energy:{title:"Energy Conservation",first:"Mass",firstUnit:"kg",second:"Drop height",secondUnit:"m",prompt:"Ignoring air resistance, what happens to total mechanical energy as an object falls?",answers:["stays constant","constant","conserved","remains constant"]},
    momentum:{title:"Impulse & Momentum",first:"Applied force",firstUnit:"N",second:"Contact time",secondUnit:"s",prompt:"If the same force acts for twice as long, how does the impulse change?",answers:["doubles","double","twice","2x"]},
    circuit:{title:"Ohm’s Law Circuit",first:"Resistance",firstUnit:"Ω",second:"Voltage",secondUnit:"V",prompt:"At a fixed voltage, what happens to current if resistance doubles?",answers:["halves","half","decreases by half","one half"]},
  }[experiment];
  const x:number[]=[];const y:number[]=[];const potentialEnergy:number[]=[];
  let metricLabel="",metric="",model="",observation="";
  if(experiment==="projectile"){
    const theta=secondParameter*Math.PI/180;
    const flightTime=2*parameter*Math.sin(theta)/9.81;
    for(let i=0;i<=100;i++){const t=flightTime*i/100;x.push(parameter*Math.cos(theta)*t);y.push(parameter*Math.sin(theta)*t-4.905*t*t);}
    metricLabel="Horizontal range";metric=`${(parameter*parameter*Math.sin(2*theta)/9.81).toFixed(1)} m`;
    model="x(t) = v cos(θ)t   ·   y(t) = v sin(θ)t − ½gt²";
    observation=`At ${secondParameter}°, the ball stays in the air for ${flightTime.toFixed(2)} s and reaches ${(parameter*parameter*Math.sin(theta)**2/(2*9.81)).toFixed(1)} m high.`;
  }else if(experiment==="force"){
    for(let i=0;i<=100;i++){const acceleration=secondParameter*i/100;x.push(acceleration);y.push(parameter*acceleration);}
    metricLabel="Applied force";metric=`${(parameter*secondParameter).toFixed(1)} N`;
    model="F = m × a";
    observation=`With ${parameter} kg of mass, every extra 1 m/s² of acceleration adds ${parameter} N of force.`;
  }else if(experiment==="oscillation"){
    const omega=secondParameter;
    for(let i=0;i<=120;i++){const time=i/15;x.push(time);y.push(parameter*Math.cos(omega*time));}
    metricLabel="Period";metric=`${(2*Math.PI/omega).toFixed(2)} s`;
    model="x(t) = A cos(ωt)";
    observation=`One cycle takes ${metric}. At t = 0 the oscillator starts at its maximum displacement of ${parameter} m.`;
  }else if(experiment==="wave"){
    const waveNumber=secondParameter;
    for(let i=0;i<=120;i++){const position=i/12;x.push(position);y.push(parameter*Math.sin(waveNumber*position));}
    metricLabel="Wavelength";metric=`${(2*Math.PI/waveNumber).toFixed(2)} m`;
    model="y(x) = A sin(kx)   ·   λ = 2π/k";
    observation=`One complete wave repeats every ${metric}. Increasing k packs more cycles into the same distance.`;
  }else if(experiment==="circular"){
    const omega=secondParameter;
    const period=2*Math.PI/omega;
    for(let i=0;i<=120;i++){const time=period*i/120;x.push(parameter*Math.cos(omega*time));y.push(parameter*Math.sin(omega*time));}
    metricLabel="Centripetal acceleration";metric=`${(omega*omega*parameter).toFixed(1)} m/s²`;
    model="aᶜ = ω²r   ·   v = ωr";
    observation=`At radius ${parameter} m and angular speed ${omega} rad/s, the object moves at ${(omega*parameter).toFixed(1)} m/s.`;
  }else if(experiment==="energy"){
    const totalEnergy=parameter*9.81*secondParameter;
    for(let i=0;i<=100;i++){
      const drop=secondParameter*i/100;
      x.push(drop);y.push(parameter*9.81*drop);potentialEnergy.push(totalEnergy-parameter*9.81*drop);
    }
    metricLabel="Total mechanical energy";metric=`${totalEnergy.toFixed(1)} J`;
    model="E = K + U = ½mv² + mgh";
    observation="As the object falls, gravitational potential energy converts to kinetic energy; their sum stays constant in this ideal model.";
  }else if(experiment==="momentum"){
    for(let i=0;i<=100;i++){const time=secondParameter*i/100;x.push(time);y.push(parameter*time);}
    metricLabel="Impulse · change in momentum";metric=`${(parameter*secondParameter).toFixed(1)} N·s`;
    model="J = Δp = FΔt";
    observation=`A ${parameter} N force acting for ${secondParameter} s changes momentum by ${metric}.`;
  }else{
    const maxCurrent=secondParameter/parameter;
    for(let i=0;i<=100;i++){const current=maxCurrent*i/100;x.push(current);y.push(parameter*current);}
    metricLabel="Current";metric=`${maxCurrent.toFixed(2)} A`;
    model="V = IR   ·   I = V/R";
    observation=`At ${secondParameter} V across ${parameter} Ω, current is ${maxCurrent.toFixed(2)} A. The line’s slope is the resistance.`;
  }
  useEffect(()=>{
    if(!playing)return;
    const timer=window.setInterval(()=>setElapsed(frame=>Math.min(frame+1,x.length-1)),45);
    return ()=>window.clearInterval(timer);
  },[playing,x.length]);
  useEffect(()=>{if(playing&&elapsed>=x.length-1)setPlaying(false);},[playing,elapsed,x.length]);

  function choose(next:Experiment){
    setExperiment(next);setParameter({projectile:25,force:10,oscillation:5,wave:5,circular:4,energy:5,momentum:20,circuit:10}[next]);
    setSecondParameter({projectile:45,force:5,oscillation:2,wave:4,circular:2,energy:10,momentum:0.5,circuit:12}[next]);
    setPlaying(false);setElapsed(0);setAnswer("");setMissionFeedback("");
  }
  function runSimulation(){
    if(playing){setPlaying(false);return;}
    if(elapsed>=x.length-1)setElapsed(0);
    setPlaying(true);
  }
  function checkMission(){
    const value=answer.trim().toLowerCase().replace(/[\s.,!?]/g,"");
    const correct=settings.answers.some(item=>item.replace(/[\s.,!?]/g,"")===value);
    setMissionFeedback(correct?"Exactly! Now adjust the sliders and watch the graph change.":"Not quite—use the equation and slider values to make a prediction, then try again.");
  }
  const markerIndex=Math.min(elapsed,x.length-1);
  const chartAccent=appearanceChartAccents[appearance.accent];
  const chartTheme=appearanceChartThemes[appearance.theme];
  const traces:any[]=[{x,y,type:"scatter",mode:"lines",name:experiment==="energy"?"Kinetic energy":undefined,line:{color:chartAccent.line,width:4},fill:experiment==="projectile"?"tozeroy":undefined,fillcolor:chartAccent.fill}];
  if(experiment==="energy")traces.push({x,y:potentialEnergy,type:"scatter",mode:"lines",name:"Potential energy",line:{color:"#ff9f43",width:3}});
  if((playing||elapsed>0)&&x.length)traces.push({x:[x[markerIndex]],y:[y[markerIndex]],type:"scatter",mode:"markers",marker:{size:15,color:"#ff9f43",line:{color:"#fff",width:2}}});
  const firstMinimum=experiment==="energy"?0.5:experiment==="projectile"?5:1;
  const firstMaximum=experiment==="projectile"?50:experiment==="force"?30:experiment==="momentum"?100:experiment==="circuit"?50:experiment==="energy"?20:10;
  const secondMinimum=experiment==="projectile"?5:experiment==="circuit"?1:0.5;
  const secondMaximum=experiment==="projectile"?85:experiment==="force"?10:experiment==="energy"?100:experiment==="momentum"?5:experiment==="circuit"?24:8;
  const xAxis=experiment==="projectile"?"Horizontal distance (m)":experiment==="force"?"Acceleration (m/s²)":experiment==="oscillation"?"Time (s)":experiment==="circular"?"Horizontal position (m)":experiment==="energy"?"Distance fallen (m)":experiment==="momentum"?"Contact time (s)":experiment==="circuit"?"Current (A)":"Position (m)";
  const yAxis=experiment==="projectile"?"Height (m)":experiment==="force"?"Force (N)":experiment==="circular"?"Vertical position (m)":experiment==="energy"?"Energy (J)":experiment==="momentum"?"Change in momentum (N·s)":experiment==="circuit"?"Voltage (V)":"Displacement (m)";
  const complete=elapsed>=x.length-1&&!playing;
  return (
    <section className="platform-page">
      <aside className="side-nav compact reality-nav" aria-label="Physics experiments">
        <div className="side-label">REALITY PROBLEMS</div>
        {(["projectile","force","oscillation","wave","circular","energy","momentum","circuit"] as const).map(id=><button key={id} className={experiment===id?"selected":""} onClick={()=>choose(id)}>{id==="projectile"?"↗":id==="force"?"⇆":id==="oscillation"?"∿":id==="wave"?"⌁":id==="circular"?"◉":id==="energy"?"⚡":id==="momentum"?"↔":"⌁"} <span>{{projectile:"Projectile Motion",force:"Forces",oscillation:"Simple Harmonic",wave:"Waves",circular:"Circular Motion",energy:"Energy",momentum:"Impulse & Momentum",circuit:"Electric Circuits"}[id]}</span></button>)}
      </aside>
      <div className="content module-page reality-lab">
        <header className="module-header"><div><div className="eyebrow">PHYSICS CONCEPTS · INTERACTIVE LAB</div><h1>{settings.title}</h1><p className="game-intro">Change a parameter, predict the outcome, then run the model.</p></div><div className="reality-actions"><button className="primary" onClick={runSimulation}>{playing?"Pause simulation":complete?"Replay simulation":"Run simulation"} {playing?"Ⅱ":"▶"}</button><button className="secondary" onClick={()=>{setPlaying(false);setElapsed(0);}}>Reset</button></div></header>
        <div className="lab-grid reality-grid">
          <section className="lab-panel reality-controls">
            <div className="eyebrow">EXPERIMENT CONTROLS</div>
            <div className="slider-control"><label>{settings.first} <b>{parameter} {settings.firstUnit}</b></label><input aria-label={settings.first} type="range" min={firstMinimum} max={firstMaximum} step=".5" value={parameter} onChange={event=>{setParameter(Number(event.target.value));setElapsed(0);setPlaying(false);}}/></div>
            <div className="slider-control"><label>{settings.second} <b>{secondParameter} {settings.secondUnit}</b></label><input aria-label={settings.second} type="range" min={secondMinimum} max={secondMaximum} step=".5" value={secondParameter} onChange={event=>{setSecondParameter(Number(event.target.value));setElapsed(0);setPlaying(false);}}/></div>
            <div className="stat-card reality-result"><small>{metricLabel}</small><strong>{metric}</strong><p>{observation}</p></div>
            <div className="graph-insight"><b>The model</b><p className="formula">{model}</p><p>{experiment==="projectile"?"Assumes a level launch and ignores air resistance.":experiment==="force"?"For a fixed mass, force increases in direct proportion to acceleration.":experiment==="oscillation"?"An ideal oscillator repeats the same motion each cycle.":experiment==="wave"?"A sine wave repeats after one wavelength, λ.":experiment==="circular"?"The object moves at constant radius in an ideal horizontal circle.":experiment==="energy"?"Ignores air resistance and other energy losses.":experiment==="momentum"?"Assumes a constant force acts throughout the contact time.":"Models an ohmic conductor at constant temperature."}</p></div>
          </section>
          <section className="lab-panel reality-chart"><div className="chart-title"><div><div className="eyebrow">LIVE MODEL</div><h2>{playing?"Experiment running":complete?"Simulation complete":"Adjust the controls to explore"}</h2></div><span className={`simulation-status ${playing?"live":complete?"done":""}`}>{playing?"● LIVE":complete?"✓ DONE":"READY"}</span></div><Plot data={traces} layout={{autosize:true,height:440,paper_bgcolor:chartTheme.panel,plot_bgcolor:chartTheme.panel,font:{color:chartTheme.text},showlegend:experiment==="energy",margin:{l:55,r:20,t:24,b:55},xaxis:{title:xAxis,gridcolor:chartTheme.grid},yaxis:{title:yAxis,gridcolor:chartTheme.grid,scaleanchor:experiment==="circular"?"x":undefined,scaleratio:1}}} config={{responsive:true,displaylogo:false}} style={{width:"100%"}} useResizeHandler/><div className="reality-mission"><div><div className="eyebrow">MAKE A PREDICTION</div><p>{settings.prompt}</p></div><div className="reality-answer"><input aria-label="Your prediction" value={answer} onChange={event=>setAnswer(event.target.value)} onKeyDown={event=>event.key==="Enter"&&checkMission()} placeholder="Type your prediction"/><button className="secondary" onClick={checkMission}>Check</button></div>{missionFeedback&&<div className={`lesson-feedback ${missionFeedback.startsWith("Exactly")?"correct":"incorrect"}`} role="status">{missionFeedback}</div>}</div></section>
        </div>
      </div>
    </section>
  );
}

function RealityInteractive() {
  const [experiment,setExperiment]=useState<"projectile"|"force"|"oscillation"|"wave">("projectile");
  const [parameter,setParameter]=useState(25);
  const [secondParameter,setSecondParameter]=useState(45);
  const [playing,setPlaying]=useState(false);
  const [elapsed,setElapsed]=useState(0);
  useEffect(()=>{
    if(!playing)return;
    const timer=window.setInterval(()=>setElapsed(t=>t+1),70);
    return ()=>window.clearInterval(timer);
  },[playing]);
  const first=experiment==="projectile"?"Launch speed":experiment==="force"?"Mass":experiment==="oscillation"?"Amplitude":"Amplitude";
  const second=experiment==="projectile"?"Launch angle":experiment==="force"?"Acceleration":experiment==="oscillation"?"Frequency":"Wave number";
  const x:number[]=[];const y:number[]=[];let metricLabel="",metric="",model="";
  if(experiment==="projectile"){
    const theta=secondParameter*Math.PI/180;const total=2*parameter*Math.sin(theta)/9.81;
    for(let i=0;i<=80;i++){const t=total*i/80;x.push(parameter*Math.cos(theta)*t);y.push(parameter*Math.sin(theta)*t-4.905*t*t);}
    const distance=parameter*parameter*Math.sin(2*theta)/9.81;
    metricLabel="Horizontal range";metric=`${distance.toFixed(1)} m`;model="x = v cos(θ)t   ·   y = v sin(θ)t − ½gt²";
  } else if(experiment==="force"){
    for(let i=0;i<=60;i++){const acceleration=i/6;x.push(acceleration);y.push(parameter*acceleration);}
    metricLabel="Applied force";metric=`${(parameter*secondParameter).toFixed(1)} N`;model="F = m × a";
  } else if(experiment==="oscillation"){
    const omega=secondParameter;
    for(let i=0;i<=120;i++){const t=i/15;x.push(t);y.push(parameter*Math.cos(omega*t));}
    metricLabel="Period";metric=`${(2*Math.PI/omega).toFixed(2)} s`;model="x(t) = A cos(ωt)";
  } else {
    const amplitude=parameter;
    for(let i=0;i<=120;i++){const position=i/12;x.push(position);y.push(amplitude*Math.sin(secondParameter*position));}
    metricLabel="Amplitude";metric=`${amplitude.toFixed(1)} units`;model="y(x) = A sin(kx)";
  }
  function choose(next:"projectile"|"force"|"oscillation"|"wave"){
    setExperiment(next);setParameter({projectile:25,force:10,oscillation:5,wave:5}[next]);
    setSecondParameter({projectile:45,force:5,oscillation:2,wave:4}[next]);
    setPlaying(false);setElapsed(0);
  }
  const markerIndex=x.length?elapsed%x.length:0;
  const traces:any[]=[{x,y,type:"scatter",mode:"lines",line:{color:"#22d3ee",width:4},fill:experiment==="projectile"?"tozeroy":undefined,fillcolor:"rgba(34,211,238,.12)"}];
  if(playing&&x.length)traces.push({x:[x[markerIndex]],y:[y[markerIndex]],type:"scatter",mode:"markers",marker:{size:13,color:"#ff9f43"}});
  return (
    <section className="platform-page">
      <aside className="side-nav compact">
        <div className="side-label">REALITY PROBLEMS</div>
        <button className={experiment==="projectile"?"selected":""} onClick={()=>choose("projectile")}>↗ <span>Projectile Motion</span></button>
        <button className={experiment==="force"?"selected":""} onClick={()=>choose("force")}>⇆ <span>Forces</span></button>
        <button className={experiment==="oscillation"?"selected":""} onClick={()=>choose("oscillation")}>∿ <span>Simple Harmonic</span></button>
        <button className={experiment==="wave"?"selected":""} onClick={()=>choose("wave")}>⌁ <span>Waves</span></button>
      </aside>
      <div className="content module-page">
        <header className="module-header"><div><div className="eyebrow">REAL-WORLD MATHEMATICS</div><h1>{experiment==="projectile"?"Projectile Motion":experiment==="force"?"Force & Acceleration":experiment==="oscillation"?"Simple Harmonic Motion":"Wave Explorer"}</h1></div><button className="secondary" onClick={()=>{if(!playing)setElapsed(0);setPlaying(v=>!v);}}>{playing?"Pause":"Replay"}</button></header>
        <div className="lab-grid">
          <section className="lab-panel">
            <div className="slider-control"><label>{first} <b>{parameter}</b></label><input type="range" min={experiment==="projectile"?5:1} max={experiment==="projectile"?50:experiment==="force"?30:10} step=".5" value={parameter} onChange={e=>setParameter(Number(e.target.value))}/></div>
            <div className="slider-control"><label>{second} <b>{secondParameter}{experiment==="projectile"?"°":""}</b></label><input type="range" min={experiment==="projectile"?5:experiment==="force"?0.5:0.5} max={experiment==="projectile"?85:experiment==="force"?10:8} step=".5" value={secondParameter} onChange={e=>setSecondParameter(Number(e.target.value))}/></div>
            <div className="stat-card"><small>{metricLabel}</small><strong>{metric}</strong></div>
            <div className="graph-insight"><b>Model</b><p>{model}</p></div>
            <button className="secondary" onClick={()=>choose(experiment)}>Reset experiment</button>
          </section>
          <section className="lab-panel"><Plot data={traces} layout={{autosize:true,height:430,paper_bgcolor:"var(--panel)",plot_bgcolor:"var(--panel)",font:{color:"var(--text)"},margin:{l:50,r:20,t:20,b:45},xaxis:{title:experiment==="projectile"?"Horizontal distance (m)":experiment==="force"?"Acceleration (m/s²)":experiment==="oscillation"?"Time (s)":"Position"},yaxis:{title:experiment==="projectile"?"Height (m)":experiment==="force"?"Force (N)":experiment==="oscillation"?"Displacement":"Wave displacement"}}} config={{responsive:true,displaylogo:false}} style={{width:"100%"}} useResizeHandler/></section>
        </div>
      </div>
    </section>
  );
}

function Tutor({ student }: { student:Student }) {
  const [language,setLanguage]=useState("English");const [mode,setMode]=useState<"text"|"voice">("text");const [messages,setMessages]=useState<{from:string;text:string}[]>([{from:"ai",text:`Welcome back, ${student.name}! Yesterday you explored the power rule. Shall we explore the chain rule today?`}]);const [text,setText]=useState("");
  function send(){if(!text.trim())return;const user=text.trim();setMessages(m=>[...m,{from:"student",text:user},{from:"ai",text:user.toLowerCase().includes("yes")?"Excellent. For sin(x²), apply the outer sine first, then multiply by the derivative of x². What do you get?":"A good starting point is to identify the outer function and the inner function. For example, in sin(x²), what is inside the sine?"}]);setText("");}
  function listen(){if(!("webkitSpeechRecognition" in window)){setMessages(m=>[...m,{from:"ai",text:"Voice recognition is not available in this browser. Text tutoring is ready."}]);return;}const R=(window as any).webkitSpeechRecognition;const rec=new R();rec.lang=language==="Tamil"?"ta-IN":"en-US";rec.onresult=(e:any)=>setText(e.results[0][0].transcript);rec.start();}
  return <section className="platform-page"><aside className="side-nav compact"><div className="side-label">AI TUTOR</div><button className="selected">✦ <span>Conversation</span></button><button>◎ <span>Daily Quiz</span></button><button>◷ <span>History</span></button></aside><div className="content module-page"><header className="module-header"><div><div className="eyebrow">PERSONALISED AI LEARNING</div><h1>PI-THON Voice Tutor</h1></div><div className="tutor-controls"><select value={language} onChange={e=>setLanguage(e.target.value)}><option>English</option><option>Tamil</option></select><button className={mode==="text"?"active":""} onClick={()=>setMode("text")}>Text</button><button className={mode==="voice"?"active":""} onClick={()=>setMode("voice")}>Voice</button></div></header><div className="chat-layout"><div className="chat-card">{messages.map((m,i)=><div key={i} className={`message ${m.from}`}>{m.from==="ai"&&<b>✦</b>}<p>{m.text}</p></div>)}</div><aside className="tutor-side"><div className="tutor-avatar">✦</div><h3>Lesson-aware</h3><p>Progress: Power rule</p><p>Next: Chain rule</p><button className="primary" onClick={listen}>🎙 {mode==="voice"?"Start listening":"Use microphone"}</button></aside></div>{mode==="text"&&<div className="chat-input"><input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask a question or answer the tutor…"/><button onClick={send}>Send →</button></div>}</div></section>;
}

function TutorInteractiveLegacy({ student }: { student:Student }) {
  const [section,setSection]=useState<"conversation"|"quiz"|"history">("conversation");
  const [language,setLanguage]=useState("English");
  const [voice,setVoice]=useState(false);
  const [messages,setMessages]=useState<{from:string;text:string}[]>([{from:"ai",text:`Welcome back, ${student.name}! Ready to explore the chain rule?`}]);
  const [text,setText]=useState("");const [quizAnswer,setQuizAnswer]=useState("");const [quizIndex,setQuizIndex]=useState(0);const [quizFeedback,setQuizFeedback]=useState("");
  const quiz=[["Differentiate x³","3*x^2"],["Differentiate sin(x)","cos(x)"],["Differentiate (x²+1)³","6*x*(x^2+1)^2"]];
  function speak(value:string){if(typeof window!=="undefined"&&"speechSynthesis" in window){window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(value);utterance.lang=language==="Tamil"?"ta-IN":"en-US";window.speechSynthesis.speak(utterance);}}
  function send(){
    if(!text.trim())return;
    const user=text.trim();
    const reply=user.toLowerCase().includes("power")?"The power rule says bring the exponent down as a multiplier, then subtract one from it. What would you do with x cubed?":"Let's reason it out: identify the outer operation first, then the inner expression. Which part would you differentiate first?";
    setMessages(m=>[...m,{from:"student",text:user},{from:"ai",text:reply}]);setText("");
    if(voice)speak(reply);
  }
  function listen(){
    const SpeechRecognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!SpeechRecognition){setMessages(m=>[...m,{from:"ai",text:"Speech recognition is not available in this browser. Switch to text mode to continue."}]);return;}
    const recognition=new SpeechRecognition();recognition.lang=language==="Tamil"?"ta-IN":"en-US";
    recognition.onresult=(event:any)=>setText(event.results[0][0].transcript);
    recognition.onerror=()=>setMessages(m=>[...m,{from:"ai",text:"Microphone input was not completed. Check browser microphone permission or use text mode."}]);
    recognition.start();
  }
  function checkQuiz(){
    try {
      const difference=nerdamer(`(${cleanExpression(quizAnswer)})-(${quiz[quizIndex][1]})`).toString();
      if(nerdamer(difference).toString()==="0"){setQuizFeedback("Correct! The derivative is equivalent.");setQuizIndex(i=>(i+1)%quiz.length);setQuizAnswer("");}
      else setQuizFeedback("Not quite. Apply the relevant differentiation rule and try again.");
    } catch {setQuizFeedback("Enter a valid mathematical expression for your answer.");}
  }
  return (
    <section className="platform-page">
      <aside className="side-nav compact"><div className="side-label">AI TUTOR</div>
        <button className={section==="conversation"?"selected":""} onClick={()=>setSection("conversation")}>✦ <span>Conversation</span></button>
        <button className={section==="quiz"?"selected":""} onClick={()=>setSection("quiz")}>◎ <span>Daily Quiz</span></button>
        <button className={section==="history"?"selected":""} onClick={()=>setSection("history")}>◷ <span>History</span></button>
      </aside>
      <div className="content module-page">
        <header className="module-header"><div><div className="eyebrow">PERSONALISED LEARNING</div><h1>{section==="conversation"?"PI-THON Voice Tutor":section==="quiz"?"Tutor Practice Quiz":"Conversation History"}</h1></div>
          <div className="tutor-controls"><select aria-label="Tutor language" value={language} onChange={e=>setLanguage(e.target.value)}><option>English</option><option>Tamil</option></select><button className={!voice?"active":""} onClick={()=>setVoice(false)}>Text</button><button className={voice?"active":""} onClick={()=>setVoice(true)}>Voice</button></div>
        </header>
        {section==="conversation"&&<><div className="chat-layout"><div className="chat-card">{messages.map((m,i)=><div key={i} className={`message ${m.from}`}><p>{m.text}</p>{m.from==="ai"&&<button className="speak-message" onClick={()=>speak(m.text)} aria-label="Speak this response">▶</button>}</div>)}</div><aside className="tutor-side"><div className="tutor-avatar">✦</div><h3>Guided learning</h3><p>Talk through a question or ask for a hint.</p><button className="primary" onClick={listen}>🎙 Start listening</button></aside></div><div className="chat-input"><input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder={voice?"Speak, then send your transcript…":"Ask a question or answer the tutor…"}/><button onClick={send}>Send →</button></div></>}
        {section==="quiz"&&<div className="challenge-card"><div className="challenge-progress"><i style={{width:`${(quizIndex+1)/quiz.length*100}%`}}/></div><small>DIFFERENTIATION · QUESTION {quizIndex+1} OF {quiz.length}</small><h2>{quiz[quizIndex][0]}</h2><input value={quizAnswer} onChange={e=>setQuizAnswer(e.target.value)} onKeyDown={e=>e.key==="Enter"&&checkQuiz()} placeholder="Enter your derivative"/><div className="answer-actions"><button className="primary" onClick={checkQuiz}>Check answer</button></div>{quizFeedback&&<div className={quizFeedback.startsWith("Correct")?"feedback correct":"feedback"}>{quizFeedback}</div>}</div>}
        {section==="history"&&<div className="chat-card">{messages.map((m,i)=><div key={i} className={`message ${m.from}`}><p><b>{m.from==="ai"?"PI-THON":"You"}:</b> {m.text}</p></div>)}{messages.length===1&&<p>No previous conversation yet. Start a tutor conversation to see it here.</p>}</div>}
      </div>
    </section>
  );
}

function localMathCoachReply(input:string):string {
  const tangent=/\b(?:tangent line to|equation of (?:the )?tangent (?:line )?(?:to)?|tangent to)\s+(.+?)\s+at\s+x\s*=?\s*(-?\d+(?:\.\d+)?)[?.!]*$/i.exec(input.trim());
  if(tangent){
    const expression=cleanExpression(tangent[1]);
    const point=Number(tangent[2]);
    try{
      const derivative=nerdamer.diff(expression,"x").toString();
      const slope=evaluateNumber(derivative,point);
      const functionValue=evaluateNumber(expression,point);
      if(slope===null||functionValue===null)return `I couldn't evaluate the function and its derivative at x = ${point}. Check the expression and point.`;
      const intercept=functionValue-slope*point;
      const linearTerm=`${formatNumber(slope)}x`;
      const line=intercept===0?linearTerm:`${linearTerm} ${intercept<0?"-":"+"} ${formatNumber(Math.abs(intercept))}`;
      return `At x = ${point}, f(x) = ${formatNumber(functionValue)} and the slope is ${formatNumber(slope)}. The tangent line is y = ${line}.`;
    }catch{
      return "I couldn't parse that function. Try “Tangent line to x^2 at x=3”.";
    }
  }
  const secondOrder=/(?:second derivative of|differentiate twice(?: of)?|d\^2\s*\/\s*dx\^2 of)\s+(.+?)(?:\s+at\s+x\s*=?\s*(-?\d+(?:\.\d+)?))?[?.!]*$/i.exec(input.trim());
  if(secondOrder){
    const expression=cleanExpression(secondOrder[1]);
    try{
      const first=nerdamer.diff(expression,"x").toString();
      const derivative=nerdamer.diff(first,"x").toString();
      const point=secondOrder[2];
      if(point){
        const value=evaluateNumber(derivative,Number(point));
        if(value===null)return `The second derivative is f″(x) = ${derivative}, but it is undefined at x = ${point}.`;
        return `For f(x) = ${expression}, the second derivative is f″(x) = ${derivative}. At x = ${point}, f″(${point}) = ${formatNumber(value)}.`;
      }
      return `For f(x) = ${expression}, the second derivative is f″(x) = ${derivative}.`;
    }catch{
      return "I couldn't parse that function. Try “Second derivative of x^3”.";
    }
  }
  const command=/(?:differentiate|derive|derivative\s+of|d\s*\/\s*dx|find\s+(?:the\s+)?derivative\s+of)\s+(.+?)(?:\s+at\s+x\s*=?\s*(-?\d+(?:\.\d+)?))?[?.!]*$/i.exec(input.trim());
  if(command){
    const expression=cleanExpression(command[1].trim().replace(/[?.!]+$/,""));
    if(!expression)return "Please include a function, for example: Differentiate x^3.";
    try{
      const derivative=nerdamer.diff(expression,"x").toString();
      const point=command[2];
      if(point){
        const slope=evaluateNumber(derivative,Number(point));
        if(slope===null)return `The derivative is f′(x) = ${derivative}, but it is undefined at x = ${point}.`;
        return `For f(x) = ${expression}, the derivative is f′(x) = ${derivative}. At x = ${point}, the slope is ${formatNumber(slope)}.`;
      }
      return `For f(x) = ${expression}, the derivative is f′(x) = ${derivative}. This result was computed locally with the symbolic math engine.`;
    }catch{
      return "I couldn't parse that function. Try a supported expression such as x^2, sin(x), or (x^2+1)^3.";
    }
  }
  const lower=input.toLowerCase();
  if(lower.includes("power rule"))return "Power rule: if f(x) = x^n, then f′(x) = n·x^(n−1). Bring the exponent down as a multiplier, then subtract 1 from the exponent. For example, d/dx(x^3) = 3x^2.";
  if(lower.includes("chain rule"))return "Chain rule: for a function inside another function, differentiate the outside first and multiply by the derivative of the inside. Example: d/dx[sin(x^2)] = cos(x^2)·2x.";
  if(lower.includes("product rule"))return "Product rule: d/dx[u·v] = u′v + uv′. Differentiate one factor at a time, keeping the other factor unchanged.";
  if(lower.includes("quotient rule"))return "Quotient rule: d/dx[u/v] = (u′v − uv′)/v^2, provided v is not zero.";
  if(lower.includes("exponential rule"))return "Exponential rule: d/dx(e^u) = e^u·u′. For example, d/dx(e^(x²)) = 2x·e^(x²).";
  if(lower.includes("what is a derivative")||lower.includes("meaning of derivative"))return "A derivative measures the instantaneous rate of change of a function. Geometrically, it is the slope of the tangent line at a point.";
  if(lower.includes("tangent")||lower.includes("slope"))return "The derivative gives the slope of the tangent line. Ask me to find a derivative at a point, for example: Differentiate x^2 at x=3.";
  if(lower.includes("hello")||lower.includes("hi ")||lower==="hi")return "Hi! I can calculate derivatives and explain the power, chain, product, and quotient rules. What would you like to explore?";
  return "I’m the offline Math Coach: I can calculate supported derivatives and explain core rules, but I’m not connected to a cloud AI model. Try “Differentiate sin(x^2)”, “Differentiate x^3 at x=2”, or “Explain the chain rule”.";
}

function MathCoach({ student }: { student:Student|null }) {
  type Message={from:"student"|"ai";text:string};
  const [section,setSection]=useState<"conversation"|"quiz"|"history">("conversation");
  const [language,setLanguage]=useState("English");
  const [voice,setVoice]=useState(false);
  const [voiceStatus,setVoiceStatus]=useState("");
  const [messages,setMessages]=useState<Message[]>([{from:"ai",text:`Hi ${student?.name||"there"}! I’m your offline Math Coach. Ask me to differentiate a function, or choose one of the examples below.`}]);
  const [text,setText]=useState("");
  const [quizAnswer,setQuizAnswer]=useState("");
  const [quizIndex,setQuizIndex]=useState(0);
  const [quizFeedback,setQuizFeedback]=useState("");
  const [quizSolved,setQuizSolved]=useState(false);
  const quiz=[["Differentiate x³","3*x^2"],["Differentiate sin(x)","cos(x)"],["Differentiate (x²+1)³","6*x*(x^2+1)^2"],["Find the second derivative of x³","6*x"],["Find the tangent line to x² at x = 3","6*x-9"]];

  function speak(value:string){
    if(!("speechSynthesis" in window)){setVoiceStatus("Speech playback is not available in this browser.");return;}
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(value);
    utterance.lang=language==="Tamil"?"ta-IN":"en-US";
    window.speechSynthesis.speak(utterance);
  }
  function submitMessage(value=text){
    const question=value.trim();
    if(!question)return;
    const reply=localMathCoachReply(question);
    setMessages(previous=>[...previous,{from:"student",text:question},{from:"ai",text:reply}]);
    setText("");
    setVoiceStatus("");
    if(voice)speak(reply);
  }
  function listen(){
    const SpeechRecognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!SpeechRecognition){setVoiceStatus("Speech recognition is not available here. You can still type a question and use text-to-speech.");return;}
    try{
      const recognition=new SpeechRecognition();
      recognition.lang=language==="Tamil"?"ta-IN":"en-US";
      recognition.onresult=(event:any)=>{setText(event.results[0][0].transcript);setVoiceStatus("Transcript ready—review it, then press Send.");};
      recognition.onerror=()=>setVoiceStatus("Microphone access failed. Check this site’s microphone permission or type your question.");
      recognition.start();
      setVoiceStatus("Listening…");
    }catch{
      setVoiceStatus("Could not start speech recognition. Check microphone permission or type your question.");
    }
  }
  function checkQuiz(){
    if(!quizAnswer.trim()){setQuizFeedback("Enter your derivative before checking.");return;}
    try{
      if(equivalentMathExpressions(quizAnswer,quiz[quizIndex][1])){
        setQuizFeedback("Correct! Your expression is mathematically equivalent.");
        setQuizSolved(true);
      }else setQuizFeedback("Not quite. Review the differentiation rule and try again.");
    }catch{setQuizFeedback("Enter a valid mathematical expression for your answer.");}
  }
  function nextQuizQuestion(){
    setQuizIndex(index=>(index+1)%quiz.length);
    setQuizAnswer("");setQuizFeedback("");setQuizSolved(false);
  }
  function clearConversation(){
    window.speechSynthesis?.cancel();
    setMessages([{from:"ai",text:"Conversation cleared. Ask me to differentiate a function or explain a rule."}]);
  }
  return (
    <section className="platform-page">
      <aside className="side-nav compact">
        <div className="side-label">MATH COACH</div>
        <button className={section==="conversation"?"selected":""} onClick={()=>setSection("conversation")}>✦ <span>Ask a question</span></button>
        <button className={section==="quiz"?"selected":""} onClick={()=>setSection("quiz")}>◎ <span>Practice quiz</span></button>
        <button className={section==="history"?"selected":""} onClick={()=>setSection("history")}>◷ <span>Conversation</span></button>
      </aside>
      <div className="content module-page tutor-page">
        <header className="module-header"><div><div className="eyebrow">MATHS HELP · AVAILABLE OFFLINE</div><h1>{section==="conversation"?"Your Math Coach":section==="quiz"?"Practice Quiz":"Conversation History"}</h1></div><div className="tutor-controls"><select aria-label="Speech language" value={language} onChange={event=>setLanguage(event.target.value)}><option>English</option><option>Tamil</option></select><button className={!voice?"active":""} onClick={()=>{setVoice(false);setVoiceStatus("");}}>Text</button><button className={voice?"active":""} onClick={()=>setVoice(true)}>Voice</button></div></header>
        <div className="coach-notice"><b>Offline Math Coach</b><span>Derivative calculations and rule explanations run in your browser. A cloud AI service is not connected.</span></div>
        {section==="conversation"&&<><div className="coach-prompts"><span>Try asking:</span>{["Differentiate sin(x^2)","Differentiate x^3 at x=2","Second derivative of x^3","Tangent line to x^2 at x=3","Explain the chain rule"].map(prompt=><button key={prompt} onClick={()=>submitMessage(prompt)}>{prompt}</button>)}</div><div className="chat-layout"><div className="chat-card coach-chat">{messages.map((message,index)=><div key={`${index}-${message.from}`} className={`message ${message.from}`}><p>{message.text}</p>{message.from==="ai"&&<button className="speak-message" onClick={()=>speak(message.text)} aria-label="Read response aloud">▶</button>}</div>)}</div><aside className="tutor-side"><div className="tutor-avatar">∂</div><h3>Math, not guesswork</h3><p>Derivative answers are calculated symbolically with the math engine in this app.</p><button className="secondary" onClick={clearConversation}>Clear conversation</button></aside></div><div className="chat-input"><input value={text} onChange={event=>setText(event.target.value)} onKeyDown={event=>event.key==="Enter"&&submitMessage()} placeholder={voice?"Speak, then review the transcript…":"Ask for a derivative, slope, or rule explanation"} /><button className="secondary" onClick={listen} aria-label="Use microphone">🎙</button><button className="primary" onClick={()=>submitMessage()}>Send →</button></div>{voiceStatus&&<p className="voice-status" role="status">{voiceStatus}</p>}</>}
        {section==="quiz"&&<div className="challenge-card"><div className="challenge-progress"><i style={{width:`${(quizIndex+1)/quiz.length*100}%`}}/></div><small>QUESTION {quizIndex+1} OF {quiz.length} · SYMBOLIC ANSWER CHECK</small><h2>{quiz[quizIndex][0]}</h2><input aria-label="Your derivative" value={quizAnswer} onChange={event=>{setQuizAnswer(event.target.value);setQuizFeedback("");setQuizSolved(false);}} onKeyDown={event=>event.key==="Enter"&&checkQuiz()} placeholder="Enter your derivative, e.g. 3*x^2"/><div className="answer-actions"><button className="primary" onClick={checkQuiz} disabled={quizSolved}>Check answer</button>{quizSolved&&<button className="secondary" onClick={nextQuizQuestion}>Next question →</button>}</div>{quizFeedback&&<div className={`feedback ${quizSolved?"correct":""}`} role="status">{quizFeedback}</div>}</div>}
        {section==="history"&&<div className="chat-card coach-history">{messages.map((message,index)=><div key={`${index}-${message.from}`} className={`message ${message.from}`}><p><b>{message.from==="ai"?"Math Coach":"You"}:</b> {message.text}</p></div>)}</div>}
      </div>
    </section>
  );
}

function HistoryInteractive() {
  const [section,setSection]=useState<"timeline"|"mathematicians"|"discoveries">("timeline");
  const content={
    timeline:[["17th century","Newton & Leibniz","Calculus was developed independently as a way to describe motion and changing quantities."],["1665","Newton's series","Newton explored infinite series while developing methods for rates of change."],["1684","Leibniz notation","Leibniz published differential notation that influenced the notation used today."],["19th century","Rigorous foundations","Cauchy and Weierstrass clarified the foundations of limits and continuity."]],
    mathematicians:[["Isaac Newton","Motion and change","Developed calculus methods and applied them to mechanics and planetary motion."],["Gottfried Wilhelm Leibniz","Notation and calculus","Introduced differential notation still used in mathematics."],["Augustin-Louis Cauchy","Limits and continuity","Helped give analysis a more rigorous foundation."]],
    discoveries:[["The derivative","Instantaneous rate","A limit of average rates of change that gives a function's instantaneous rate."],["The integral","Accumulation","A method for describing accumulated quantities and areas."],["The fundamental theorem","A bridge between ideas","Connects differentiation and integration."]]
  };
  return (
    <section className="platform-page"><aside className="side-nav compact"><div className="side-label">HISTORY</div><button className={section==="timeline"?"selected":""} onClick={()=>setSection("timeline")}>◷ <span>Timeline</span></button><button className={section==="mathematicians"?"selected":""} onClick={()=>setSection("mathematicians")}>◎ <span>Mathematicians</span></button><button className={section==="discoveries"?"selected":""} onClick={()=>setSection("discoveries")}>∿ <span>Discoveries</span></button></aside><div className="content module-page"><header className="module-header"><div><div className="eyebrow">MATHEMATICS HISTORY</div><h1>{section==="timeline"?"How Calculus Changed Reality":section==="mathematicians"?"Mathematicians Behind Calculus":"Ideas That Changed Mathematics"}</h1></div></header><div className="history-filters"><button className={section==="timeline"?"active":""} onClick={()=>setSection("timeline")}>Timeline</button><button className={section==="mathematicians"?"active":""} onClick={()=>setSection("mathematicians")}>Mathematicians</button><button className={section==="discoveries"?"active":""} onClick={()=>setSection("discoveries")}>Discoveries</button></div><div className="timeline">{content[section].map((item,i)=><div className="timeline-item" key={item[0]}><div className="timeline-dot">{i+1}</div><small>{item[0]}</small><h2>{item[1]}</h2><p>{item[2]}</p></div>)}</div></div></section>
  );
}

function History() {
  const items=[["17th century","Newton & Leibniz","Independent development of calculus to describe motion and changing quantities."],["1665","Binomial series","Newton used infinite series to extend polynomial methods."],["1684","Leibniz notation","Introduced dx/dy-style notation still used by mathematicians."],["19th century","Cauchy & Weierstrass","Limits and epsilon-delta arguments gave calculus a rigorous foundation."]];
  return <section className="platform-page"><aside className="side-nav compact"><div className="side-label">HISTORY</div><button className="selected">◷ <span>Timeline</span></button><button>◎ <span>Mathematicians</span></button><button>∿ <span>Discoveries</span></button></aside><div className="content module-page"><header className="module-header"><div><div className="eyebrow">MATHEMATICS HISTORY</div><h1>How Calculus Changed Reality</h1></div></header><div className="timeline">{items.map((x,i)=><div className="timeline-item" key={x[0]}><div className="timeline-dot">{i+1}</div><small>{x[0]}</small><h2>{x[1]}</h2><p>{x[2]}</p></div>)}</div></div></section>;
}

function Home({ navigate }: { navigate: (view: View) => void }) {
  return (
    <section className="home">
      <div className="hero-orb orb-one">∫</div><div className="hero-orb orb-two">π</div>
      <div className="hero-copy">
        <div className="eyebrow">THE FUTURE OF LEARNING MATHEMATICS</div>
        <h1>Where Mathematics<br/><span>Meets Reality.</span></h1>
        <p>Play with real maths: graph a function, run an experiment, solve a challenge, or ask the offline Math Coach. Explore first—no account needed.</p>
        <div className="hero-actions">
          <button className="primary" onClick={() => navigate("games")}>Play a game <span>→</span></button>
          <button className="secondary" onClick={() => document.getElementById("experiences")?.scrollIntoView({ behavior: "smooth" })}>Explore PI-THON</button>
        </div>
        <div className="trust-row"><span><b>5</b> Playable games</span><span><b>8</b> Live experiments</span><span><b>0</b> Sign-up required</span></div>
      </div>
      <div className="hero-preview">
        <div className="preview-card">
          <div className="preview-head"><span>CALCULUS, IN MOTION</span><b>f(x) = x³ − 3x</b></div>
          <svg viewBox="0 0 420 250" aria-label="Illustration of a function and tangent line">
            <defs><linearGradient id="line" x1="0" x2="1"><stop stopColor="#7c8cff"/><stop offset="1" stopColor="#22d3ee"/></linearGradient></defs>
            <g className="grid-lines">{[50,100,150,200,250,300,350].map(v=><line key={v} x1={v} x2={v} y1="20" y2="230"/>)}</g>
            <g className="grid-lines">{[40,80,120,160,200].map(v=><line key={v} x1="20" x2="400" y1={v} y2={v}/>)}</g>
            <line className="axis" x1="20" x2="400" y1="125" y2="125"/><line className="axis" x1="210" x2="210" y1="20" y2="230"/>
            <path d="M30 55 C90 60 120 205 180 205 C245 205 260 48 390 45" fill="none" stroke="url(#line)" strokeWidth="5"/>
            <line x1="55" x2="345" y1="188" y2="70" stroke="#ff9f43" strokeWidth="2" strokeDasharray="7 7"/>
            <circle cx="210" cy="125" r="7" fill="#5eead4" stroke="#fff" strokeWidth="3"/>
          </svg>
        </div>
      </div>
      <div className="experiences" id="experiences">
        <button className="experience-card" onClick={() => navigate("maths")}><span className="card-icon purple">∂</span><span><small>MATHEMATICS LAB</small><h3>Differentiation Academy</h3><p>Differentiate functions and explore their slopes.</p></span><span className="experience-link">Open lab →</span></button>
        <button className="experience-card" onClick={() => navigate("graph")}><span className="card-icon cyan">⌁</span><span><small>GRAPH STUDIO</small><h3>Visualise Every Function</h3><p>Plot curves, derivatives and 3D surfaces.</p></span><span className="experience-link">Open studio →</span></button>
        <button className="experience-card" onClick={() => navigate("reality")}><span className="card-icon orange">↗</span><span><small>REALITY LAB</small><h3>See Maths in Motion</h3><p>Launch a ball, move a wave, explore the forces.</p></span><span className="experience-link">Run an experiment →</span></button>
        <button className="experience-card" onClick={() => navigate("games")}><span className="card-icon purple">⚔</span><span><small>GAME HALL</small><h3>Play Five Maths Games</h3><p>Beat the dragon, solve slope puzzles, and master the chain rule.</p></span><span className="experience-link">Play now →</span></button>
        <button className="experience-card" onClick={() => navigate("tutor")}><span className="card-icon cyan">✦</span><span><small>OFFLINE MATH COACH</small><h3>Ask a Calculus Question</h3><p>Get symbolic derivatives and clear rule explanations.</p></span><span className="experience-link">Ask a question →</span></button>
      </div>
    </section>
  );
}

function AppearancePanel({ appearance, onChange, notice, onClose }: {
  appearance: Appearance;
  onChange: (update: Partial<Appearance>) => void;
  notice: string;
  onClose: () => void;
}) {
  return (
    <section className="appearance-panel" id="appearance-panel" role="dialog" aria-label="Customize appearance">
      <header><div><div className="eyebrow">MAKE IT YOURS</div><h2>Customize PI-THON</h2></div><button className="appearance-close" onClick={onClose} aria-label="Close customization">×</button></header>
      <fieldset><legend>Color theme</legend><div className="appearance-options">
        {appearanceThemes.map(theme => <button key={theme.id} className={appearance.theme === theme.id ? "selected" : ""} aria-pressed={appearance.theme === theme.id} onClick={() => onChange({ theme: theme.id })}>{theme.label}</button>)}
      </div></fieldset>
      <fieldset><legend>Accent color</legend><div className="accent-options">
        {appearanceAccents.map(accent => <button key={accent.id} className={appearance.accent === accent.id ? "selected" : ""} style={{ backgroundColor: accent.color }} aria-label={`${accent.label} accent`} aria-pressed={appearance.accent === accent.id} onClick={() => onChange({ accent: accent.id })} />)}
      </div></fieldset>
      <label className="appearance-range">Text size <span>{appearance.textScale}%</span><input aria-label="Text size" type="range" min="90" max="120" step="10" value={appearance.textScale} onChange={event => onChange({ textScale: Number(event.target.value) })} /></label>
      <label className="appearance-toggle"><span>Animated wave background</span><input type="checkbox" checked={appearance.waves} onChange={event => onChange({ waves: event.target.checked })} /></label>
      <label className="appearance-toggle"><span>Reduce motion</span><input type="checkbox" checked={appearance.reducedMotion} onChange={event => onChange({ reducedMotion: event.target.checked })} /></label>
      <button className="secondary appearance-reset" onClick={() => onChange(defaultAppearance)}>Reset appearance</button>
      <p className="appearance-saved" role={notice ? "alert" : "status"}>{notice || "Your choices are saved on this browser."}</p>
    </section>
  );
}

function Auth({ mode, name, setName, email, setEmail, password, setPassword, error, submit, navigate }: {
  mode: "login" | "signup"; name: string; setName: (v: string)=>void; email: string; setEmail:(v:string)=>void;
  password:string; setPassword:(v:string)=>void; error:string; submit:()=>void; navigate:(v:View)=>void;
}) {
  return (
    <section className="auth-page">
      <div className="auth-art"><div className="brand-mark large">±</div><h2>Maths is a universe.<br/><span>Start exploring.</span></h2><p>Explore every lab without an account. Sign in to keep your progress on this browser.</p></div>
      <div className="auth-card">
        <div className="eyebrow">{mode === "login" ? "WELCOME BACK" : "CREATE YOUR ACCOUNT"}</div>
        <h1>{mode === "login" ? "Login to PI-THON" : "Join PI-THON"}</h1>
        {mode === "signup" && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="student@example.com"/></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>
        {error && <div className="form-error">{error}</div>}
        <button className="primary full" onClick={submit}>{mode === "login" ? "Login" : "Create account"} <span>→</span></button>
        {mode === "login" ? <p className="auth-switch">New to PI-THON? <button onClick={()=>navigate("signup")}>Create an account</button></p> : <p className="auth-switch">Already have an account? <button onClick={()=>navigate("login")}>Login</button></p>}
      </div>
    </section>
  );
}

function Dashboard({ student, navigate, logout, activityWarning }: {
  student: Student;
  navigate:(v:View)=>void;
  logout:()=>void;
  activityWarning:string;
}) {
  const [dailyXp,setDailyXp]=useState<DailyXp>({});
  const [weeklyBars,setWeeklyBars]=useState<{date:string;label:string;points:number}[]>([]);
  const [clearedChallenges,setClearedChallenges]=useState(0);
  const [dashboardNotice,setDashboardNotice]=useState(activityWarning);

  useEffect(()=>{
    setDashboardNotice(activityWarning);
    try {
      setDailyXp(readDailyXp(localStorage.getItem(dailyXpKey(student.email))));
    } catch {
      setDashboardNotice("Weekly XP history could not be read from this browser.");
    }
    try {
      const saved:unknown=JSON.parse(localStorage.getItem("pithon-games-cleared")||"[]");
      if(!Array.isArray(saved))throw new Error("Saved game progress has an unexpected format.");
      setClearedChallenges(new Set(saved.filter((item):item is string=>typeof item==="string")).size);
    } catch {
      setDashboardNotice("Game challenge history could not be read from this browser.");
    }
  },[student.email,activityWarning]);

  useEffect(()=>{
    const today=new Date();
    setWeeklyBars(Array.from({length:7},(_,index)=>{
      const date=new Date(today);
      date.setDate(today.getDate()-(6-index));
      const key=localDateKey(date);
      return {date:key,label:date.toLocaleDateString(undefined,{weekday:"short"}),points:dailyXp[key]||0};
    }));
  },[dailyXp]);

  const weeklyTotal=weeklyBars.reduce((total,day)=>total+day.points,0);
  let cumulativeXp=0;
  const progressPoints=weeklyBars.map((day,index)=>{
    cumulativeXp+=day.points;
    return {...day,cumulativeXp,x:32+index*89,y:160-(cumulativeXp/Math.max(10,weeklyTotal))*120};
  });
  const progressLine=progressPoints.map(point=>`${point.x},${point.y}`).join(" ");
  const progressArea=progressPoints.length?`32,160 ${progressLine} 566,160`:"";
  const currentLevelXp=student.xp%250;
  const levelProgress=Math.floor(currentLevelXp/250*100);
  const xpToNextLevel=250-currentLevelXp;
  const tracks:{icon:string;title:string;description:string;view:View}[]=[
    {icon:"∂",title:"Calculus Core",description:"Rules, derivatives, and challenges",view:"maths"},
    {icon:"⌁",title:"Graph Studio",description:"Explore functions and their shapes",view:"graph"},
    {icon:"◉",title:"Reality Lab",description:"Run interactive math experiments",view:"reality"},
    {icon:"⚔",title:"Game Hall",description:"Earn points with playable challenges",view:"games"},
  ];
  const milestones=[
    {title:"First 100 XP",detail:"Earn your first experience points",complete:student.xp>=100},
    {title:"Level 2",detail:"Reach 250 total XP",complete:student.level>=2},
    {title:"First game answer",detail:"Solve a challenge in the Game Hall",complete:clearedChallenges>0},
  ];
  const milestoneCount=milestones.filter(item=>item.complete).length;
  const activeStreakDays=Math.min(7,Math.max(0,student.streak));

  return (
    <section className="platform-page dashboard-page">
      <aside className="side-nav">
        <button className="side-brand" onClick={()=>navigate("dashboard")}><span className="brand-mark">±</span><b>PI-THON</b></button>
        <button className="selected" onClick={()=>navigate("dashboard")}>◫ <span>Dashboard</span></button>
        <div className="side-label">LEARN</div>
        <button onClick={()=>navigate("maths")}>∂ <span>Maths Cracks</span></button>
        <button onClick={()=>navigate("graph")}>⌁ <span>Graph Academy</span></button>
        <button onClick={()=>navigate("reality")}>◎ <span>Reality Problems</span></button>
        <div className="side-label">EXPLORE</div>
        <button onClick={()=>navigate("games")}>⚔ <span>Games</span></button>
        <button onClick={()=>navigate("history")}>◷ <span>Maths History</span></button>
        <button onClick={()=>navigate("tutor")}>✦ <span>Offline Math Coach</span></button>
        <button className="logout" onClick={logout}>↪ <span>Logout</span></button>
      </aside>
      <div className="content system-content">
        <header className="system-heading">
          <div><div className="eyebrow">PI-THON / SYSTEM DASHBOARD</div><h1>Welcome back, <span className="welcome-name">{student.name}</span></h1><p>Your learning profile, progress, and next challenge.</p></div>
          <div className="system-online"><span><i/> PROFILE ACTIVE</span><small>Progress is stored on this browser</small></div>
        </header>
        {dashboardNotice&&<p className="system-notice" role="status">{dashboardNotice}</p>}
        <div className="system-grid">
          <section className="system-card profile-card">
            <div className="system-card-heading"><div><small>LEARNER PROFILE</small><h2>PI-THON SYSTEM</h2></div><span className="system-tag">LVL {student.level}</span></div>
            <div className="profile-identity"><div className="system-avatar" aria-hidden="true">{student.name.charAt(0).toUpperCase()}</div><div><h3>{student.name}</h3><p>{student.email}</p><span className="profile-rank">CALCULUS EXPLORER</span></div></div>
            <div className="profile-xp">
              <div className="profile-xp-label"><span>EXPERIENCE POINTS</span><strong>{student.xp} XP</strong></div>
              <div className="system-progress"><i style={{width:`${levelProgress}%`}}/></div>
              <div className="profile-xp-label profile-xp-sub"><span>LEVEL {student.level}</span><span>{xpToNextLevel} XP TO NEXT LEVEL</span></div>
            </div>
            <div className="profile-stats"><div><small>DAILY STREAK</small><strong>🔥 {student.streak} days</strong></div><div><small>GAME ANSWERS</small><strong>{clearedChallenges} solved</strong></div></div>
          </section>

          <section className="system-card activity-card">
            <div className="system-card-heading"><div><small>YOUR LEARNING PROGRESS · LAST 7 DAYS</small><h2>XP Progress</h2></div><strong className="weekly-total">+{weeklyTotal} <small>XP</small></strong></div>
            <div className="dashboard-progress-plot">
              <svg viewBox="0 0 600 190" role="img" aria-label={`Cumulative XP progress over the last 7 days: ${weeklyTotal} XP`}>
                <defs><linearGradient id="dashboard-progress-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--cyan)" stopOpacity=".3"/><stop offset="100%" stopColor="var(--cyan)" stopOpacity="0"/></linearGradient></defs>
                {[40,100,160].map(y=><line key={y} x1="32" x2="566" y1={y} y2={y} className="dashboard-progress-gridline"/> )}
                {progressPoints.length>0&&<polygon points={progressArea} fill="url(#dashboard-progress-fill)"/>}
                {progressPoints.length>0&&<polyline points={progressLine} className="dashboard-progress-line"/>}
                {progressPoints.map(point=><g key={point.date}><title>{point.date}: {point.cumulativeXp} cumulative XP (+{point.points} XP)</title><circle cx={point.x} cy={point.y} r="4" className="dashboard-progress-point"/></g>)}
              </svg>
              <div className="dashboard-progress-labels">{progressPoints.map(point=><span key={point.date}>{point.label}</span>)}</div>
            </div>
            {weeklyTotal===0&&<p className="chart-empty">Earn XP from a lesson or game to build your progress graph.</p>}
            <div className="streak-week" aria-label={`${activeStreakDays} active days in current streak`}>
              {weeklyBars.map((day,index)=><span key={`streak-${day.date}`} className={index>=7-activeStreakDays?"active":""} title={`${day.label}${index>=7-activeStreakDays?" · current streak":""}`}>{day.label.slice(0,1)}</span>)}
              <b>{student.streak}-day streak</b>
            </div>
          </section>

          <section className="system-card skill-card">
            <div className="system-card-heading"><div><small>CHOOSE YOUR NEXT PATH</small><h2>Skill Tracks</h2></div></div>
            <div className="skill-track-list">{tracks.map(track=><button key={track.view} className="skill-track" onClick={()=>navigate(track.view)}><span className="skill-icon">{track.icon}</span><span className="skill-track-copy"><strong>{track.title}</strong><small>{track.description}</small></span><span className="skill-arrow">↗</span></button>)}</div>
          </section>

          <section className="system-card level-goal-card">
            <div className="system-card-heading"><div><small>NEXT LEVEL TARGET</small><h2>Level {student.level+1}</h2></div><span className="goal-crown">✦</span></div>
            <div className="level-goal-content"><div className="level-ring" style={{background:`conic-gradient(var(--cyan) ${levelProgress}%, var(--grid) 0)`}} role="img" aria-label={`${levelProgress}% of this level completed`}><div><strong>{levelProgress}%</strong><small>COMPLETE</small></div></div><div><strong>{xpToNextLevel} XP remaining</strong><p>Keep learning to unlock your next PI-THON level.</p><button className="dashboard-link" onClick={()=>navigate("maths")}>Continue learning →</button></div></div>
          </section>

          <section className="system-card milestone-card">
            <div className="system-card-heading"><div><small>ACHIEVEMENTS</small><h2>Milestones</h2></div><span className="system-tag">{milestoneCount}/{milestones.length}</span></div>
            <div className="milestone-list">{milestones.map((item,index)=><div className={`milestone ${item.complete?"earned":""}`} key={item.title}><span>{item.complete?"✓":String(index+1).padStart(2,"0")}</span><div><strong>{item.title}</strong><small>{item.detail}</small></div></div>)}</div>
          </section>

          <section className="system-card mission-card">
            <div className="mission-orbit">∂</div><small>DAILY MISSION</small><h2>Make one more idea click.</h2><p>Practice a derivative, explore a graph, or take on a game challenge.</p><button className="primary" onClick={()=>navigate("maths")}>Open Maths Lab →</button>
          </section>

          <section className="system-card coach-card">
            <div className="coach-sigil">∂</div><div><small>OFFLINE MATH COACH</small><h2>Need a hint?</h2><p>Ask about derivatives, tangent lines, or calculus rules.</p><button className="dashboard-link" onClick={()=>navigate("tutor")}>Ask the Math Coach →</button></div>
          </section>
        </div>
      </div>
    </section>
  );
}

function MathsLab({ award, navigate, signedIn }: { award:(n:number)=>void; navigate:(v:View)=>void; signedIn:boolean }) {
  const [tab,setTab]=useState<"lesson"|"challenge"|"lab">("lab");
  const [lessonAnswer,setLessonAnswer]=useState("");
  const [lessonFeedback,setLessonFeedback]=useState("");
  const [lessonRewarded,setLessonRewarded]=useState(false);
  const [input,setInput]=useState("x^3 + 5*x^2 - 4*x + 7");
  const [original,setOriginal]=useState(""); const [derivative,setDerivative]=useState(""); const [second,setSecond]=useState("");
  const [error,setError]=useState(""); const [x0,setX0]=useState(1); const [range,setRange]=useState(6);
  const [challengeIndex,setChallengeIndex]=useState(0); const [answer,setAnswer]=useState(""); const [feedback,setFeedback]=useState("");
  const [challengeLevel,setChallengeLevel]=useState(1); const [unlockedChallengeLevel,setUnlockedChallengeLevel]=useState(1);
  const [challengeComplete,setChallengeComplete]=useState(false); const [dailyHintOpen,setDailyHintOpen]=useState(false);
  const [challengeProgressNotice,setChallengeProgressNotice]=useState("");
  const dailyQuestions=dailyChallengeLevels[challengeLevel-1]??dailyChallengeLevels[0];
  const currentDailyQuestion=dailyQuestions[challengeIndex]??dailyQuestions[0];
  useEffect(()=>{
    try {
      const saved=localStorage.getItem("pithon-daily-unlocked-level");
      if(saved===null)return;
      const level=Number(saved);
      if(!Number.isInteger(level)||level<1||level>dailyChallengeLevels.length)throw new Error("Saved daily challenge level is invalid.");
      setUnlockedChallengeLevel(level);
    } catch {setChallengeProgressNotice("Saved challenge progress could not be loaded; Level 1 remains available.");}
  },[]);
  function chooseChallengeLevel(level:number){
    if(level>unlockedChallengeLevel)return;
    setChallengeLevel(level);setChallengeIndex(0);setAnswer("");setFeedback("");setChallengeComplete(false);setDailyHintOpen(false);
  }
  function advanceChallenge(){
    if(challengeIndex+1<dailyQuestions.length){
      setChallengeIndex(index=>index+1);setAnswer("");setFeedback("");setDailyHintOpen(false);return;
    }
    setChallengeComplete(true);
    if(challengeLevel<dailyChallengeLevels.length&&unlockedChallengeLevel<challengeLevel+1){
      const nextLevel=challengeLevel+1;
      setUnlockedChallengeLevel(nextLevel);
      try {localStorage.setItem("pithon-daily-unlocked-level",String(nextLevel));}
      catch {setChallengeProgressNotice(`Level ${nextLevel} is unlocked for this visit but could not be saved in this browser.`);}
    }
  }
  function checkLessonAnswer(){
    try {
      if(equivalentMathExpressions(lessonAnswer,"20*x^3")) {
        if(!lessonRewarded){if(signedIn)award(10);setLessonRewarded(true);}
        setLessonFeedback(lessonRewarded?"Already completed. Your answer is correct.":signedIn?"Correct! 5·4 = 20, and the exponent drops from 4 to 3. · +10 XP":"Correct! 5·4 = 20, and the exponent drops from 4 to 3.");
      } else setLessonFeedback("Not quite. Bring down the exponent 4, then subtract 1 from it.");
    } catch {setLessonFeedback("Enter a valid derivative expression, such as 20*x^3.");}
  }
  function solve(){setError("");try{const expr=cleanExpression(input);if(!expr)throw new Error("Enter a function of x.");const parsed=nerdamer(expr).toString();const diff=nerdamer.diff(expr,"x").toString();const diff2=nerdamer.diff(diff,"x").toString();setOriginal(parsed);setDerivative(nerdamer(diff).toString());setSecond(nerdamer(diff2).toString());}catch(e:any){setError(e?.message||"Check the expression syntax.");}}
  const traces=useMemo(()=>{if(!original||!derivative)return[];const xs:number[]=[];const fs:(number|null)[]=[];const ds:(number|null)[]=[];const tangent:(number|null)[]=[];const y0=evaluateNumber(original,x0);const slope=evaluateNumber(derivative,x0);for(let i=0;i<=300;i++){const x=-range+(2*range*i/300);xs.push(x);fs.push(evaluateNumber(original,x));ds.push(evaluateNumber(derivative,x));tangent.push(y0!==null&&slope!==null?slope*(x-x0)+y0:null);}return[{x:xs,y:fs,type:"scatter",mode:"lines",name:"f(x)",line:{color:"#7c8cff",width:3}},{x:xs,y:ds,type:"scatter",mode:"lines",name:"f′(x)",line:{color:"#22d3ee",width:3}},{x:xs,y:tangent,type:"scatter",mode:"lines",name:"Tangent",line:{color:"#ff9f43",width:2,dash:"dash"}}];},[original,derivative,x0,range]);
  function submitAnswer(){
    if(challengeComplete||feedback.startsWith("Correct"))return;
    try {
      if(equivalentMathExpressions(answer,currentDailyQuestion.answer)){
        if(signedIn)award(20);
        setFeedback(signedIn?"Correct! +20 XP":"Correct!");
      } else setFeedback(`Not quite. ${currentDailyQuestion.hint}`);
    } catch {setFeedback("Enter a valid mathematical expression for your derivative.");}
  }
  return (
    <section className="platform-page">
      <aside className="side-nav compact"><button onClick={()=>navigate("dashboard")}>← <span>Dashboard</span></button><div className="side-label">MATHS CRACKS</div><button className={tab==="lesson"?"selected":""} onClick={()=>setTab("lesson")}>▦ <span>Lessons</span></button><button className={tab==="challenge"?"selected":""} onClick={()=>setTab("challenge")}>◎ <span>Challenges</span></button><button className={tab==="lab"?"selected":""} onClick={()=>setTab("lab")}>∂ <span>Differentiation Lab</span></button><button onClick={()=>navigate("graph")}>⌁ <span>Graph Academy</span></button></aside>
      <div className="content module-page">
        {tab==="lesson"&&<><header className="module-header"><div><div className="eyebrow">LEVEL 4 · BASIC RULES</div><h1>Power Rule Mastery</h1></div><button className="secondary" onClick={()=>setTab("lab")}>Open Lab</button></header><div className="lesson-layout"><article className="lesson-card"><small>CONCEPT</small><h2>If f(x) = xⁿ, then f′(x) = nxⁿ⁻¹</h2><p>Bring the original exponent down as a multiplier, then reduce the exponent by one.</p><h3>Example</h3><div className="worked">f(x)=x³<br/>f′(x)=3x³⁻¹=<b>3x²</b></div><h3>Try it</h3><p>Find d/dx (5x⁴).</p><div className="answer-row"><input aria-label="Your derivative answer" value={lessonAnswer} onChange={e=>setLessonAnswer(e.target.value)} onKeyDown={e=>e.key==="Enter"&&checkLessonAnswer()} placeholder="Type your answer"/><button className="primary" onClick={checkLessonAnswer}>Check</button></div>{lessonFeedback&&<p className={`lesson-feedback ${lessonFeedback.startsWith("Correct")||lessonFeedback.startsWith("Already")?"correct":"incorrect"}`} role="status">{lessonFeedback}</p>}</article><aside className="lesson-progress"><b>Lesson progress</b><div className="progress-ring">{lessonRewarded?"100%":"0%"}</div><p>Power rule</p><p>Constant multiple</p><p>Sum and difference</p></aside></div></>}
        {tab==="challenge"&&<><header className="module-header"><div><div className="eyebrow">DAILY DIFFERENTIATION PATH</div><h1>Level {challengeLevel}: {challengeLevelNames[challengeLevel-1]}</h1></div><b>{challengeComplete?"Complete":`Question ${challengeIndex+1} / ${dailyQuestions.length}`}</b></header><div className="challenge-level-picker" aria-label="Daily challenge levels">{challengeLevelNames.map((name,index)=>{const level=index+1;const locked=level>unlockedChallengeLevel;return <button key={name} className={challengeLevel===level?"selected":""} onClick={()=>chooseChallengeLevel(level)} disabled={locked} aria-pressed={challengeLevel===level}>{locked?"🔒":`LEVEL ${level}`}<small>{name}{locked?" · Complete the previous level":""}</small></button>;})}</div>{challengeProgressNotice&&<p className="form-error" role="status">{challengeProgressNotice}</p>}{challengeComplete?<div className="challenge-card challenge-complete"><div className="eyebrow">LEVEL {challengeLevel} CLEARED</div><h2>{challengeLevel<dailyChallengeLevels.length?`${challengeLevelNames[challengeLevel]} level unlocked!`:"You completed every daily challenge level!"}</h2><p>{dailyQuestions.length} problems solved. Keep going to build your calculus skills.</p><div className="answer-actions">{challengeLevel<dailyChallengeLevels.length&&<button className="primary" onClick={()=>chooseChallengeLevel(challengeLevel+1)}>Start {challengeLevelNames[challengeLevel]} level →</button>}<button className="secondary" onClick={()=>chooseChallengeLevel(challengeLevel)}>Replay this level</button></div></div>:<div className="challenge-card"><div className="challenge-progress"><i style={{width:`${(challengeIndex+(feedback.startsWith("Correct")?1:0))/dailyQuestions.length*100}%`}}/></div><small>{currentDailyQuestion.tier} · {challengeIndex+1} of {dailyQuestions.length}</small><h2>{currentDailyQuestion.prompt}</h2><input aria-label="Your derivative answer" value={answer} onChange={e=>setAnswer(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submitAnswer()} placeholder="Enter derivative, e.g. 2*x" disabled={feedback.startsWith("Correct")}/><div className="answer-actions"><button className="secondary" onClick={()=>setDailyHintOpen(value=>!value)}>{dailyHintOpen?"Hide hint":"Show hint"}</button><button className="primary" onClick={submitAnswer} disabled={feedback.startsWith("Correct")}>Check answer</button></div>{dailyHintOpen&&<div className="game-hint"><b>HINT</b><p>{currentDailyQuestion.hint}</p></div>}{feedback&&<div className={`feedback ${feedback.startsWith("Correct")?"correct":""}`} role="status">{feedback}</div>}{feedback.startsWith("Correct")&&<button className="primary next-game-question" onClick={advanceChallenge}>{challengeIndex+1===dailyQuestions.length?"Finish level":"Next question"} →</button>}</div>}</>}
        {tab==="lab"&&<><header className="module-header"><div><div className="eyebrow">MATHEMATICS LAB</div><h1>Interactive Differentiation Lab</h1></div><button className="secondary" onClick={()=>navigate("graph")}>Open Graph Academy</button></header><div className="lab-grid"><section className="lab-panel"><label>FUNCTION OF x</label><input className="expression" value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&solve()} placeholder="e.g. sin(x)*x^2"/><button className="primary full" onClick={solve}>Differentiate <span>→</span></button>{error&&<div className="form-error">{error}</div>}{derivative&&<><div className="answer-box"><small>SOLUTION</small><h2>f′(x) = {derivative}</h2>{second&&<p>Second derivative: f″(x) = {second}</p>}</div><div className="solution-steps"><b>1 · Identify</b><p>Differentiate f(x) = {original} with respect to x.</p><b>2 · Apply the rules</b><p>The symbolic engine identifies the applicable differentiation structures.</p><b>3 · Verify</b><p>The result is generated and evaluated using Nerdamer.</p></div></>}</section><section className="lab-panel"><div className="chart-title"><div><small>LIVE EXPLORATION</small><h2>Function &amp; derivative</h2></div></div>{derivative?<><Plot data={traces as any} layout={{autosize:true,height:390,paper_bgcolor:"var(--panel)",plot_bgcolor:"var(--panel)",font:{color:"var(--text)"},margin:{l:45,r:20,t:20,b:45},xaxis:{gridcolor:"var(--grid)"},yaxis:{gridcolor:"var(--grid)"},legend:{orientation:"h",y:-.15}}} config={{responsive:true,displaylogo:false,scrollZoom:true}} style={{width:"100%"}} useResizeHandler/><div className="sliders"><label>Selected x <input type="range" min={-range} max={range} step=".1" value={x0} onChange={e=>setX0(Number(e.target.value))}/><b>{formatNumber(x0)}</b></label><label>Graph range <input type="range" min="3" max="12" value={range} onChange={e=>setRange(Number(e.target.value))}/><b>±{range}</b></label></div></>:<div className="empty-chart">Enter a function and select “Differentiate” to generate its graph.</div>}</section></div></>}
      </div>
    </section>
  );
}

function Calculator({ onClose }: { onClose:()=>void }) {
  const [expression,setExpression]=useState(""); const [result,setResult]=useState("0"); const [operation,setOperation]=useState("Evaluate");
  function calculate(){try{let value;if(operation==="Differentiate")value=nerdamer.diff(cleanExpression(expression),"x").toString();else if(operation==="Integrate")value=(nerdamer as any).integrate(cleanExpression(expression),"x").toString();else if(operation==="Simplify")value=nerdamer(cleanExpression(expression)).toString();else value=String(evaluate(expression));setResult(value);}catch{setResult("Unable to evaluate this expression.");}}
  const keys=["7","8","9","÷","4","5","6","×","1","2","3","−","0",".","(",")"];
  return <section className="tool-panel calculator-panel"><header><div><small>PI-THON SCIENTIFIC</small><h2>Calculator</h2></div><button onClick={onClose}>×</button></header><select value={operation} onChange={e=>setOperation(e.target.value)}><option>Evaluate</option><option>Differentiate</option><option>Integrate</option><option>Simplify</option></select><input className="calculator-display" value={expression} onChange={e=>setExpression(e.target.value)} onKeyDown={e=>e.key==="Enter"&&calculate()} placeholder="Enter expression"/><div className="calculator-result">{result}</div><div className="calculator-grid">{keys.map(k=><button key={k} onClick={()=>setExpression(v=>v+(k==="×"?"*":k==="÷"?"/":k==="−"?"-":k))}>{k}</button>)}</div><div className="function-row"><button onClick={()=>setExpression(v=>v+"sin(")}>sin</button><button onClick={()=>setExpression(v=>v+"cos(")}>cos</button><button onClick={()=>setExpression(v=>v+"log(")}>log</button><button onClick={()=>setExpression(v=>v+"sqrt(")}>sqrt</button></div><button className="primary full" onClick={calculate}>Calculate</button></section>;
}

function AssistantPanel({ student, onClose, navigate }: { student:Student|null; onClose:()=>void; navigate:(v:View)=>void }) {
  const [text,setText]=useState("");
  const [reply,setReply]=useState(`Hi ${student?.name||"there"}! I’m the offline Math Coach. Ask me to differentiate a function or explain a calculus rule.`);
  const [voiceReplies,setVoiceReplies]=useState(false);
  const [listening,setListening]=useState(false);
  const [voiceStatus,setVoiceStatus]=useState("");
  const recognitionRef=useRef<any>(null);

  useEffect(()=>()=>{recognitionRef.current?.stop();window.speechSynthesis?.cancel();},[]);

  function speak(value:string){
    if(!("speechSynthesis" in window)){setVoiceStatus("Spoken replies are not available in this browser.");return;}
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(value);
    utterance.lang="en-US";
    utterance.onerror=()=>setVoiceStatus("The spoken reply could not be played in this browser.");
    window.speechSynthesis.speak(utterance);
  }
  function listen(){
    if(listening){recognitionRef.current?.stop();setListening(false);setVoiceStatus("Listening stopped.");return;}
    const SpeechRecognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!SpeechRecognition){setVoiceStatus("Microphone recognition is not available in this browser. You can still type and use spoken replies.");return;}
    try{
      const recognition=new SpeechRecognition();
      recognitionRef.current=recognition;
      recognition.lang="en-US";
      recognition.onresult=(event:any)=>{setText(event.results[0][0].transcript);setVoiceStatus("Transcript ready—review it, then press Send.");};
      recognition.onerror=()=>{recognitionRef.current=null;setListening(false);setVoiceStatus("Microphone access failed. Check this site’s permission or type your question.");};
      recognition.onend=()=>{recognitionRef.current=null;setListening(false);};
      recognition.start();
      setListening(true);
      setVoiceStatus("Listening…");
    }catch{
      setListening(false);
      setVoiceStatus("Could not start speech recognition. Check microphone permission or type your question.");
    }
  }
  function send(){
    if(!text.trim())return;
    const nextReply=localMathCoachReply(text.trim());
    setReply(nextReply);
    setText("");
    setVoiceStatus("");
    if(voiceReplies)speak(nextReply);
  }

  return (
    <section className="tool-panel assistant-panel" aria-label="Offline Math Coach">
      <header><div className="assistant-avatar">∂</div><div><small>OFFLINE MATH COACH</small><h2>Math Coach</h2></div><button onClick={onClose} aria-label="Close Math Coach">×</button></header>
      <div className="assistant-voice-controls">
        <span>Voice replies</span><button className={voiceReplies?"active":""} aria-pressed={voiceReplies} onClick={()=>setVoiceReplies(enabled=>!enabled)}>{voiceReplies?"On":"Off"}</button>
      </div>
      <div className="assistant-message"><b>Math Coach</b><p>{reply}</p><button className="speak-message" onClick={()=>speak(reply)} aria-label="Read response aloud">▶</button></div>
      <div className="assistant-actions"><button onClick={()=>navigate("tutor")}>Open Math Coach</button><button onClick={()=>navigate("maths")}>Differentiation Lab</button></div>
      <div className="chat-input"><input aria-label="Ask the Math Coach" value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Try: Differentiate x^2 at x=3"/><button className={listening?"active":""} onClick={listen} aria-label={listening?"Stop voice input":"Use voice input"}>{listening?"■":"🎙"}</button><button onClick={send}>Send</button></div>
      {voiceStatus&&<p className="voice-status" role="status">{voiceStatus}</p>}
    </section>
  );
}
