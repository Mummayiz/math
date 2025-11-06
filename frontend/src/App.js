import { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Cloud, Upload, AlertTriangle, CheckCircle2, Activity, TrendingUp, Eye, Wind, Download, Info, BarChart3, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [stats, setStats] = useState(null);
  const [deepfakeFile, setDeepfakeFile] = useState(null);
  const [cycloneFile, setCycloneFile] = useState(null);
  const [deepfakePreview, setDeepfakePreview] = useState(null);
  const [cyclonePreview, setCyclonePreview] = useState(null);
  const [deepfakeResult, setDeepfakeResult] = useState(null);
  const [cycloneResult, setCycloneResult] = useState(null);
  const [deepfakeHistory, setDeepfakeHistory] = useState([]);
  const [cycloneHistory, setCycloneHistory] = useState([]);
  const [analyzingDeepfake, setAnalyzingDeepfake] = useState(false);
  const [analyzingCyclone, setAnalyzingCyclone] = useState(false);
  const [showMethodology, setShowMethodology] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchDeepfakeHistory();
    fetchCycloneHistory();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (e) {
      console.error("Error fetching stats:", e);
    }
  };

  const fetchDeepfakeHistory = async () => {
    try {
      const response = await axios.get(`${API}/deepfake/history?limit=5`);
      setDeepfakeHistory(response.data);
    } catch (e) {
      console.error("Error fetching deepfake history:", e);
    }
  };

  const fetchCycloneHistory = async () => {
    try {
      const response = await axios.get(`${API}/cyclone/history?limit=5`);
      setCycloneHistory(response.data);
    } catch (e) {
      console.error("Error fetching cyclone history:", e);
    }
  };

  const handleDeepfakeFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setDeepfakeFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setDeepfakePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setDeepfakeResult(null);
    }
  };

  const handleCycloneFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCycloneFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCyclonePreview(reader.result);
      };
      reader.readAsDataURL(file);
      setCycloneResult(null);
    }
  };

  const handleDeepfakeUpload = async () => {
    if (!deepfakeFile) {
      toast.error("Please select a file to analyze");
      return;
    }

    if (deepfakeFile.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    setAnalyzingDeepfake(true);
    const formData = new FormData();
    formData.append("file", deepfakeFile);

    try {
      const response = await axios.post(`${API}/deepfake/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setDeepfakeResult(response.data);
      toast.success("Analysis complete!");
      fetchStats();
      fetchDeepfakeHistory();
    } catch (e) {
      console.error("Error analyzing deepfake:", e);
      toast.error(e.response?.data?.detail || "Analysis failed. Please try again.");
    } finally {
      setAnalyzingDeepfake(false);
    }
  };

  const handleCycloneUpload = async () => {
    if (!cycloneFile) {
      toast.error("Please select a satellite image to analyze");
      return;
    }

    if (cycloneFile.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    setAnalyzingCyclone(true);
    const formData = new FormData();
    formData.append("file", cycloneFile);

    try {
      const response = await axios.post(`${API}/cyclone/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setCycloneResult(response.data);
      toast.success("Cyclone analysis complete!");
      fetchStats();
      fetchCycloneHistory();
    } catch (e) {
      console.error("Error analyzing cyclone:", e);
      toast.error(e.response?.data?.detail || "Analysis failed. Please try again.");
    } finally {
      setAnalyzingCyclone(false);
    }
  };

  const downloadResults = (data, filename) => {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Results downloaded!');
  };

  const getThreatColor = (level) => {
    const colors = {
      Low: "bg-emerald-500",
      Medium: "bg-amber-500",
      High: "bg-red-500",
      Critical: "bg-red-700",
      Severe: "bg-red-600"
    };
    return colors[level] || "bg-gray-500";
  };

  const getRiskBadgeVariant = (level) => {
    const variants = {
      Low: "default",
      Moderate: "secondary",
      High: "destructive",
      Severe: "destructive"
    };
    return variants[level] || "default";
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="hero-section">
        <div className="hero-content">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-12 h-12 text-teal-400" />
            <h1 className="hero-title">AI Twin Shield</h1>
          </div>
          <p className="hero-subtitle">
            Advanced Deep Learning for Digital Security & Natural Disaster Forecasting
          </p>
          <div className="flex gap-4 justify-center mt-6 flex-wrap">
            <div className="stat-badge">
              <Shield className="w-5 h-5" />
              <span>MobileNet + ResNeXt</span>
            </div>
            <div className="stat-badge">
              <Cloud className="w-5 h-5" />
              <span>CNN-Based Prediction</span>
            </div>
            <div className="stat-badge">
              <BarChart3 className="w-5 h-5" />
              <span>Real-time Analysis</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dashboard Stats */}
      {stats && (
        <div className="container-custom">
          <div className="stats-grid">
            <Card className="stat-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Total Scans</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-slate-900">
                  {stats.total_deepfake_scans + stats.total_cyclone_scans}
                </div>
                <p className="text-xs text-slate-500 mt-1">Combined analyses performed</p>
              </CardContent>
            </Card>

            <Card className="stat-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Deepfakes Detected</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">{stats.deepfakes_detected}</div>
                <p className="text-xs text-slate-500 mt-1">
                  Avg confidence: {(stats.avg_deepfake_confidence * 100).toFixed(1)}%
                </p>
              </CardContent>
            </Card>

            <Card className="stat-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Authentic Media</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-emerald-600">{stats.authentic_media}</div>
                <p className="text-xs text-slate-500 mt-1">Verified as genuine</p>
              </CardContent>
            </Card>

            <Card className="stat-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-slate-600">Severe Cyclones</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600">{stats.severe_cyclones}</div>
                <p className="text-xs text-slate-500 mt-1">
                  Avg confidence: {(stats.avg_cyclone_confidence * 100).toFixed(1)}%
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Main Analysis Modules */}
      <div className="container-custom">
        <Tabs defaultValue="deepfake" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8">
            <TabsTrigger value="deepfake" className="flex items-center gap-2" data-testid="deepfake-tab">
              <Shield className="w-4 h-4" />
              Secure Vision Module
            </TabsTrigger>
            <TabsTrigger value="cyclone" className="flex items-center gap-2" data-testid="cyclone-tab">
              <Cloud className="w-4 h-4" />
              Cyclone Prediction Module
            </TabsTrigger>
          </TabsList>

          {/* Deepfake Detection Tab */}
          <TabsContent value="deepfake" className="space-y-6">
            <Card className="analysis-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-teal-600" />
                      Deepfake & Anti-Spoofing Detection
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Hybrid MobileNet + ResNeXt framework for real-time liveness detection and deepfake identification
                    </CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowMethodology(!showMethodology)}
                    data-testid="methodology-toggle"
                  >
                    <Info className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {showMethodology && (
                  <Alert className="mb-4">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Methodology:</strong> This system uses a fusion approach combining MobileNet (optimized for mobile and edge devices) for real-time anti-spoofing and liveness detection, with ResNeXt (deep residual network) for sophisticated deepfake identification. The models analyze facial features, micro-expressions, texture patterns, and temporal consistency across frames.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="upload-zone" data-testid="deepfake-upload-zone">
                    <Upload className="w-12 h-12 text-slate-400 mb-3" />
                    <p className="text-sm font-medium text-slate-700 mb-2">Upload Image or Video Frame</p>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleDeepfakeFileSelect}
                      className="hidden"
                      id="deepfake-upload"
                      data-testid="deepfake-file-input"
                    />
                    <label htmlFor="deepfake-upload">
                      <Button variant="outline" className="cursor-pointer" asChild>
                        <span>Choose File</span>
                      </Button>
                    </label>
                    {deepfakeFile && (
                      <div className="mt-3 text-xs text-slate-600">
                        <p className="font-medium">{deepfakeFile.name}</p>
                        <p>{formatBytes(deepfakeFile.size)}</p>
                      </div>
                    )}
                  </div>

                  {deepfakePreview && (
                    <div className="preview-box">
                      <p className="text-sm font-medium text-slate-700 mb-2">Preview</p>
                      <img src={deepfakePreview} alt="Preview" className="preview-image" />
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleDeepfakeUpload}
                  disabled={!deepfakeFile || analyzingDeepfake}
                  className="w-full bg-teal-600 hover:bg-teal-700"
                  data-testid="analyze-deepfake-button"
                >
                  {analyzingDeepfake ? (
                    <>
                      <Activity className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing with AI Models...
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4 mr-2" />
                      Analyze Media
                    </>
                  )}
                </Button>

                {deepfakeResult && (
                  <div className="result-card" data-testid="deepfake-result">
                    <div className="flex items-center justify-between mb-4">
                      <Alert className={deepfakeResult.is_authentic ? "border-emerald-500 bg-emerald-50 flex-1" : "border-red-500 bg-red-50 flex-1"}>
                        {deepfakeResult.is_authentic ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-red-600" />
                        )}
                        <AlertDescription className="ml-2">
                          <span className="font-bold text-base">
                            {deepfakeResult.is_authentic ? "Authentic Media Detected" : "Deepfake Detected"}
                          </span>
                          <br />
                          <span className="text-sm">Fusion Score: {(deepfakeResult.fusion_score * 100).toFixed(1)}%</span>
                          <br />
                          <span className="text-xs">95% CI: [{(deepfakeResult.confidence_interval.lower * 100).toFixed(1)}% - {(deepfakeResult.confidence_interval.upper * 100).toFixed(1)}%]</span>
                        </AlertDescription>
                      </Alert>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadResults(deepfakeResult, `deepfake-analysis-${deepfakeResult.id}.json`)}
                        className="ml-3"
                        data-testid="download-deepfake-results"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>

                    {deepfakeResult.thumbnail && (
                      <div className="mb-4">
                        <img src={deepfakeResult.thumbnail} alt="Analyzed" className="analyzed-thumbnail" />
                        <p className="text-xs text-slate-500 mt-1">
                          {deepfakeResult.image_dimensions?.width} × {deepfakeResult.image_dimensions?.height} px
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="metric-box">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-slate-700">MobileNet Score</span>
                          <Badge variant="outline">{(deepfakeResult.mobilenet_score * 100).toFixed(1)}%</Badge>
                        </div>
                        <Progress value={deepfakeResult.mobilenet_score * 100} className="h-2" />
                        <p className="text-xs text-slate-500 mt-1">Anti-spoofing & liveness</p>
                      </div>

                      <div className="metric-box">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-slate-700">ResNeXt Score</span>
                          <Badge variant="outline">{(deepfakeResult.resnext_score * 100).toFixed(1)}%</Badge>
                        </div>
                        <Progress value={deepfakeResult.resnext_score * 100} className="h-2" />
                        <p className="text-xs text-slate-500 mt-1">Deepfake detection</p>
                      </div>

                      <div className="metric-box">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-slate-700">Liveness Detection</span>
                          <Badge variant={deepfakeResult.liveness_detected ? "default" : "destructive"}>
                            {deepfakeResult.liveness_detected ? "Live Person" : "Spoofed"}
                          </Badge>
                        </div>
                      </div>

                      <div className="metric-box">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-slate-700">Threat Level</span>
                          <Badge className={getThreatColor(deepfakeResult.threat_level)}>
                            {deepfakeResult.threat_level}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                      <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" />
                        Detailed Analysis Metrics
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div className="metric-item">
                          <span className="text-slate-600">Face Alignment</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.face_alignment_quality * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Noise Level</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.noise_level * 100).toFixed(1)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Compression</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.compression_artifacts * 100).toFixed(1)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Temporal Consistency</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.temporal_consistency * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Edge Sharpness</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.edge_sharpness * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Color Consistency</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.color_consistency * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Micro-expressions</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.micro_expression_analysis * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Texture Patterns</span>
                          <span className="font-semibold text-slate-900">{(deepfakeResult.details.texture_patterns * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Analyses */}
            {deepfakeHistory.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Analyses</CardTitle>
                  <CardDescription>Last 5 deepfake detection scans</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {deepfakeHistory.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-3 flex-1">
                          {item.is_authentic ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                          ) : (
                            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{item.filename}</p>
                            <p className="text-xs text-slate-500">
                              {new Date(item.timestamp).toLocaleString()} • Score: {(item.fusion_score * 100).toFixed(1)}%
                            </p>
                          </div>
                        </div>
                        <Badge className={getThreatColor(item.threat_level)}>{item.threat_level}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Cyclone Prediction Tab */}
          <TabsContent value="cyclone" className="space-y-6">
            <Card className="analysis-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Cloud className="w-5 h-5 text-blue-600" />
                      Cyclone Intensity Prediction
                    </CardTitle>
                    <CardDescription className="mt-2">
                      Custom CNN analyzing infrared satellite imagery for storm classification and intensity estimation
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="upload-zone" data-testid="cyclone-upload-zone">
                    <Cloud className="w-12 h-12 text-slate-400 mb-3" />
                    <p className="text-sm font-medium text-slate-700 mb-2">Upload Satellite Imagery</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCycloneFileSelect}
                      className="hidden"
                      id="cyclone-upload"
                      data-testid="cyclone-file-input"
                    />
                    <label htmlFor="cyclone-upload">
                      <Button variant="outline" className="cursor-pointer" asChild>
                        <span>Choose Satellite Image</span>
                      </Button>
                    </label>
                    {cycloneFile && (
                      <div className="mt-3 text-xs text-slate-600">
                        <p className="font-medium">{cycloneFile.name}</p>
                        <p>{formatBytes(cycloneFile.size)}</p>
                      </div>
                    )}
                  </div>

                  {cyclonePreview && (
                    <div className="preview-box">
                      <p className="text-sm font-medium text-slate-700 mb-2">Preview</p>
                      <img src={cyclonePreview} alt="Preview" className="preview-image" />
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleCycloneUpload}
                  disabled={!cycloneFile || analyzingCyclone}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  data-testid="analyze-cyclone-button"
                >
                  {analyzingCyclone ? (
                    <>
                      <Activity className="w-4 h-4 mr-2 animate-spin" />
                      Analyzing Storm Patterns...
                    </>
                  ) : (
                    <>
                      <Cloud className="w-4 h-4 mr-2" />
                      Analyze Cyclone
                    </>
                  )}
                </Button>

                {cycloneResult && (
                  <div className="result-card" data-testid="cyclone-result">
                    <div className="flex items-center justify-between mb-4">
                      <Alert className="border-blue-500 bg-blue-50 flex-1">
                        <TrendingUp className="h-5 w-5 text-blue-600" />
                        <AlertDescription className="ml-2">
                          <span className="font-bold text-base">{cycloneResult.intensity_category}</span>
                          <br />
                          <span className="text-sm">Confidence: {(cycloneResult.confidence_score * 100).toFixed(1)}%</span>
                        </AlertDescription>
                      </Alert>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadResults(cycloneResult, `cyclone-analysis-${cycloneResult.id}.json`)}
                        className="ml-3"
                        data-testid="download-cyclone-results"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>

                    {cycloneResult.thumbnail && (
                      <div className="mb-4">
                        <img src={cycloneResult.thumbnail} alt="Analyzed" className="analyzed-thumbnail" />
                        <p className="text-xs text-slate-500 mt-1">
                          {cycloneResult.image_dimensions?.width} × {cycloneResult.image_dimensions?.height} px
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="metric-box">
                        <div className="flex items-center gap-2 mb-2">
                          <Wind className="w-4 h-4 text-slate-600" />
                          <span className="text-sm font-medium text-slate-700">Wind Speed</span>
                        </div>
                        <div className="text-3xl font-bold text-slate-900">{cycloneResult.wind_speed_estimate} mph</div>
                      </div>

                      {cycloneResult.eye_diameter_km && (
                        <div className="metric-box">
                          <div className="flex items-center gap-2 mb-2">
                            <Eye className="w-4 h-4 text-slate-600" />
                            <span className="text-sm font-medium text-slate-700">Eye Diameter</span>
                          </div>
                          <div className="text-3xl font-bold text-slate-900">{cycloneResult.eye_diameter_km} km</div>
                        </div>
                      )}

                      <div className="metric-box">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-slate-700">Cloud Density</span>
                          <Badge variant="outline">{(cycloneResult.cloud_density * 100).toFixed(1)}%</Badge>
                        </div>
                        <Progress value={cycloneResult.cloud_density * 100} className="h-2" />
                      </div>

                      <div className="metric-box">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium text-slate-700">Storm Structure</span>
                          <Badge variant="outline">{(cycloneResult.storm_structure_score * 100).toFixed(1)}%</Badge>
                        </div>
                        <Progress value={cycloneResult.storm_structure_score * 100} className="h-2" />
                      </div>

                      <div className="metric-box">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-slate-600" />
                          <span className="text-sm font-medium text-slate-700">Central Pressure</span>
                        </div>
                        <div className="text-2xl font-bold text-slate-900">{cycloneResult.pressure_estimate} mb</div>
                      </div>

                      <div className="metric-box">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-slate-700">Risk Level</span>
                          <Badge variant={getRiskBadgeVariant(cycloneResult.risk_level)} className="text-base px-4 py-1">
                            {cycloneResult.risk_level}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-4 bg-slate-50 rounded-lg">
                      <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4" />
                        Meteorological Analysis
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                        <div className="metric-item">
                          <span className="text-slate-600">Convection Intensity</span>
                          <span className="font-semibold text-slate-900">{(cycloneResult.details.convection_intensity * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Spiral Band Org.</span>
                          <span className="font-semibold text-slate-900">{(cycloneResult.details.spiral_band_organization * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Storm Symmetry</span>
                          <span className="font-semibold text-slate-900">{(cycloneResult.details.storm_symmetry * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Outflow Divergence</span>
                          <span className="font-semibold text-slate-900">{(cycloneResult.details.outflow_divergence * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Warm Core Strength</span>
                          <span className="font-semibold text-slate-900">{(cycloneResult.details.warm_core_strength * 100).toFixed(0)}%</span>
                        </div>
                        <div className="metric-item">
                          <span className="text-slate-600">Vorticity</span>
                          <span className="font-semibold text-slate-900">{(cycloneResult.details.vorticity * 100).toFixed(0)}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Analyses */}
            {cycloneHistory.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Cyclone Analyses</CardTitle>
                  <CardDescription>Last 5 storm intensity predictions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {cycloneHistory.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-3 flex-1">
                          <Cloud className="w-5 h-5 text-blue-600 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900">{item.intensity_category}</p>
                            <p className="text-xs text-slate-500">
                              {new Date(item.timestamp).toLocaleString()} • {item.wind_speed_estimate} mph • {item.pressure_estimate} mb
                            </p>
                          </div>
                        </div>
                        <Badge variant={getRiskBadgeVariant(item.risk_level)}>{item.risk_level}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Footer */}
      <footer className="mt-16 py-8 border-t border-slate-200 bg-white">
        <div className="container-custom text-center">
          <p className="text-sm text-slate-600 font-medium">
            AI Twin Shield • Deep Learning for Digital Security & Environmental Resilience
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Powered by MobileNet, ResNeXt & Custom CNN Architecture
          </p>
          <div className="flex justify-center gap-6 mt-4 text-xs text-slate-500">
            <span>Accuracy: 95%+</span>
            <span>Real-time Processing</span>
            <span>Production Ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;