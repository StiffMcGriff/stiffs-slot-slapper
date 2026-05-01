import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import "./App.css";
import HeroLogo from "./HeroLogo";

const DEFAULT_MIDI_MAP = {
  lossSmall: null,
  lossMed: null,
  winSmall: null,
  winMed: null,
  lossBig: null,
  winBig: null,
  winLarge: null,
  bonus: null,
};

const BIG_WIN_AMOUNT = 1;

function App() {
  const [gameName, setGameName] = useState("Stallion Grand");
  const [bankroll, setBankroll] = useState(30);
  const [balance, setBalance] = useState(30);
  const [spinCount, setSpinCount] = useState(0);
  const [lastBonusSpin, setLastBonusSpin] = useState(0);

  const [midiStatus, setMidiStatus] = useState("MIDI not connected");
  const [lastMidi, setLastMidi] = useState("None");
  const [learnTarget, setLearnTarget] = useState(null);

  const [smallWins, setSmallWins] = useState(0);
  const [bigWins, setBigWins] = useState(0);
  const [totalWins, setTotalWins] = useState(0);
  const [totalLosses, setTotalLosses] = useState(0);
  const [backToBackBigWins, setBackToBackBigWins] = useState(0);
  const [currentBigWinStreak, setCurrentBigWinStreak] = useState(0);

  const [sessionHistory, setSessionHistory] = useState(() => {
    const saved = localStorage.getItem("slotTrackerSessionHistory");
    return saved ? JSON.parse(saved) : [];
  });

  const [midiMap, setMidiMap] = useState(() => {
    const saved = localStorage.getItem("slotTrackerMidiMap");
    return saved ? JSON.parse(saved) : DEFAULT_MIDI_MAP;
  });

  const profit = balance - bankroll;
  const profitPct = bankroll ? (profit / bankroll) * 100 : 0;
  const stopLoss = bankroll * 0.6;
  const tightenPoint = bankroll * 1.2;
  const takeProfit = bankroll * 1.5;
  const spinsSinceBonus = spinCount - lastBonusSpin;

  const decision = useMemo(() => {
    if (balance <= stopLoss) return "STOP SESSION";
    if (balance >= takeProfit) return "CASH OUT";
    if (balance >= tightenPoint) return "TIGHTEN UP";
    if (spinsSinceBonus >= 100) return "SWITCH SLOT";
    if (spinsSinceBonus >= 70) return "WATCH CLOSE";
    return "STAY";
  }, [balance, stopLoss, takeProfit, tightenPoint, spinsSinceBonus]);

  const playTone = (type) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      oscillator.connect(gain);
      gain.connect(audioCtx.destination);
      oscillator.type = "sine";
      oscillator.frequency.value = type === "profit" ? 880 : 180;

      gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.2, audioCtx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.35);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.38);
    } catch {
      console.warn("Audio alert unavailable.");
    }
  };

  const saveMidiMap = (next) => {
    setMidiMap(next);
    localStorage.setItem("slotTrackerMidiMap", JSON.stringify(next));
  };

  const saveHistory = (nextHistory) => {
    setSessionHistory(nextHistory);
    localStorage.setItem("slotTrackerSessionHistory", JSON.stringify(nextHistory));
  };

  const downloadFile = (filename, content, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const saveKeypadConfiguration = () => {
    const config = {
      app: "FLkey37 Grind Tracker",
      savedAt: new Date().toISOString(),
      suggestedFolder: "D:\\Stiff McGriff",
      midiMap,
      buttonMap: {
        lossSmall: "Pad 1 = -0.10",
        lossMed: "Pad 2 = -0.20",
        winSmall: "Pad 3 = +0.10",
        winMed: "Pad 4 = +0.50",
        lossBig: "Pad 5 = -1.00",
        winBig: "Pad 6 = +1.00",
        winLarge: "Pad 7 = +5.00",
        bonus: "Pad 8 = Bonus Hit",
      },
    };

    downloadFile(
      "FLkey37_KeyPad_Configuration.json",
      JSON.stringify(config, null, 2),
      "application/json"
    );
  };

  const saveStatSheet = () => {
    const headers = [
      "Date",
      "Game Name",
      "Start Bankroll",
      "Final Balance",
      "Profit",
      "Total Spins",
      "Total Wins",
      "Total Losses",
      "Small Wins",
      "Big Wins",
      "Back To Back Big Wins",
    ];

    const rows = sessionHistory.map((s) => [
      s.date,
      s.gameName,
      s.bankroll,
      s.finalBalance,
      s.profit,
      s.totalSpins,
      s.totalWins,
      s.totalLosses,
      s.smallWins,
      s.bigWins,
      s.backToBackBigWins,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");

    downloadFile("FLkey37_Slot_Tracker_Stat_Sheet.csv", csv, "text/csv");
  };

  const addSpin = (amount) => {
    const nextBalance = Math.max(0, +(balance + amount).toFixed(2));

    setSpinCount((s) => s + 1);
    setBalance(nextBalance);

    if (nextBalance >= takeProfit) playTone("profit");
    if (nextBalance <= stopLoss) playTone("loss");

    if (amount > 0) {
      setTotalWins((n) => n + 1);

      if (amount >= BIG_WIN_AMOUNT) {
        setBigWins((n) => n + 1);
        setCurrentBigWinStreak((streak) => {
          const nextStreak = streak + 1;
          if (nextStreak >= 2) setBackToBackBigWins((n) => n + 1);
          return nextStreak;
        });
      } else {
        setSmallWins((n) => n + 1);
        setCurrentBigWinStreak(0);
      }
    }

    if (amount < 0) {
      setTotalLosses((n) => n + 1);
      setCurrentBigWinStreak(0);
    }
  };

  const resetSession = () => {
    setBalance(bankroll);
    setSpinCount(0);
    setLastBonusSpin(0);
    setSmallWins(0);
    setBigWins(0);
    setTotalWins(0);
    setTotalLosses(0);
    setBackToBackBigWins(0);
    setCurrentBigWinStreak(0);
  };

  const stopAndLogSession = () => {
    const entry = {
      id: Date.now(),
      date: new Date().toLocaleString(),
      gameName,
      bankroll,
      finalBalance: balance,
      profit: +(balance - bankroll).toFixed(2),
      totalWins,
      totalLosses,
      smallWins,
      bigWins,
      backToBackBigWins,
      totalSpins: spinCount,
    };

    saveHistory([entry, ...sessionHistory]);
    resetSession();
  };

  const clearHistory = () => {
    saveHistory([]);
  };

  const handleMidiNote = (note, velocity) => {
    if (velocity === 0) return;

    setLastMidi(`Note ${note} / Velocity ${velocity}`);

    if (learnTarget) {
      saveMidiMap({ ...midiMap, [learnTarget]: note });
      setLearnTarget(null);
      return;
    }

    const action = Object.entries(midiMap).find(([, v]) => v === note)?.[0];

    if (action === "lossSmall") addSpin(-0.1);
    if (action === "lossMed") addSpin(-0.2);
    if (action === "winSmall") addSpin(0.1);
    if (action === "winMed") addSpin(0.5);
    if (action === "lossBig") addSpin(-1);
    if (action === "winBig") addSpin(1);
    if (action === "winLarge") addSpin(5);
    if (action === "bonus") setLastBonusSpin(spinCount);
  };

  const connectMidi = async () => {
    if (!navigator.requestMIDIAccess) {
      setMidiStatus("Use Chrome or Edge. Web MIDI not supported here.");
      return;
    }

    try {
      const access = await navigator.requestMIDIAccess();
      const inputs = Array.from(access.inputs.values());

      if (!inputs.length) {
        setMidiStatus("No MIDI input found. Reconnect FLkey37 and refresh.");
        return;
      }

      inputs.forEach((input) => {
        input.onmidimessage = (event) => {
          const [status, note, velocity] = event.data;
          const command = status & 0xf0;

          if (command === 0x90 || command === 0x80) {
            handleMidiNote(note, velocity || 0);
          }
        };
      });

      setMidiStatus(`Connected: ${inputs.map((i) => i.name).join(", ")}`);
    } catch (err) {
      setMidiStatus(`MIDI failed: ${err.message}`);
    }
  };

  const learnButtons = [
    ["lossSmall", "Pad 1 = -0.10"],
    ["lossMed", "Pad 2 = -0.20"],
    ["winSmall", "Pad 3 = +0.10"],
    ["winMed", "Pad 4 = +0.50"],
    ["lossBig", "Pad 5 = -1.00"],
    ["winBig", "Pad 6 = +1.00"],
    ["winLarge", "Pad 7 = +5.00"],
    ["bonus", "Pad 8 = Bonus Hit"],
  ];

return (
    <div className="page">
      {/* HERO SECTION - Cinematic animated logo */}
      <HeroLogo />
      
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="panel">
        <h1>FLkey37 Grind Tracker</h1>
        <p className="sub">Manual SC / GC tracker with MIDI learn, stop logging, stat sheets, and alert tones.</p>

        <div className="card">
          <button onClick={connectMidi}>Connect FLkey37</button>
          <p>{midiStatus}</p>
          <p>Last MIDI: {lastMidi}</p>
          {learnTarget && <strong>Tap FLkey control for: {learnTarget}</strong>}
        </div>

        <div className="grid">
          <label>
            Game Name
            <input value={gameName} onChange={(e) => setGameName(e.target.value)} />
          </label>

          <label>
            Start Bankroll
            <input type="number" value={bankroll} onChange={(e) => setBankroll(Number(e.target.value || 0))} />
          </label>

          <label>
            Current Balance
            <input type="number" value={balance} onChange={(e) => setBalance(Number(e.target.value || 0))} />
          </label>

          <label>
            Big Win Threshold
            <input value={`${BIG_WIN_AMOUNT}+`} disabled />
          </label>
        </div>

        <div className={`decision ${decision.toLowerCase().replaceAll(" ", "-")}`}>
          {decision}
        </div>

        <div className="stats">
          <div><span>Spins</span><b>{spinCount}</b></div>
          <div><span>Profit</span><b>{profit.toFixed(2)}</b></div>
          <div><span>P/L %</span><b>{profitPct.toFixed(1)}%</b></div>
          <div><span>Since Bonus</span><b>{spinsSinceBonus}</b></div>
          <div><span>Total Wins</span><b>{totalWins}</b></div>
          <div><span>Total Losses</span><b>{totalLosses}</b></div>
          <div><span>Small Wins</span><b>{smallWins}</b></div>
          <div><span>Big Wins</span><b>{bigWins}</b></div>
          <div><span>B2B Big Wins</span><b>{backToBackBigWins}</b></div>
        </div>

        <div className="buttons">
          <button onClick={() => addSpin(-0.1)}>-0.10</button>
          <button onClick={() => addSpin(-0.2)}>-0.20</button>
          <button onClick={() => addSpin(0.1)}>+0.10</button>
          <button onClick={() => addSpin(0.5)}>+0.50</button>
          <button onClick={() => addSpin(-1)}>-1</button>
          <button onClick={() => addSpin(1)}>+1</button>
          <button onClick={() => addSpin(5)}>+5</button>
          <button onClick={() => setLastBonusSpin(spinCount)}>Bonus</button>
          <button className="neutral" onClick={resetSession}>Reset Current</button>
          <button className="danger" onClick={stopAndLogSession}>STOP + Log Session</button>
        </div>

        <h2>MIDI Learn</h2>
        <div className="learn">
          {learnButtons.map(([key, label]) => (
            <button key={key} onClick={() => setLearnTarget(key)}>
              {label} {midiMap[key] !== null ? `(N${midiMap[key]})` : ""}
            </button>
          ))}
        </div>

        <div className="historyHeader">
          <h2>Session History</h2>
          <div className="historyActions">
            <button className="neutral" onClick={saveKeypadConfiguration}>Save KeyPad Configuration</button>
            <button className="neutral" onClick={saveStatSheet}>Save Stat Sheet CSV</button>
            <button className="neutral" onClick={clearHistory}>Clear History</button>
          </div>
        </div>

        <div className="history">
          {sessionHistory.length === 0 && (
            <p className="empty">No logged sessions yet. Press STOP + Log Session when you finish a game.</p>
          )}

          {sessionHistory.map((s) => (
            <div className="historyItem" key={s.id}>
              <div className="historyTop">
                <b>{s.gameName}</b>
                <span>{s.date}</span>
              </div>

              <div className="historyGrid">
                <span>Spins: {s.totalSpins}</span>
                <span>Profit: {s.profit}</span>
                <span>Start: {s.bankroll}</span>
                <span>Final: {s.finalBalance}</span>
                <span>Total Wins: {s.totalWins}</span>
                <span>Total Losses: {s.totalLosses}</span>
                <span>Small Wins: {s.smallWins}</span>
                <span>Big Wins: {s.bigWins}</span>
                <span>B2B Big Wins: {s.backToBackBigWins}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export default App;