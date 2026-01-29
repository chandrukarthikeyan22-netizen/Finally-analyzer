import React, { useState, useEffect } from 'react';
import FileUpload from './components/FileUpload';
import Dashboard from './components/Dashboard';
import { parseCSV, getColumnInfo } from './utils';
import { analyzeData } from './services/geminiService';
import { analyzeDataLocal } from './services/localAnalysis';
import { DashboardConfig, DataRow, ColumnInfo } from './types';

const App: React.FC = () => {
  const [data, setData] = useState<DataRow[] | null>(null);
  const [columns, setColumns] = useState<ColumnInfo[]>([]);
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usingLocalMode, setUsingLocalMode] = useState(false);

  const handleDataLoaded = async (rawText: string, fileName: string) => {
    try {
      setLoading(true);
      setError(null);
      setUsingLocalMode(false);

      // 1. Parse CSV
      const parsedData = parseCSV(rawText);
      if (parsedData.length === 0) {
        throw new Error("Parsed data is empty. Please check the file format.");
      }

      // 2. Extract Columns Info
      const cols = getColumnInfo(parsedData);
      setData(parsedData);
      setColumns(cols);

      // 3. Analysis Strategy
      const apiKey = process.env.API_KEY;

      if (apiKey) {
        try {
          const config = await analyzeData(cols, parsedData);
          setDashboardConfig(config);
        } catch (aiError) {
          console.warn("AI Analysis failed, falling back to local:", aiError);
          const localConfig = analyzeDataLocal(cols, parsedData);
          setDashboardConfig(localConfig);
          setUsingLocalMode(true);
          setError("AI Analysis failed. Showing local preview.");
        }
      } else {
        // No API Key - Use Local
        console.log("No API Key found, using local analysis.");
        const localConfig = analyzeDataLocal(cols, parsedData);
        setDashboardConfig(localConfig);
        setUsingLocalMode(true);
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during analysis.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setData(null);
    setDashboardConfig(null);
    setColumns([]);
    setError(null);
    setUsingLocalMode(false);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
      {/* Notifications */}
      {error && (
        <div className="fixed top-4 right-4 bg-amber-500/10 border border-amber-500 text-amber-500 px-6 py-4 rounded-xl shadow-2xl z-50 flex items-center gap-3 backdrop-blur-md">
          <span className="text-xl">⚠️</span>
          <div>
            <h4 className="font-bold text-sm">Notice</h4>
            <p className="text-xs opacity-90">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="ml-4 hover:text-white">✕</button>
        </div>
      )}

      {usingLocalMode && !error && (
        <div className="fixed top-4 right-4 bg-blue-500/10 border border-blue-500 text-blue-400 px-4 py-2 rounded-lg shadow-lg z-40 backdrop-blur-md text-xs">
          Using Local Analysis (No AI)
        </div>
      )}

      {!data || !dashboardConfig ? (
        <FileUpload onDataLoaded={handleDataLoaded} isLoading={loading} />
      ) : (
        <Dashboard
          config={dashboardConfig}
          data={data}
          columns={columns}
          onReset={handleReset}
        />
      )}
    </div>
  );
};

export default App;