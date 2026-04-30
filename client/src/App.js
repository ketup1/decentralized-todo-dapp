import React, { useEffect, useState } from "react";
import Web3 from "web3";
import TodoList from "./contracts/TodoList.json";
import "./App.css";

function App() {
  const [account, setAccount] = useState("");
  const [contract, setContract] = useState(null);
  const [task, setTask] = useState("");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("Connecting to blockchain...");

  useEffect(() => {
    loadBlockchain();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadBlockchain() {
    try {
      // Keep your current URL here
      const web3 = new Web3("http://localhost:8545");

      const listening = await web3.eth.net.isListening();
      if (!listening) throw new Error("RPC not listening");

      const accounts = await web3.eth.getAccounts();
      if (!accounts.length) throw new Error("No accounts found");
      setAccount(accounts[0]);

      const networkId = await web3.eth.net.getId();
      const deployedNetwork = TodoList.networks[networkId];
      if (!deployedNetwork) throw new Error(`Contract not deployed on network ${networkId}`);

      const instance = new web3.eth.Contract(TodoList.abi, deployedNetwork.address);
      setContract(instance);
      setStatus("Connected ✅");

      await loadTasks(instance);
    } catch (err) {
      console.error(err);
      setStatus("Backend offline (UI mode). You can still preview the design.");
    }
  }

  async function loadTasks(c) {
    if (!c) return;
    try {
      const count = await c.methods.taskCount().call();
      const temp = [];
      for (let i = 1; i <= Number(count); i++) {
        const t = await c.methods.tasks(i).call();
        temp.push(t);
      }
      setTasks(temp);
    } catch (err) {
      console.error("Load tasks error:", err);
    }
  }

  async function createTask() {
    if (!task.trim()) return;
    if (!contract) {
      // UI-only fallback
      setTasks((prev) => [
        ...prev,
        { id: Date.now(), content: task, completed: false }
      ]);
      setTask("");
      return;
    }

    try {
      setLoading(true);
      await contract.methods.createTask(task).send({ from: account });
      setTask("");
      await loadTasks(contract);
    } catch (err) {
      console.error("Transaction failed:", err);
    } finally {
      setLoading(false);
    }
  }

  async function toggleTask(id) {
    if (!contract) {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
      );
      return;
    }

    try {
      await contract.methods.toggleCompleted(id).send({ from: account });
      await loadTasks(contract);
    } catch (err) {
      console.error("Toggle failed:", err);
    }
  }

  return (
    <div className="page">
      <div className="card">
        <div className="header">
          <h1>📝 Decentralized To-Do</h1>
          <p className="sub">Blockchain Task Manager</p>
        </div>

        <div className="statusBar">
          <span className={`dot ${contract ? "ok" : "warn"}`} />
          <span>{status}</span>
        </div>

        <div className="account">
          <strong>Account:</strong> {account || "Connected"}
        </div>

        <div className="inputRow">
          <input
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="What do you need to do?"
          />
          <button onClick={createTask} disabled={loading || !task.trim()}>
            {loading ? "Adding..." : "Add"}
          </button>
        </div>

        <h3>Your Tasks</h3>
        {tasks.length === 0 ? (
          <p className="empty">No tasks yet. Add your first one 🚀</p>
        ) : (
          <ul className="taskList">
            {tasks.map((t) => (
              <li key={t.id} className="taskItem">
                <span className={t.completed ? "done" : ""}>{t.content}</span>
                <button className="smallBtn" onClick={() => toggleTask(t.id)}>
                  {t.completed ? "Undo" : "Done"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default App;