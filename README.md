# Market Data Analysis with AI-powered Chat

A simple backend and chat UI that loads Marketo lead activity from a JSON file (path set via env), analyzes it with **AWS Bedrock**, and lets you ask questions in real time.

## Features

- **Load data**: Reads a `.json` file from the path in `DATA_FILE_PATH`
- **AWS Bedrock**: Sends context + your question to Bedrock for analysis
- **Chat UI**: HTML/CSS/JS frontend to ask questions and see answers

## Prerequisites

- Node.js 18+
- AWS account with Bedrock access (e.g. Claude on Bedrock)
- AWS credentials configured (e.g. `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, or default profile)

## Setup

1. **Clone or copy the project** and install dependencies:

   ```bash
   cd market-data-chat
   npm install
   ```

2. **Create a `.env` file** (copy from `.env.example`):

   ```env
   DATA_FILE_PATH=./data/leads.json
   AWS_REGION=us-east-1
   PORT=3000
   ```

   - Set `DATA_FILE_PATH` to your Marketo lead activity JSON file (absolute or relative to the project root).  
     Example: `DATA_FILE_PATH=C:\Users\...\Downloads\58236.json`
   - Set `AWS_REGION` to the region where Bedrock is available.

3. **Build and run**:

   ```bash
   npm run build
   npm start
   ```

   Or for development with auto-reload:

   ```bash
   npm run dev
   ```

4. Open **http://localhost:3000** in a browser. The status line shows whether the data file loaded. Type a question and click **Send** to get an AI answer based on your data.

## Environment Variables

| Variable            | Required | Description |
|---------------------|----------|-------------|
| `DATA_FILE_PATH`    | Yes      | Path to the Marketo lead activity JSON file |
| `AWS_REGION`        | No       | AWS region for Bedrock (default: `us-east-1`) |
| `BEDROCK_MODEL_ID`  | No       | Model id (default: `anthropic.claude-3-haiku-20240307-v1:0`) |
| `PORT`              | No       | Server port (default: `3000`) |

## API

- **GET /api/health** – Checks that the data file loads; returns activity count and unique leads.
- **POST /api/chat** – Body: `{ "question": "Your question here" }`. Returns `{ "answer": "..." }`.

## Data Format

The JSON file should be an **array of lead activity objects**, e.g.:

```json
[
  {
    "activityName": "Visit Webpage",
    "leadId": 58236,
    "activityDate": "2025-07-29T21:36:38Z",
    "primaryAttributeValue": "https://...",
    "attributes": []
  }
]
```

Standard Marketo lead activity export format is supported.

## Technologies

- **Backend**: Node.js, TypeScript, Express, AWS Bedrock Runtime
- **Frontend**: HTML, CSS, JavaScript
- **Config**: `dotenv` for environment variables
