# Devwrite ✍️🤖

**Devwrite** is a local, agentic writing assistant that mimics a human editorial team. Instead of generating generic AI content in one shot, it uses a multi-agent loop to **Plan**, **Execute**, and **Critique** every piece of content before you see the final result.

Powering this is **Ollama** (running locally), **Node.js**, and a **React** frontend.


## 🚀 How It Works

Devwrite doesn't just "complete text". It decomposes your request into a workflow:

1.  **🧠 Planner Agent**: Analyzes your request (e.g., "Write a blog post about React Server Components") and breaks it down into a structured list of sections.
2.  **✍️ Executor Agent**: Takes one section at a time and drafts the content, focusing purely on writing.
3.  **🧐 Critic Agent**: Reviews the draft against quality standards. It assigns a score (1-10).
    *   **Score < 8**: The Critic provides specific feedback, and the Executor **rewrites** the section.
    *   **Score ≥ 8**: The section is approved.
4.  **🏁 Orchestrator**: Manages this loop and streams the live progress to the UI.

## 🛠️ Prerequisites

*   **Node.js**: v18 or higher.
*   **Ollama**: Installed and running.
*   **Model**: You need `gemma3:12b` pulled (or you can edit `agents.js` to use another model).

```bash
ollama pull gemma3:12b
```

## 📦 Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/yourusername/devwrite.git
    cd devwrite
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

## ▶️ Running the App

You need to run both the backend (API) and the frontend (UI). You can do this with a single command:

```bash
npm run start
```

*   **Frontend**: Opens at `http://localhost:5173`
*   **Backend**: Runs at `http://localhost:3000`

## 💡 Usage Guide

1.  **Open the App**: Go to `http://localhost:5173`.
2.  **Enter a Prompt**: Type something like:
    *   *"Write a landing page for a new CLI tool called 'Turbogit'"*
    *   *"Explain the difference between TCP and UDP"*
    *   *"Create a README for a python web scraper"*
3.  **Watch the Magic**:
    *   You will see the **Planner** create a list of sections.
    *   The **Executor** will start writing.
    *   If quality is low, you'll see the **Critic** intervene with feedback like *"Tone is too generic, make it punchier."*
    *   The **Executor** will rewrite it live.
4.  **Get Final Output**: Once all sections are approved, the full Markdown document appears at the bottom.

## 🔧 Troubleshooting

**"Expected a completed response"**
*   This usually means Ollama timed out or returned an empty response.
*   Devwrite has built-in retry logic (3 attempts), but if your system is under heavy load, it might still fail.
*   Check your Ollama terminal logs to ensure the model is loaded.

**"Ollama connection refused"**
*   Make sure Ollama is actually running (`ollama serve`).

## 🏗️ Architecture

*   **Backend**: Node.js + Express (handles agent logic and orchestration).
*   **AI Glue**: `ollama` npm package.
*   **Frontend**: React + Vite (displays real-time SSE stream).
*   **Communication**: Server-Sent Events (SSE) for streaming agent thought processes.