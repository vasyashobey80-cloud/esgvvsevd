import React, { useRef, useState, useCallback, useEffect } from "react";
import { StyleSheet, View, ActivityIndicator } from "react-native";
import { WebView } from "react-native-webview";
import * as FileSystem from "expo-file-system/legacy";
import { ThemedText } from "./ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors } from "@/constants/theme";

interface PdfViewerProps {
  uri: string;
  initialPage?: number;
  onLoad?: (totalPages: number) => void;
  onError?: (error: string) => void;
  onPageChange?: (page: number, totalPages: number) => void;
  onTap?: (x: number, y: number) => void;
}

export function PdfViewer({ uri, initialPage = 0, onLoad, onError, onPageChange, onTap }: PdfViewerProps) {
  const { theme } = useTheme();
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [base64Data, setBase64Data] = useState<string | null>(null);
  
  useEffect(() => {
    const loadFile = async () => {
      try {
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists) {
          setError(`Missing PDF "${uri}".`);
          setLoading(false);
          return;
        }
        const content = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
        setBase64Data(content);
      } catch (err: any) {
        setError(`Failed to read PDF: ${err.message || err}`);
        setLoading(false);
      }
    };
    loadFile();
  }, [uri]);

  const handleMessage = useCallback(
    (event: { nativeEvent: { data: string } }) => {
      try {
        const message = JSON.parse(event.nativeEvent.data);
        if (message.type === "loaded") {
          setLoading(false);
          onLoad?.(message.totalPages);
        } else if (message.type === "error") {
          setLoading(false);
          setError(message.message);
          onError?.(message.message);
        } else if (message.type === "pagechange") {
          onPageChange?.(message.page, message.totalPages);
        } else if (message.type === "tap") {
          onTap?.(message.x, message.y);
        }
      } catch {}
    },
    [onLoad, onError, onPageChange, onTap]
  );

  const pdfViewerHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { 
      width: 100%; 
      height: 100%; 
      overflow: hidden;
      background: ${theme.backgroundDefault};
      touch-action: none;
    }
    #pdf-container {
      width: 100%;
      height: 100%;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
    }
    canvas {
      display: block;
      width: 100% !important;
      height: auto !important;
    }
    #loading {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: ${theme.textSecondary};
      font-family: system-ui, -apple-system, sans-serif;
    }
    #error {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: ${Colors.light.error};
      font-family: system-ui, -apple-system, sans-serif;
      text-align: center;
      padding: 20px;
    }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="pdf-container"></div>
  <div id="loading">Loading PDF...</div>
  <div id="error" style="display:none;"></div>
  <script>
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    
    const container = document.getElementById('pdf-container');
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error');
    
    let pdfDoc = null;
    let currentPage = ${initialPage + 1};
    
    function sendMessage(type, data = {}) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type, ...data }));
    }
    
    async function renderPage(pageNum) {
      container.innerHTML = '';
      const page = await pdfDoc.getPage(pageNum);
      
      const containerWidth = container.clientWidth || window.innerWidth;
      const unscaledViewport = page.getViewport({ scale: 1 });
      const scale = containerWidth / unscaledViewport.width;
      const viewport = page.getViewport({ scale: scale * 2 });
      
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      canvas.style.width = containerWidth + 'px';
      canvas.style.height = (containerWidth * viewport.height / viewport.width) + 'px';
      
      container.appendChild(canvas);
      await page.render({ canvasContext: context, viewport: viewport }).promise;
      
      sendMessage('pagechange', { page: pageNum - 1, totalPages: pdfDoc.numPages });
    }
    
    async function loadPdf(url) {
      try {
        loadingEl.style.display = 'block';
        errorEl.style.display = 'none';
        
        pdfDoc = await pdfjsLib.getDocument(url).promise;
        await renderPage(currentPage);
        
        loadingEl.style.display = 'none';
        sendMessage('loaded', { totalPages: pdfDoc.numPages });
      } catch (err) {
        loadingEl.style.display = 'none';
        errorEl.style.display = 'block';
        errorEl.textContent = 'Failed to load PDF: ' + (err.message || err);
        sendMessage('error', { message: err.message || String(err) });
      }
    }
    
    const pdfData = atob('${base64Data || ""}');
    const pdfArray = new Uint8Array(pdfData.length);
    for (let i = 0; i < pdfData.length; i++) {
      pdfArray[i] = pdfData.charCodeAt(i);
    }
    loadPdf({ data: pdfArray });
    
    let tapStartX = 0, tapStartY = 0, tapStartTime = 0;
    container.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        tapStartX = e.touches[0].clientX;
        tapStartY = e.touches[0].clientY;
        tapStartTime = Date.now();
      }
    });
    container.addEventListener('touchend', (e) => {
      const elapsed = Date.now() - tapStartTime;
      if (elapsed < 300 && e.changedTouches.length === 1) {
        const touch = e.changedTouches[0];
        const dx = Math.abs(touch.clientX - tapStartX);
        const dy = Math.abs(touch.clientY - tapStartY);
        if (dx < 10 && dy < 10) {
          const rect = container.getBoundingClientRect();
          const x = (touch.clientX - rect.left) / rect.width;
          const y = (touch.clientY - rect.top) / rect.height;
          sendMessage('tap', { x: x, y: y });
        }
      }
    });
  </script>
</body>
</html>
  `;

  if (error) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.backgroundDefault }]}>
        <ThemedText style={[styles.errorText, { color: Colors.light.error }]}>
          Failed to load PDF
        </ThemedText>
        <ThemedText style={{ color: theme.textSecondary }}>{error}</ThemedText>
      </View>
    );
  }
  
  if (!base64Data) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.backgroundDefault }]}>
        <ActivityIndicator size="large" color={Colors.light.accent} />
        <ThemedText style={{ marginTop: 12, color: theme.textSecondary }}>
          Reading PDF file...
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundDefault }]}>
      <WebView
        ref={webViewRef}
        source={{ html: pdfViewerHtml }}
        style={styles.webview}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        allowUniversalAccessFromFileURLs
        mixedContentMode="always"
        scrollEnabled={false}
        scalesPageToFit={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={true}
      />
      {loading ? (
        <View style={[styles.loadingOverlay, { backgroundColor: theme.backgroundDefault }]}>
          <ActivityIndicator size="large" color={Colors.light.accent} />
          <ThemedText style={{ marginTop: 12, color: theme.textSecondary }}>
            Loading PDF...
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
});
