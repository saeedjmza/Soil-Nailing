using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Diagnostics;
using System.Threading;
using System.Collections.Generic;
using System.Reflection;
using System.IO.Compression;

namespace SoilNailDesignSuite
{
    public class Program
    {
        private const int PrimaryPort = 47291;
        private static TcpListener _tcpListener;
        private static int _port;
        private static volatile bool _running = true;
        private static volatile bool _seenHeartbeat = false;
        private static DateTime _lastActivity = DateTime.UtcNow;
        private static DateTime _startTime = DateTime.UtcNow;
        private static string _dataRoot;
        private static string _lastLoadError = "";
        private static readonly object _storageLock = new object();
        private static readonly Dictionary<string, byte[]> _memoryFiles = new Dictionary<string, byte[]>(StringComparer.OrdinalIgnoreCase);

        [System.Runtime.InteropServices.DllImport("user32.dll", EntryPoint = "MessageBoxW", CharSet = System.Runtime.InteropServices.CharSet.Unicode)]
        private static extern int ShowNativeBox(IntPtr hWnd, string text, string caption, uint type);

        private static void ShowError(string message, string caption)
        {
            try { ShowNativeBox(IntPtr.Zero, message, caption, 0x10); }
            catch { Console.WriteLine(caption + ": " + message); }
        }

        private static void ShowWarning(string message, string caption)
        {
            try { ShowNativeBox(IntPtr.Zero, message, caption, 0x30); }
            catch { Console.WriteLine(caption + ": " + message); }
        }

        [STAThread]
        public static int Main(string[] args)
        {
            _startTime = DateTime.UtcNow;
            _lastActivity = DateTime.UtcNow;
            _dataRoot = ResolvePortableDataRoot();

            // Single-instance check on deterministic port so localStorage origin stays constant
            if (IsExistingInstanceAlive(PrimaryPort))
            {
                LaunchBrowser("http://127.0.0.1:" + PrimaryPort + "/");
                return 0;
            }

            bool loaded = LoadEmbeddedBundle();
            if (!loaded)
            {
                string exeDir = AppDomain.CurrentDomain.BaseDirectory;
                string webRoot = LocateWebRoot(exeDir);
                if (webRoot != null && File.Exists(Path.Combine(webRoot, "index.html")))
                {
                    LoadDiskFiles(webRoot);
                    loaded = _memoryFiles.ContainsKey("index.html");
                }
            }

            if (!loaded || !_memoryFiles.ContainsKey("index.html"))
            {
                string detail = string.IsNullOrEmpty(_lastLoadError) ? "" : ("\n\nDetails: " + _lastLoadError);
                ShowError(
                    "Application assets could not be extracted from the executable.\n\nPlease ensure the offline web app executable is intact and not corrupted." + detail,
                    "Soil Nail Design Suite - Startup Error"
                );
                return 1;
            }

            try
            {
                _port = BindDeterministicPort();
                Thread serverThread = new Thread(ListenLoop);
                serverThread.IsBackground = true;
                serverThread.Start();
            }
            catch (Exception ex)
            {
                ShowError(
                    "Failed to bind local application port:\n\n" + ex.Message + "\n\nPlease ensure loopback networking (127.0.0.1) is permitted.",
                    "Soil Nail Design Suite 1.0 - Network Error"
                );
                return 1;
            }

            string appUrl = "http://127.0.0.1:" + _port + "/";
            LaunchBrowser(appUrl);

            while (_running)
            {
                Thread.Sleep(1000);
                if (_seenHeartbeat && (DateTime.UtcNow - _startTime).TotalSeconds > 35)
                {
                    if ((DateTime.UtcNow - _lastActivity).TotalSeconds > 20)
                    {
                        break;
                    }
                }
            }

            _running = false;
            try { _tcpListener.Stop(); } catch { }
            return 0;
        }

        private static string ResolvePortableDataRoot()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            string portableDir = Path.Combine(exeDir, "SoilNailData");
            try
            {
                if (!Directory.Exists(portableDir)) Directory.CreateDirectory(portableDir);
                string probe = Path.Combine(portableDir, ".write_test");
                File.WriteAllText(probe, "ok");
                File.Delete(probe);
                return portableDir;
            }
            catch
            {
                string fallback = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "SoilNailDesignSuite1.0"
                );
                try { if (!Directory.Exists(fallback)) Directory.CreateDirectory(fallback); } catch { }
                return fallback;
            }
        }

        private static bool IsExistingInstanceAlive(int port)
        {
            try
            {
                using (TcpClient client = new TcpClient())
                {
                    IAsyncResult ar = client.BeginConnect(IPAddress.Loopback, port, null, null);
                    if (!ar.AsyncWaitHandle.WaitOne(250)) return false;
                    client.EndConnect(ar);
                    client.ReceiveTimeout = 400;
                    client.SendTimeout = 400;
                    using (NetworkStream ns = client.GetStream())
                    {
                        byte[] req = Encoding.ASCII.GetBytes("GET /api/ping HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n");
                        ns.Write(req, 0, req.Length);
                        byte[] resp = new byte[256];
                        int n = ns.Read(resp, 0, resp.Length);
                        string text = Encoding.ASCII.GetString(resp, 0, Math.Max(0, n));
                        return text.Contains("200 OK") && text.EndsWith("OK");
                    }
                }
            }
            catch
            {
                return false;
            }
        }

        private static int BindDeterministicPort()
        {
            for (int p = PrimaryPort; p <= PrimaryPort + 10; p++)
            {
                try
                {
                    TcpListener listener = new TcpListener(IPAddress.Loopback, p);
                    listener.Start();
                    _tcpListener = listener;
                    return p;
                }
                catch { }
            }

            TcpListener fallback = new TcpListener(IPAddress.Loopback, 0);
            fallback.Start();
            _tcpListener = fallback;
            return ((IPEndPoint)_tcpListener.LocalEndpoint).Port;
        }

        private static bool LoadEmbeddedBundle()
        {
            try
            {
                Assembly asm = Assembly.GetExecutingAssembly();
                using (Stream resStream = asm.GetManifestResourceStream("SoilNailAssets"))
                {
                    if (resStream == null) return false;
                    using (BinaryReader reader = new BinaryReader(resStream, Encoding.UTF8))
                    {
                        byte[] magic = reader.ReadBytes(4);
                        if (Encoding.ASCII.GetString(magic) != "SNDA") return false;
                        int version = reader.ReadInt32();
                        int fileCount = reader.ReadInt32();
                        if (version != 1 || fileCount <= 0) return false;

                        for (int i = 0; i < fileCount; i++)
                        {
                            ushort pathLen = reader.ReadUInt16();
                            byte[] pathBytes = reader.ReadBytes(pathLen);
                            string relPath = Encoding.UTF8.GetString(pathBytes).Replace('\\', '/');
                            uint rawSize = reader.ReadUInt32();
                            uint compSize = reader.ReadUInt32();
                            byte[] compData = reader.ReadBytes((int)compSize);

                            byte[] rawData = new byte[rawSize];
                            using (MemoryStream ms = new MemoryStream(compData))
                            using (DeflateStream ds = new DeflateStream(ms, CompressionMode.Decompress))
                            {
                                int totalRead = 0;
                                while (totalRead < (int)rawSize)
                                {
                                    int read = ds.Read(rawData, totalRead, (int)rawSize - totalRead);
                                    if (read <= 0) break;
                                    totalRead += read;
                                }
                            }
                            _memoryFiles[relPath] = rawData;
                        }
                        return _memoryFiles.ContainsKey("index.html");
                    }
                }
            }
            catch (Exception ex)
            {
                _lastLoadError = ex.Message;
                return false;
            }
        }

        private static string LocateWebRoot(string exeDir)
        {
            string[] candidates = new string[]
            {
                Path.Combine(exeDir, "dist"),
                exeDir,
                Path.GetFullPath(Path.Combine(exeDir, "..\\dist")),
                Path.GetFullPath(Path.Combine(exeDir, "..\\resources\\dist"))
            };
            foreach (string c in candidates)
            {
                if (Directory.Exists(c) && File.Exists(Path.Combine(c, "index.html"))) return c;
            }
            return null;
        }

        private static void LoadDiskFiles(string root)
        {
            foreach (string file in Directory.GetFiles(root, "*", SearchOption.AllDirectories))
            {
                string rel = file.Substring(root.Length).TrimStart('\\', '/').Replace('\\', '/');
                _memoryFiles[rel] = File.ReadAllBytes(file);
            }
        }

        private static void ListenLoop()
        {
            while (_running)
            {
                try
                {
                    TcpClient client = _tcpListener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(HandleClient, client);
                }
                catch
                {
                    if (!_running) break;
                }
            }
        }

        private static bool IsSafeKey(string key)
        {
            if (string.IsNullOrEmpty(key) || key.Length > 64) return false;
            foreach (char c in key)
            {
                bool valid = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c == '_' || c == '-';
                if (!valid) return false;
            }
            return true;
        }

        private static string ExtractQueryParam(string query, string paramName)
        {
            if (string.IsNullOrEmpty(query)) return null;
            string trimmed = query.TrimStart('?');
            string[] pairs = trimmed.Split('&');
            foreach (string pair in pairs)
            {
                int eq = pair.IndexOf('=');
                if (eq <= 0) continue;
                string k = pair.Substring(0, eq);
                if (k.Equals(paramName, StringComparison.OrdinalIgnoreCase))
                {
                    return Uri.UnescapeDataString(pair.Substring(eq + 1));
                }
            }
            return null;
        }

        private static void WriteHttpResponse(NetworkStream stream, string status, string contentType, byte[] body)
        {
            string header = string.Format(
                "HTTP/1.1 {0}\r\nContent-Type: {1}\r\nContent-Length: {2}\r\nCache-Control: no-cache\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n",
                status, contentType, body.Length
            );
            byte[] hBytes = Encoding.ASCII.GetBytes(header);
            stream.Write(hBytes, 0, hBytes.Length);
            if (body.Length > 0) stream.Write(body, 0, body.Length);
        }

        private static void HandleClient(object state)
        {
            TcpClient client = (TcpClient)state;
            client.NoDelay = true;
            try
            {
                using (NetworkStream stream = client.GetStream())
                {
                    byte[] buffer = new byte[16384];
                    MemoryStream headerMem = new MemoryStream();
                    int headerEndIndex = -1;

                    while (headerMem.Length < 65536)
                    {
                        int bytesRead = stream.Read(buffer, 0, buffer.Length);
                        if (bytesRead <= 0) break;
                        headerMem.Write(buffer, 0, bytesRead);
                        byte[] current = headerMem.ToArray();
                        string probe = Encoding.ASCII.GetString(current);
                        headerEndIndex = probe.IndexOf("\r\n\r\n", StringComparison.Ordinal);
                        if (headerEndIndex >= 0) break;
                    }

                    if (headerEndIndex < 0) return;

                    byte[] allReceived = headerMem.ToArray();
                    string headerText = Encoding.ASCII.GetString(allReceived, 0, headerEndIndex);
                    string[] lines = headerText.Split(new string[] { "\r\n" }, StringSplitOptions.None);
                    if (lines.Length == 0) return;

                    string[] parts = lines[0].Split(' ');
                    if (parts.Length < 2) return;

                    string method = parts[0].ToUpperInvariant();
                    string rawUrl = parts[1];
                    _lastActivity = DateTime.UtcNow;

                    int contentLength = 0;
                    for (int i = 1; i < lines.Length; i++)
                    {
                        if (lines[i].StartsWith("Content-Length:", StringComparison.OrdinalIgnoreCase))
                        {
                            int.TryParse(lines[i].Substring(15).Trim(), out contentLength);
                        }
                    }

                    int bodyOffset = headerEndIndex + 4;
                    byte[] bodyBytes = new byte[Math.Max(0, contentLength)];
                    if (contentLength > 0 && contentLength <= 16 * 1024 * 1024)
                    {
                        int alreadyInBuf = Math.Min(contentLength, allReceived.Length - bodyOffset);
                        if (alreadyInBuf > 0) Array.Copy(allReceived, bodyOffset, bodyBytes, 0, alreadyInBuf);
                        int totalRead = alreadyInBuf;
                        while (totalRead < contentLength)
                        {
                            int n = stream.Read(bodyBytes, totalRead, contentLength - totalRead);
                            if (n <= 0) break;
                            totalRead += n;
                        }
                    }

                    string query = string.Empty;
                    int qIdx = rawUrl.IndexOf('?');
                    if (qIdx >= 0)
                    {
                        query = rawUrl.Substring(qIdx);
                        rawUrl = rawUrl.Substring(0, qIdx);
                    }
                    string cleanPath = rawUrl.TrimStart('/');
                    if (string.IsNullOrEmpty(cleanPath)) cleanPath = "index.html";

                    if (cleanPath.Equals("api/ping", StringComparison.OrdinalIgnoreCase))
                    {
                        _seenHeartbeat = true;
                        WriteHttpResponse(stream, "200 OK", "text/plain", Encoding.ASCII.GetBytes("OK"));
                        return;
                    }

                    if (cleanPath.Equals("api/shutdown", StringComparison.OrdinalIgnoreCase))
                    {
                        WriteHttpResponse(stream, "200 OK", "text/plain", Encoding.ASCII.GetBytes("OK"));
                        new Thread(() => { Thread.Sleep(800); _running = false; }).Start();
                        return;
                    }

                    if (cleanPath.Equals("api/storage", StringComparison.OrdinalIgnoreCase))
                    {
                        string key = ExtractQueryParam(query, "key");
                        if (!IsSafeKey(key))
                        {
                            WriteHttpResponse(stream, "400 Bad Request", "text/plain", Encoding.ASCII.GetBytes("Invalid key"));
                            return;
                        }
                        string storeFile = Path.Combine(_dataRoot, key + ".json");
                        if (method == "GET")
                        {
                            byte[] stored = null;
                            lock (_storageLock)
                            {
                                if (File.Exists(storeFile)) stored = File.ReadAllBytes(storeFile);
                            }
                            if (stored != null)
                            {
                                WriteHttpResponse(stream, "200 OK", "application/json; charset=utf-8", stored);
                            }
                            else
                            {
                                WriteHttpResponse(stream, "404 Not Found", "application/json; charset=utf-8", Encoding.UTF8.GetBytes("null"));
                            }
                            return;
                        }
                        if (method == "POST")
                        {
                            lock (_storageLock)
                            {
                                if (!Directory.Exists(_dataRoot)) Directory.CreateDirectory(_dataRoot);
                                File.WriteAllBytes(storeFile, bodyBytes);
                            }
                            WriteHttpResponse(stream, "200 OK", "application/json; charset=utf-8", Encoding.ASCII.GetBytes("{\"ok\":true}"));
                            return;
                        }
                        WriteHttpResponse(stream, "405 Method Not Allowed", "text/plain", Encoding.ASCII.GetBytes("Method Not Allowed"));
                        return;
                    }

                    byte[] data = null;
                    if (!_memoryFiles.TryGetValue(cleanPath, out data))
                    {
                        string alt = cleanPath.Replace('/', '\\');
                        if (!_memoryFiles.TryGetValue(alt, out data))
                        {
                            if (!Path.HasExtension(cleanPath))
                            {
                                _memoryFiles.TryGetValue("index.html", out data);
                            }
                        }
                    }

                    if (data != null)
                    {
                        string mime = GetMimeType(cleanPath);
                        WriteHttpResponse(stream, "200 OK", mime, data);
                    }
                    else
                    {
                        WriteHttpResponse(stream, "404 Not Found", "text/plain", Encoding.ASCII.GetBytes("Not Found"));
                    }
                }
            }
            catch { }
            finally
            {
                try { client.Close(); } catch { }
            }
        }

        private static void LaunchBrowser(string url)
        {
            string profileDir = Path.Combine(_dataRoot, "Profile");
            try { if (!Directory.Exists(profileDir)) Directory.CreateDirectory(profileDir); } catch { }

            string[] edgePaths = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft\\Edge\\Application\\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft\\Edge\\Application\\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Microsoft\\Edge\\Application\\msedge.exe")
            };
            foreach (string edge in edgePaths)
            {
                if (File.Exists(edge))
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo();
                        psi.FileName = edge;
                        psi.Arguments = string.Format(
                            "--app=\"{0}\" --new-window --window-size=1360,880 --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check --disable-extensions",
                            url, profileDir
                        );
                        psi.UseShellExecute = false;
                        Process.Start(psi);
                        return;
                    }
                    catch { }
                }
            }

            string[] chromePaths = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google\\Chrome\\Application\\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google\\Chrome\\Application\\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Google\\Chrome\\Application\\chrome.exe")
            };
            foreach (string chrome in chromePaths)
            {
                if (File.Exists(chrome))
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo();
                        psi.FileName = chrome;
                        psi.Arguments = string.Format(
                            "--app=\"{0}\" --new-window --window-size=1360,880 --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check --disable-extensions",
                            url, profileDir
                        );
                        psi.UseShellExecute = false;
                        Process.Start(psi);
                        return;
                    }
                    catch { }
                }
            }

            try
            {
                Process.Start(url);
            }
            catch (Exception ex)
            {
                ShowWarning(
                    "Could not launch standalone app window automatically.\n\nPlease open your browser and navigate to:\n" + url + "\n\nError: " + ex.Message,
                    "Soil Nail Design Suite 1.0 - Browser Error"
                );
            }
        }

        private static string GetMimeType(string path)
        {
            string ext = Path.GetExtension(path).ToLowerInvariant();
            switch (ext)
            {
                case ".html": return "text/html; charset=utf-8";
                case ".js":
                case ".mjs": return "application/javascript; charset=utf-8";
                case ".css": return "text/css; charset=utf-8";
                case ".json": return "application/json; charset=utf-8";
                case ".webmanifest": return "application/manifest+json; charset=utf-8";
                case ".svg": return "image/svg+xml";
                case ".png": return "image/png";
                case ".jpg":
                case ".jpeg": return "image/jpeg";
                case ".ico": return "image/x-icon";
                case ".woff": return "font/woff";
                case ".woff2": return "font/woff2";
                case ".ttf": return "font/ttf";
                case ".wasm": return "application/wasm";
                case ".webp": return "image/webp";
                default: return "application/octet-stream";
            }
        }
    }
}
