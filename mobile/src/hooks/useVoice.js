import { useState, useRef, useEffect } from 'react';
import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import api from '../config/api';

/**
 * useVoice Hook
 *
 * Manages the state and operations for capturing voice input.
 * - Requests microphone permissions with clear fallback explanations.
 * - Records audio locally using expo-av.
 * - Sends the recorded audio to the /upload/transcribe endpoint.
 * - Manages states: isRecording, isTranscribing, transcript, error.
 */
export default function useVoice() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);

  const recordingRef = useRef(null);

  // Clean up recording instance if component unmounts
  useEffect(() => {
    return () => {
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, []);

  /**
   * Start recording audio.
   * Prompts for permission if not already granted.
   */
  const startRecording = async () => {
    try {
      setError(null);
      setTranscript('');

      // 1. Request microphone permissions
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        setError('Microphone permission is required to capture voice notes.');
        return;
      }

      // 2. Configure audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // 3. Prepare and start the recording
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording:', err);
      setError('Could not start microphone. Please try again.');
      setIsRecording(false);
    }
  };

  /**
   * Stop recording and automatically trigger Whisper transcription.
   * Returns the transcribed text or null on failure.
   */
  const stopRecording = async () => {
    if (!recordingRef.current) {
      return null;
    }

    setIsRecording(false);
    setIsTranscribing(true);
    setError(null);

    try {
      const recording = recordingRef.current;
      recordingRef.current = null;

      // 1. Stop recording and unload the file
      await recording.stopAndUnloadAsync();

      // 2. Reset audio mode to prevent issues in other parts of the app
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });

      const uri = recording.getURI();
      if (!uri) {
        throw new Error('No audio file URI found.');
      }

      // 3. Construct form-data upload payload
      const filename = uri.split('/').pop() || 'recording.m4a';
      const fileType = filename.split('.').pop() || 'm4a';

      const formData = new FormData();
      formData.append('audio', {
        uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
        name: filename,
        type: `audio/${fileType === 'm4a' ? 'm4a' : 'mp4'}`,
      });

      // 4. Send to the Whisper transcription endpoint
      const response = await api.post('/upload/transcribe', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const resultText = response.data?.transcript || '';
      setTranscript(resultText);
      return resultText;
    } catch (err) {
      console.error('Transcription upload failed:', err);
      const msg = err.response?.data?.error || err.message || 'Failed to transcribe audio.';
      setError(msg);
      return null;
    } finally {
      setIsTranscribing(false);
    }
  };

  return {
    isRecording,
    isTranscribing,
    transcript,
    startRecording,
    stopRecording,
    error,
  };
}
