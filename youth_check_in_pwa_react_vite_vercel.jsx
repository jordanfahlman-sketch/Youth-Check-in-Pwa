// =============================
// SETUP INSTRUCTIONS
// =============================
// 1. Create a new Vite React app:
//    npm create vite@latest youth-checkin -- --template react
//    cd youth-checkin
//    npm install
//
// 2. Install deps:
//    npm install axios framer-motion
//
// 3. Replace src/App.jsx with this file
// 4. Create /api/pco.js in Vercel (see bottom)
// 5. Deploy to Vercel
// =============================

import { useState, useEffect } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";

export default function App() {
  const [screen, setScreen] = useState("home");
  const [roster, setRoster] = useState([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);

  // Load roster once (mock for now)
  useEffect(() => {
    fetchRoster();
  }, []);

  const fetchRoster = async () => {
    try {
      const res = await axios.get("/api/pco?type=roster");
      setRoster(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!query) return setResults([]);

    const filtered = roster.filter((p) =>
      `${p.first_name} ${p.last_name}`
        .toLowerCase()
        .includes(query.toLowerCase())
    );

    setResults(filtered);
  }, [query, roster]);

  const handleCheckIn = async (person) => {
    setSelected(person);

    try {
      await axios.post("/api/pco", {
        type: "checkin",
        personId: person.id,
      });

      setScreen("celebration");

      setTimeout(() => {
        setScreen("home");
        setQuery("");
        setSelected(null);
      }, 5000);
    } catch (e) {
      console.error(e);
      alert("Error checking in");
    }
  };

  return (
    <div className="h-screen w-screen bg-black text-white flex items-center justify-center">
      <AnimatePresence mode="wait">
        {screen === "home" && (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center"
            onClick={() => setScreen("search")}
          >
            <h1 className="text-5xl font-bold">Rise Youth</h1>
            <p className="mt-4 text-xl animate-pulse">Tap to Check In</p>
          </motion.div>
        )}

        {screen === "search" && (
          <motion.div
            key="search"
            initial={{ x: 100 }}
            animate={{ x: 0 }}
            exit={{ x: -100 }}
            className="w-full max-w-2xl"
          >
            <input
              autoFocus
              className="w-full p-4 text-black text-2xl"
              placeholder="What's your name?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />

            <div className="mt-4 space-y-2">
              {results.map((p) => (
                <div
                  key={p.id}
                  className="p-4 bg-gray-800 text-xl rounded"
                  onClick={() => handleCheckIn(p)}
                >
                  {p.first_name} {p.last_name}
                </div>
              ))}
            </div>

            <button
              className="mt-6 text-gray-400"
              onClick={() => setScreen("home")}
            >
              Back
            </button>
          </motion.div>
        )}

        {screen === "celebration" && (
          <motion.div
            key="celebration"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center"
          >
            <h1 className="text-4xl">Hey {selected?.first_name}!</h1>
            <p className="mt-2 text-xl">You're checked in 🎉</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// =============================
// VERCEL SERVERLESS FUNCTION
// File: /api/pco.js
// =============================

import axios from "axios";

export default async function handler(req, res) {
  const { type } = req.method === "GET" ? req.query : req.body;

  const auth = {
    username: process.env.PCO_APP_ID,
    password: process.env.PCO_SECRET,
  };

  try {
    if (type === "roster") {
      const response = await axios.get(
        "https://api.planningcenteronline.com/check-ins/v2/events/YOUR_EVENT_ID/people",
        { auth }
      );

      return res.status(200).json(
        response.data.data.map((p) => ({
          id: p.id,
          first_name: p.attributes.first_name,
          last_name: p.attributes.last_name,
        }))
      );
    }

    if (type === "checkin") {
      const { personId } = req.body;

      await axios.post(
        "https://api.planningcenteronline.com/check-ins/v2/check_ins",
        {
          data: {
            type: "CheckIn",
            relationships: {
              person: { data: { type: "Person", id: personId } },
              event_time: {
                data: { type: "EventTime", id: "YOUR_EVENT_TIME_ID" },
              },
            },
          },
        },
        { auth }
      );

      return res.status(200).json({ success: true });
    }

    return res.status(400).json({ error: "Invalid type" });
  } catch (err) {
    console.error(err.response?.data || err.message);
    return res.status(500).json({ error: "API error" });
  }
}
