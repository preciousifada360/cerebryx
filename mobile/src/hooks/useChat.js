import { useState, useEffect, useCallback, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import api, { getBaseUrl } from '../config/api';
import { getAccessToken } from '../utils/storage';

/**
 * Custom hook to manage chat interaction, historical loading,
 * and Server-Sent Events (SSE) streaming responses from Cerebryx.
 */
export default function useChat() {
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isOffline, setIsOffline] = useState(false);

  // AbortController ref — cancels in-flight SSE stream on unmount or new send
  const abortControllerRef = useRef(null);

  // Cancel any in-flight request when the component unmounts
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Subscribe to connectivity changes
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  // Load chat history from GET /messages
  const loadHistory = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get('/messages');
      const dbMessages = res.data?.messages || [];
      
      const mapped = dbMessages.map((msg) => {
        let sources = [];
        if (msg.sources) {
          try {
            sources = typeof msg.sources === 'string' ? JSON.parse(msg.sources) : msg.sources;
          } catch (e) {
            sources = [];
          }
        }
        return {
          id: msg.id || String(Math.random()),
          role: msg.role,
          content: msg.content,
          sources: Array.isArray(sources) ? sources : [],
          isStreaming: false,
          timestamp: msg.created_at ? new Date(msg.created_at) : new Date(),
        };
      });

      setMessages(mapped);
    } catch (err) {
      setError(err.message || 'Failed to load conversation history');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Send a message and handle word-by-word streaming via SSE
  const sendMessage = useCallback(async (text) => {
    if (!text || !text.trim() || isStreaming) return;

    if (isOffline) {
      setError('You are offline');
      alert('You are offline');
      return;
    }

    setError(null);
    setIsStreaming(true);

    const userMessageId = String(Date.now() + Math.random());
    const aiMessageId = String(Date.now() + Math.random() + 1);

    const userMessage = {
      id: userMessageId,
      role: 'user',
      content: text.trim(),
      sources: [],
      isStreaming: false,
      timestamp: new Date(),
      isNew: true,
    };

    const optimisticAiMessage = {
      id: aiMessageId,
      role: 'assistant',
      content: '',
      sources: [],
      isStreaming: true,
      timestamp: new Date(),
      isNew: true,
    };

    // Prepend (since FlatList is inverted: [latest, previous, oldest])
    setMessages((prev) => [optimisticAiMessage, userMessage, ...prev]);

    let reader = null;
    try {
      // Cancel any previous in-flight stream before starting a new one
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      const token = await getAccessToken();
      const response = await fetch(`${getBaseUrl()}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: text.trim() }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || 'Failed to connect to assistant');
      }

      reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        let boundary = buffer.indexOf('\n\n');
        while (boundary !== -1) {
          const messageBlock = buffer.substring(0, boundary).trim();
          buffer = buffer.substring(boundary + 2);

          const lines = messageBlock.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.substring(6).trim();
              if (dataStr) {
                try {
                  const payload = JSON.parse(dataStr);

                  if (payload.type === 'token') {
                    setMessages((prev) =>
                      prev.map((msg) =>
                        msg.id === aiMessageId
                          ? { ...msg, content: msg.content + payload.text }
                          : msg
                      )
                    );
                  } else if (payload.type === 'done') {
                    setMessages((prev) =>
                      prev.map((msg) =>
                        msg.id === aiMessageId
                          ? { ...msg, sources: payload.sources || [], isStreaming: false }
                          : msg
                      )
                    );
                  } else if (payload.type === 'error') {
                    throw new Error(payload.message || 'Stream error generated by model');
                  }
                } catch (jsonErr) {
                  console.warn('Failed to parse SSE payload:', jsonErr);
                }
              }
            }
          }
          boundary = buffer.indexOf('\n\n');
        }
      }

      setIsStreaming(false);
    } catch (err) {
      setError(err.message || 'Network connection failed.');
      setIsStreaming(false);

      // Clean up the optimistic streaming bubble or tag it with error
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === aiMessageId
            ? {
                ...msg,
                content: msg.content || 'An error occurred during generation.',
                isStreaming: false,
                isError: true,
              }
            : msg
        )
      );

      if (reader) {
        try {
          await reader.cancel();
        } catch (_) {}
      }
    }
  }, [isStreaming, isOffline]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setIsStreaming(false);
    setError(null);
  }, []);

  return {
    messages,
    isStreaming,
    error,
    isLoading,
    inputText,
    setInputText,
    sendMessage,
    loadHistory,
    clearChat,
    isOffline,
  };
}
